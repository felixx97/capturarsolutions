import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/auth";
import { generatePixQrDataUrl } from "@/lib/pix";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  const { slug, orderId } = await context.params;
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      restaurant: { slug },
    },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  }

  const pixQrDataUrl = order.pixPayload
    ? await generatePixQrDataUrl(order.pixPayload)
    : null;

  return NextResponse.json({ order, pixQrDataUrl });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  const { slug, orderId } = await context.params;
  const body = await req.json();

  // Confirmação de PIX feita pelo cliente na mesa (gera comprovante interno)
  if (body.action === "confirm_pix") {
    const existing = await prisma.order.findFirst({
      where: { id: orderId, restaurant: { slug } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }
    const receiptCode =
      existing.pixReceiptCode ||
      `PIX-${slug.slice(0, 3).toUpperCase()}-${existing.orderNumber}-${Date.now()
        .toString()
        .slice(-4)}`;

    const updated = await prisma.order.update({
      where: { id: existing.id },
      data: {
        paymentStatus: "PAID",
        pixReceiptCode: receiptCode,
      },
      include: { items: true },
    });
    return NextResponse.json({ order: updated });
  }

  // Atualizações operacionais da Cozinha / Caixa / Admin
  const auth = await requireRestaurantAccess(slug, [
    "MASTER",
    "RESTAURANT_ADMIN",
    "KITCHEN",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const data: Record<string, unknown> = {};

  // Status estritamente permitidos pela Ata: NEW, PREPARING, READY (sem DELIVERED)
  if (body.status && ["NEW", "PREPARING", "READY"].includes(body.status)) {
    data.status = body.status;
  }
  if (body.paymentStatus && ["PENDING", "PAID"].includes(body.paymentStatus)) {
    data.paymentStatus = body.paymentStatus;
  }
  if (body.markPrinted) {
    data.printedAt = new Date();
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data,
    include: { items: true },
  });

  return NextResponse.json({ order: updated });
}
