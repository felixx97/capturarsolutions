import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantAccess } from "@/lib/auth";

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

  const [categories, addons] = await Promise.all([
    prisma.category.findMany({
      where: { restaurantId: auth.restaurant.id },
      orderBy: { sortOrder: "asc" },
      include: {
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            priceCents: true,
            available: true,
            featured: true,
          },
        },
      },
    }),
    prisma.addon.findMany({
      where: { restaurantId: auth.restaurant.id },
      orderBy: { sortOrder: "asc" },
      include: { group: { select: { name: true } } },
    }),
  ]);

  return NextResponse.json({ categories, addons });
}

export async function PATCH(
  req: Request,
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

  const body = await req.json();
  const { type, id, available } = body as {
    type: "item" | "addon";
    id: string;
    available: boolean;
  };

  if (type === "addon") {
    const updated = await prisma.addon.update({
      where: { id, restaurantId: auth.restaurant.id },
      data: { available: Boolean(available) },
    });
    return NextResponse.json({ addon: updated });
  }

  const updated = await prisma.menuItem.update({
    where: { id, restaurantId: auth.restaurant.id },
    data: { available: Boolean(available) },
  });
  return NextResponse.json({ item: updated });
}
