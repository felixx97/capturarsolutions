import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function requireMaster() {
  const session = await getSession();
  if (!session || session.role !== "MASTER") {
    return null;
  }
  return session;
}

export async function GET() {
  const session = await requireMaster();
  if (!session) {
    return NextResponse.json(
      { error: "Acesso exclusivo da equipe Master Capturar Solutions." },
      { status: 403 }
    );
  }

  const restaurants = await prisma.restaurant.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: {
        select: { orders: true, menuItems: true, users: true },
      },
      orders: {
        select: { totalCents: true },
      },
    },
  });

  const payload = restaurants.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline,
    active: r.active,
    suspendedReason: r.suspendedReason,
    serviceFeePercent: r.serviceFeePercent,
    showAddonImages: r.showAddonImages,
    createdAt: r.createdAt,
    ordersCount: r._count.orders,
    itemsCount: r._count.menuItems,
    usersCount: r._count.users,
    revenueCents: r.orders.reduce((sum, o) => sum + o.totalCents, 0),
  }));

  return NextResponse.json({ restaurants: payload });
}

export async function POST(req: Request) {
  const session = await requireMaster();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 403 });
  }

  const body = await req.json();
  const name = String(body.name || "").trim();
  const slug = String(body.slug || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");
  const adminEmail = String(body.adminEmail || "").trim().toLowerCase();
  const adminPassword = String(body.adminPassword || "cliente2026");

  if (!name || !slug) {
    return NextResponse.json(
      { error: "Informe o nome e o slug (URL) do estabelecimento." },
      { status: 400 }
    );
  }

  const existing = await prisma.restaurant.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json(
      { error: `A rota /${slug} já está em uso.` },
      { status: 409 }
    );
  }

  const restaurant = await prisma.restaurant.create({
    data: {
      name,
      slug,
      tagline: String(body.tagline || "Cardápio Digital • Capturar Solutions"),
      pixKey: String(body.pixKey || `${slug}@capturarsolutions.com.br`),
      pixReceiverName: name.toUpperCase().slice(0, 25),
      serviceFeePercent: Number(body.serviceFeePercent || 0),
      categories: {
        create: {
          name: "Destaques",
          slug: "destaques",
          description: "Principais pratos da casa.",
          sortOrder: 1,
        },
      },
    },
  });

  if (adminEmail) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.create({
      data: {
        name: `Admin ${name}`,
        email: adminEmail,
        passwordHash: hash,
        role: "RESTAURANT_ADMIN",
        restaurantId: restaurant.id,
      },
    });
  }

  return NextResponse.json({ restaurant }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await requireMaster();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 403 });
  }

  const body = await req.json();
  const id = String(body.id || "");
  const active = Boolean(body.active);
  const suspendedReason = active
    ? null
    : String(
        body.suspendedReason ||
          "Acesso suspenso temporariamente. Regularize sua assinatura com a Capturar Solutions."
      );

  const restaurant = await prisma.restaurant.update({
    where: { id },
    data: { active, suspendedReason },
  });

  return NextResponse.json({ restaurant });
}
