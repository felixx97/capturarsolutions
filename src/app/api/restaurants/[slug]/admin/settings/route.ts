import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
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

  const users = await prisma.user.findMany({
    where: { restaurantId: auth.restaurant.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      authProvider: true,
      active: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ restaurant: auth.restaurant, users });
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

  // Cadastro de novo usuário da equipe (acesso individual por e-mail institucional ou Gmail)
  if (body.createUser) {
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const password = String(body.password || "");
    const role = body.role === "RESTAURANT_ADMIN" ? "RESTAURANT_ADMIN" : "KITCHEN";
    if (!email || !name || password.length < 6) {
      return NextResponse.json(
        { error: "Informe nome, e-mail válido e senha com ao menos 6 caracteres." },
        { status: 400 }
      );
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json(
        { error: "Já existe um usuário com este e-mail." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        authProvider: email.endsWith("@gmail.com") ? "GOOGLE" : "EMAIL",
        restaurantId: auth.restaurant.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        authProvider: true,
        active: true,
      },
    });
    return NextResponse.json({ user }, { status: 201 });
  }

  if (body.toggleUserId) {
    const updatedUser = await prisma.user.update({
      where: {
        id: String(body.toggleUserId),
        restaurantId: auth.restaurant.id,
      },
      data: { active: Boolean(body.active) },
    });
    return NextResponse.json({ user: updatedUser });
  }

  const data: Record<string, unknown> = {};
  if (body.showAddonImages !== undefined)
    data.showAddonImages = Boolean(body.showAddonImages);
  if (body.serviceFeePercent !== undefined)
    data.serviceFeePercent = Math.max(0, Math.min(20, Number(body.serviceFeePercent)));
  if (body.pixKey !== undefined) data.pixKey = String(body.pixKey).trim();
  if (body.pixReceiverName !== undefined)
    data.pixReceiverName = String(body.pixReceiverName).trim();
  if (body.pixCity !== undefined) data.pixCity = String(body.pixCity).trim();
  if (body.openingHours !== undefined)
    data.openingHours = String(body.openingHours).trim();
  if (body.executiveHours !== undefined)
    data.executiveHours = String(body.executiveHours).trim();
  if (body.tableCount !== undefined)
    data.tableCount = Math.max(1, Math.min(200, Number(body.tableCount)));
  if (body.posIntegration !== undefined)
    data.posIntegration = String(body.posIntegration);

  const restaurant = await prisma.restaurant.update({
    where: { id: auth.restaurant.id },
    data,
  });

  return NextResponse.json({ restaurant });
}
