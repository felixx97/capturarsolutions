import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    include: {
      categories: {
        where: { active: true },
        orderBy: { sortOrder: "asc" },
        include: {
          items: {
            orderBy: [{ featured: "desc" }, { sortOrder: "asc" }],
          },
        },
      },
      addonGroups: {
        orderBy: { sortOrder: "asc" },
        include: {
          addons: {
            orderBy: { sortOrder: "asc" },
          },
        },
      },
      coupons: {
        where: { active: true },
        select: {
          code: true,
          description: true,
          discountType: true,
          discountValue: true,
          minOrderCents: true,
        },
      },
    },
  });

  if (!restaurant) {
    return NextResponse.json(
      { error: "Restaurante não encontrado." },
      { status: 404 }
    );
  }

  if (!restaurant.active) {
    return NextResponse.json(
      {
        suspended: true,
        name: restaurant.name,
        error:
          restaurant.suspendedReason ||
          "Cardápio temporariamente indisponível. Entre em contato com a gestão.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({ restaurant });
}
