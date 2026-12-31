import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const body = await req.json();
  const code = String(body.code || "").trim().toUpperCase();
  const subtotalCents = Number(body.subtotalCents || 0);

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant || !restaurant.active) {
    return NextResponse.json({ error: "Restaurante indisponível." }, { status: 404 });
  }

  const coupon = await prisma.coupon.findUnique({
    where: { restaurantId_code: { restaurantId: restaurant.id, code } },
  });

  if (!coupon || !coupon.active) {
    return NextResponse.json(
      { error: "Cupom inválido ou expirado." },
      { status: 404 }
    );
  }

  if (coupon.maxUses && coupon.usageCount >= coupon.maxUses) {
    return NextResponse.json(
      { error: "Este cupom atingiu o limite de utilizações." },
      { status: 400 }
    );
  }

  if (subtotalCents < coupon.minOrderCents) {
    const minFormatted = (coupon.minOrderCents / 100).toFixed(2).replace(".", ",");
    return NextResponse.json(
      { error: `Pedido mínimo de R$ ${minFormatted} para usar este cupom.` },
      { status: 400 }
    );
  }

  const discountCents =
    coupon.discountType === "PERCENT"
      ? Math.round((subtotalCents * coupon.discountValue) / 100)
      : Math.min(subtotalCents, coupon.discountValue);

  return NextResponse.json({
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountCents,
    },
  });
}
