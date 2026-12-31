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

  const coupons = await prisma.coupon.findMany({
    where: { restaurantId: auth.restaurant.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ coupons });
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
  const code = String(body.code || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  const discountType = body.discountType === "FIXED" ? "FIXED" : "PERCENT";
  const discountValue = Math.round(Number(body.discountValue || 0));

  if (!code || discountValue <= 0) {
    return NextResponse.json(
      { error: "Informe um código e um valor de desconto válido." },
      { status: 400 }
    );
  }

  const coupon = await prisma.coupon.create({
    data: {
      restaurantId: auth.restaurant.id,
      code,
      description: String(body.description || "").trim(),
      discountType,
      discountValue,
      minOrderCents: Math.max(0, Math.round(Number(body.minOrderCents || 0))),
      maxUses: body.maxUses ? Number(body.maxUses) : null,
      active: true,
    },
  });

  return NextResponse.json({ coupon }, { status: 201 });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireRestaurantAccess(slug, ["MASTER", "RESTAURANT_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const coupon = await prisma.coupon.update({
    where: { id: String(body.id), restaurantId: auth.restaurant.id },
    data: { active: Boolean(body.active) },
  });

  return NextResponse.json({ coupon });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireRestaurantAccess(slug, ["MASTER", "RESTAURANT_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID obrigatório." }, { status: 400 });
  }

  await prisma.coupon.delete({
    where: { id, restaurantId: auth.restaurant.id },
  });

  return NextResponse.json({ ok: true });
}
