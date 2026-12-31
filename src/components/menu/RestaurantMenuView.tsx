import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MenuClient } from "@/components/menu/MenuClient";
import { ShieldAlert } from "lucide-react";

function normalizeTable(raw?: string): string {
  if (!raw) return "";
  const cleaned = decodeURIComponent(raw).trim();
  if (/^\d{1,2}$/.test(cleaned)) {
    return cleaned.padStart(2, "0");
  }
  return cleaned;
}

export async function RestaurantMenuView({
  slug,
  mesa,
  addons,
}: {
  slug: string;
  mesa?: string;
  addons?: string;
}) {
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
    notFound();
  }

  if (!restaurant.active) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0B0B] px-6 text-center text-[#E8D8C7]">
        <div className="max-w-md rounded-3xl border border-[#C17A47]/30 bg-[#141414] p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7A1F16]/30 text-[#C17A47]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <p className="mt-4 font-montserrat text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C17A47]">
            Capturar Solutions
          </p>
          <h1 className="mt-2 font-playfair text-2xl font-bold text-[#E8D8C7]">
            {restaurant.name}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#E8D8C7]/75">
            {restaurant.suspendedReason ||
              "Este cardápio está temporariamente suspenso. Entre em contato com a gestão do estabelecimento."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full border border-[#C17A47]/40 px-5 py-2.5 text-xs font-medium text-[#E8D8C7] transition hover:border-[#C17A47]"
          >
            Voltar para Capturar Solutions
          </Link>
        </div>
      </div>
    );
  }

  const initialShowAddonImages =
    addons === "sem-foto"
      ? false
      : addons === "com-foto"
        ? true
        : restaurant.showAddonImages;

  return (
    <MenuClient
      restaurant={JSON.parse(JSON.stringify(restaurant))}
      initialTable={normalizeTable(mesa)}
      initialShowAddonImages={initialShowAddonImages}
    />
  );
}
