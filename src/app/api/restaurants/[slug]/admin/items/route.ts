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

  const [categories, items, addons] = await Promise.all([
    prisma.category.findMany({
      where: { restaurantId: auth.restaurant.id },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.menuItem.findMany({
      where: { restaurantId: auth.restaurant.id },
      include: { category: { select: { name: true, slug: true } } },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    }),
    prisma.addon.findMany({
      where: { restaurantId: auth.restaurant.id },
      include: { group: { select: { name: true } } },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return NextResponse.json({ categories, items, addons });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireRestaurantAccess(slug, ["MASTER", "RESTAURANT_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();

  if (body.createCategory) {
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Informe o nome da categoria." }, { status: 400 });
    }
    const catSlug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const category = await prisma.category.create({
      data: {
        restaurantId: auth.restaurant.id,
        name,
        slug: catSlug || `cat-${Date.now()}`,
        description: String(body.description || "").trim(),
        sortOrder: Number(body.sortOrder || 99),
      },
    });
    return NextResponse.json({ category }, { status: 201 });
  }

  const name = String(body.name || "").trim();
  const categoryId = String(body.categoryId || "");
  const priceCents = Math.round(Number(body.priceCents || 0));

  if (!name || !categoryId || priceCents <= 0) {
    return NextResponse.json(
      { error: "Informe nome, categoria e preço válido." },
      { status: 400 }
    );
  }

  const item = await prisma.menuItem.create({
    data: {
      restaurantId: auth.restaurant.id,
      categoryId,
      name,
      description: String(body.description || "").trim(),
      priceCents,
      imageUrl: body.imageUrl ? String(body.imageUrl) : null,
      featured: Boolean(body.featured),
      badge: body.badge ? String(body.badge).trim() : null,
      available: body.available !== false,
      prepTimeMin: Number(body.prepTimeMin || 18),
      askDoneness: Boolean(body.askDoneness),
    },
    include: { category: { select: { name: true, slug: true } } },
  });

  return NextResponse.json({ item }, { status: 201 });
}
