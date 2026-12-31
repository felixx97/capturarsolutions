import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/auth";
import { buildPixPayload, generatePixQrDataUrl } from "@/lib/pix";
import { dispatchOrderToExternalPos } from "@/lib/integrations/pos-adapter";

interface IncomingOrderItem {
  menuItemId: string;
  quantity: number;
  doneness?: string;
  notes?: string;
  addonIds?: string[];
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireRestaurantAccess(slug, [
    "MASTER",
    "RESTAURANT_ADMIN",
    "KITCHEN",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const orders = await prisma.order.findMany({
    where: { restaurantId: auth.restaurant.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 120,
  });

  return NextResponse.json({ orders });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await req.json();

    const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
    if (!restaurant || !restaurant.active) {
      return NextResponse.json(
        { error: "Restaurante indisponível no momento." },
        { status: 403 }
      );
    }

    const tableNumber = String(body.tableNumber || "").trim();
    const customerName = body.customerName
      ? String(body.customerName).trim().slice(0, 80)
      : null;
    const customerNotes = body.customerNotes
      ? String(body.customerNotes).trim().slice(0, 300)
      : null;
    const paymentMethod = ["PIX", "CASHIER_CASH", "CASHIER_CARD"].includes(
      body.paymentMethod
    )
      ? body.paymentMethod
      : "PIX";
    const couponCode = body.couponCode
      ? String(body.couponCode).trim().toUpperCase()
      : null;
    const incomingItems = (body.items || []) as IncomingOrderItem[];

    if (!tableNumber) {
      return NextResponse.json(
        { error: "Informe o número da sua mesa." },
        { status: 400 }
      );
    }

    if (!Array.isArray(incomingItems) || incomingItems.length === 0) {
      return NextResponse.json(
        { error: "Adicione ao menos um item ao pedido." },
        { status: 400 }
      );
    }

    const menuItemIds = incomingItems.map((i) => i.menuItemId);
    const dbItems = await prisma.menuItem.findMany({
      where: {
        restaurantId: restaurant.id,
        id: { in: menuItemIds },
      },
    });
    const dbItemMap = new Map(dbItems.map((i) => [i.id, i]));

    const allAddonIds = incomingItems.flatMap((i) => i.addonIds || []);
    const dbAddons = allAddonIds.length
      ? await prisma.addon.findMany({
          where: {
            restaurantId: restaurant.id,
            id: { in: allAddonIds },
          },
        })
      : [];
    const dbAddonMap = new Map(dbAddons.map((a) => [a.id, a]));

    let subtotalCents = 0;
    const preparedItems: Array<{
      menuItemId: string;
      nameSnapshot: string;
      unitPriceCents: number;
      quantity: number;
      doneness: string | null;
      notes: string | null;
      addonsJson: string;
      totalPriceCents: number;
    }> = [];

    for (const reqItem of incomingItems) {
      const dbItem = dbItemMap.get(reqItem.menuItemId);
      if (!dbItem) {
        return NextResponse.json(
          { error: "Um dos itens selecionados não existe mais no cardápio." },
          { status: 400 }
        );
      }
      if (!dbItem.available) {
        return NextResponse.json(
          {
            error: `O item "${dbItem.name}" foi marcado como temporariamente indisponível pela cozinha.`,
          },
          { status: 409 }
        );
      }

      const qty = Math.max(1, Math.min(20, Number(reqItem.quantity || 1)));
      const chosenAddons: Array<{ id: string; name: string; priceCents: number }> = [];
      let addonsUnitCents = 0;

      for (const addonId of reqItem.addonIds || []) {
        const addon = dbAddonMap.get(addonId);
        if (addon && addon.available) {
          chosenAddons.push({
            id: addon.id,
            name: addon.name,
            priceCents: addon.priceCents,
          });
          addonsUnitCents += addon.priceCents;
        }
      }

      const lineUnitCents = dbItem.priceCents + addonsUnitCents;
      const lineTotalCents = lineUnitCents * qty;
      subtotalCents += lineTotalCents;

      preparedItems.push({
        menuItemId: dbItem.id,
        nameSnapshot: dbItem.name,
        unitPriceCents: dbItem.priceCents,
        quantity: qty,
        doneness: reqItem.doneness ? String(reqItem.doneness).slice(0, 40) : null,
        notes: reqItem.notes ? String(reqItem.notes).slice(0, 200) : null,
        addonsJson: JSON.stringify(chosenAddons),
        totalPriceCents: lineTotalCents,
      });
    }

    // Validação de cupom (se enviado)
    let discountCents = 0;
    let appliedCouponCode: string | null = null;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: {
          restaurantId_code: { restaurantId: restaurant.id, code: couponCode },
        },
      });
      if (
        coupon &&
        coupon.active &&
        subtotalCents >= coupon.minOrderCents &&
        (!coupon.maxUses || coupon.usageCount < coupon.maxUses)
      ) {
        discountCents =
          coupon.discountType === "PERCENT"
            ? Math.round((subtotalCents * coupon.discountValue) / 100)
            : Math.min(subtotalCents, coupon.discountValue);
        appliedCouponCode = coupon.code;
        await prisma.coupon.update({
          where: { id: coupon.id },
          data: { usageCount: { increment: 1 } },
        });
      }
    }

    // Taxa de serviço: 0% para Bertola Parrilla conforme Ata de Reunião
    const taxableBase = Math.max(0, subtotalCents - discountCents);
    const serviceFeeCents =
      restaurant.serviceFeePercent > 0
        ? Math.round((taxableBase * restaurant.serviceFeePercent) / 100)
        : 0;
    const totalCents = taxableBase + serviceFeeCents;

    // Número sequencial de comanda por restaurante
    const lastOrder = await prisma.order.findFirst({
      where: { restaurantId: restaurant.id },
      orderBy: { orderNumber: "desc" },
      select: { orderNumber: true },
    });
    const nextOrderNumber = (lastOrder?.orderNumber ?? 100) + 1;

    let pixPayload: string | null = null;
    let pixQrDataUrl: string | null = null;
    if (paymentMethod === "PIX") {
      pixPayload = buildPixPayload({
        pixKey: restaurant.pixKey,
        receiverName: restaurant.pixReceiverName,
        city: restaurant.pixCity,
        amountCents: totalCents,
        txId: `${restaurant.slug.toUpperCase().slice(0, 8)}${nextOrderNumber}`,
        description: `Mesa ${tableNumber} Comanda ${nextOrderNumber}`,
      });
      pixQrDataUrl = await generatePixQrDataUrl(pixPayload);
    }

    const order = await prisma.order.create({
      data: {
        orderNumber: nextOrderNumber,
        restaurantId: restaurant.id,
        tableNumber,
        customerName,
        customerNotes,
        status: "NEW",
        paymentMethod,
        paymentStatus: "PENDING",
        pixPayload,
        subtotalCents,
        discountCents,
        serviceFeeCents,
        totalCents,
        couponCode: appliedCouponCode,
        items: {
          create: preparedItems,
        },
      },
      include: { items: true },
    });

    // Hook desacoplado para futuro PDV (ex.: Saipos Garçom)
    await dispatchOrderToExternalPos({
      restaurantSlug: restaurant.slug,
      posIntegration: restaurant.posIntegration,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      totalCents: order.totalCents,
      paymentMethod: order.paymentMethod,
      items: order.items.map((i) => ({
        name: i.nameSnapshot,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
        doneness: i.doneness,
        notes: i.notes,
      })),
    });

    return NextResponse.json(
      {
        order,
        pixQrDataUrl,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      { error: "Não foi possível registrar o pedido." },
      { status: 500 }
    );
  }
}
