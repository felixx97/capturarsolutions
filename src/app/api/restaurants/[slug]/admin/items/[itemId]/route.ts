import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; itemId: string }> }
) {
  const { slug, itemId } = await context.params;
  const auth = await requireRestaurantAccess(slug, ["MASTER", "RESTAURANT_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (body.name !== undefined) data.name = String(body.name).trim();
  if (body.description !== undefined)
    data.description = String(body.description).trim();
  if (body.categoryId !== undefined) data.categoryId = String(body.categoryId);
  if (body.priceCents !== undefined)
    data.priceCents = Math.max(0, Math.round(Number(body.priceCents)));
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl || null;
  if (body.featured !== undefined) data.featured = Boolean(body.featured);
  if (body.badge !== undefined) data.badge = body.badge ? String(body.badge).trim() : null;
  if (body.available !== undefined) data.available = Boolean(body.available);
  if (body.askDoneness !== undefined) data.askDoneness = Boolean(body.askDoneness);
  if (body.prepTimeMin !== undefined)
    data.prepTimeMin = Math.max(1, Number(body.prepTimeMin));

  const item = await prisma.menuItem.update({
    where: { id: itemId, restaurantId: auth.restaurant.id },
    data,
    include: { category: { select: { name: true, slug: true } } },
  });

  return NextResponse.json({ item });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string; itemId: string }> }
) {
  const { slug, itemId } = await context.params;
  const auth = await requireRestaurantAccess(slug, ["MASTER", "RESTAURANT_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await prisma.menuItem.delete({
    where: { id: itemId, restaurantId: auth.restaurant.id },
  });

  return NextResponse.json({ ok: true });
}
