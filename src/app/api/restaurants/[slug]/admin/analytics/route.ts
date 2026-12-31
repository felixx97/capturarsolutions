import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireRestaurantAccess(slug, ["MASTER", "RESTAURANT_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const orders = await prisma.order.findMany({
    where: { restaurantId: auth.restaurant.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  const totalOrders = orders.length;
  const grossRevenueCents = orders.reduce((acc, o) => acc + o.totalCents, 0);
  const averageTicketCents =
    totalOrders > 0 ? Math.round(grossRevenueCents / totalOrders) : 0;

  let totalDishesSold = 0;
  const itemCounter = new Map<
    string,
    { name: string; quantity: number; revenueCents: number }
  >();
  const paymentBreakdown: Record<string, { count: number; totalCents: number }> = {
    PIX: { count: 0, totalCents: 0 },
    CASHIER_CARD: { count: 0, totalCents: 0 },
    CASHIER_CASH: { count: 0, totalCents: 0 },
  };
  const hourlyMap = new Map<number, { hour: string; orders: number; revenueCents: number }>();
  for (let h = 11; h <= 23; h++) {
    hourlyMap.set(h, {
      hour: `${String(h).padStart(2, "0")}h`,
      orders: 0,
      revenueCents: 0,
    });
  }

  for (const order of orders) {
    const pm = paymentBreakdown[order.paymentMethod] || { count: 0, totalCents: 0 };
    pm.count += 1;
    pm.totalCents += order.totalCents;
    paymentBreakdown[order.paymentMethod] = pm;

    const hour = new Date(order.createdAt).getHours();
    const bucket = hourlyMap.get(hour) || {
      hour: `${String(hour).padStart(2, "0")}h`,
      orders: 0,
      revenueCents: 0,
    };
    bucket.orders += 1;
    bucket.revenueCents += order.totalCents;
    hourlyMap.set(hour, bucket);

    for (const item of order.items) {
      totalDishesSold += item.quantity;
      const prev = itemCounter.get(item.nameSnapshot) || {
        name: item.nameSnapshot,
        quantity: 0,
        revenueCents: 0,
      };
      prev.quantity += item.quantity;
      prev.revenueCents += item.totalPriceCents;
      itemCounter.set(item.nameSnapshot, prev);
    }
  }

  const topItems = Array.from(itemCounter.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 6);

  const bestSellingItem = topItems[0] || null;
  const ordersByHour = Array.from(hourlyMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, val]) => val);

  return NextResponse.json({
    kpis: {
      grossRevenueCents,
      totalOrders,
      totalDishesSold,
      averageTicketCents,
      bestSellingItem,
    },
    topItems,
    ordersByHour,
    paymentBreakdown,
  });
}
