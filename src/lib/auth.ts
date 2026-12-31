import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "capturar_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: "MASTER" | "RESTAURANT_ADMIN" | "KITCHEN";
  restaurantId: string | null;
  restaurantSlug: string | null;
  exp: number;
}

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    "capturar-solutions-local-dev-secret-change-in-production-2026"
  );
}

function base64UrlEncode(data: string | Buffer): string {
  return Buffer.from(data)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(str: string): string {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4;
  return Buffer.from(
    pad ? padded + "=".repeat(4 - pad) : padded,
    "base64"
  ).toString("utf8");
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 dias
  };
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = base64UrlEncode(
    crypto
      .createHmac("sha256", getSecret())
      .update(`${header}.${body}`)
      .digest()
  );
  return `${header}.${body}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expectedSig = base64UrlEncode(
      crypto
        .createHmac("sha256", getSecret())
        .update(`${header}.${body}`)
        .digest()
    );
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(base64UrlDecode(body)) as SessionPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  // Verifica se o usuário ainda está ativo e se o restaurante não foi suspenso pela Capturar
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { restaurant: true },
  });

  if (!user || !user.active) return null;
  if (user.role !== "MASTER" && user.restaurant && !user.restaurant.active) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role as SessionPayload["role"],
    restaurantId: user.restaurantId,
    restaurantSlug: user.restaurant?.slug ?? null,
    exp: payload.exp,
  };
}

export async function requireRestaurantAccess(
  slug: string,
  allowedRoles: Array<"MASTER" | "RESTAURANT_ADMIN" | "KITCHEN">
) {
  const session = await getSession();
  if (!session) return { error: "Não autenticado", status: 401 as const };
  if (!allowedRoles.includes(session.role)) {
    return { error: "Sem permissão para esta área", status: 403 as const };
  }

  const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
  if (!restaurant) {
    return { error: "Restaurante não encontrado", status: 404 as const };
  }

  if (session.role !== "MASTER") {
    if (!restaurant.active) {
      return {
        error:
          restaurant.suspendedReason ||
          "Acesso temporariamente suspenso. Entre em contato com a Capturar Solutions.",
        status: 403 as const,
      };
    }
    if (session.restaurantId !== restaurant.id) {
      return {
        error: "Você não tem acesso a este estabelecimento",
        status: 403 as const,
      };
    }
  }

  return { session, restaurant };
}
