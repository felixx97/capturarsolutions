"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  ChefHat,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Plus,
  Power,
  ShieldCheck,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";

interface MasterRestaurant {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  active: boolean;
  suspendedReason: string | null;
  serviceFeePercent: number;
  ordersCount: number;
  itemsCount: number;
  usersCount: number;
  revenueCents: number;
}

export function MasterClient({
  user,
}: {
  user: { name: string; email: string };
}) {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<MasterRestaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    tagline: "",
    adminEmail: "",
    adminPassword: "",
    serviceFeePercent: "0",
  });
  const [msg, setMsg] = useState("");

  const loadRestaurants = useCallback(async () => {
    try {
      const res = await fetch("/api/master/restaurants", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setRestaurants(data.restaurants || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  async function toggleStatus(r: MasterRestaurant) {
    const nextActive = !r.active;
    const reason = nextActive
      ? null
      : prompt(
          "Motivo da suspensão (ex.: pendência contratual / encerramento):",
          "Acesso suspenso temporariamente. Regularize sua assinatura com a Capturar Solutions."
        );
    if (!nextActive && reason === null) return;

    const res = await fetch("/api/master/restaurants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: r.id,
        active: nextActive,
        suspendedReason: reason,
      }),
    });
    if (res.ok) {
      loadRestaurants();
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setCreating(true);
    try {
      const res = await fetch("/api/master/restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          serviceFeePercent: Number(form.serviceFeePercent || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Erro ao cadastrar cliente.");
        return;
      }
      setForm({
        name: "",
        slug: "",
        tagline: "",
        adminEmail: "",
        adminPassword: "",
        serviceFeePercent: "0",
      });
      setMsg(`Cliente /${data.restaurant.slug} provisionado com sucesso!`);
      loadRestaurants();
    } finally {
      setCreating(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#141414]">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#141414] text-[#FAF8F5]">
              <ShieldCheck className="h-5 w-5 text-[#C17A47]" />
            </div>
            <div>
              <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                Controle Centralizado • Capturar Solutions
              </p>
              <h1 className="font-playfair text-xl font-bold">
                Painel Master de Clientes
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden text-neutral-500 sm:inline">{user.email}</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-3.5 py-1.5 font-medium hover:bg-neutral-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-full bg-[#141414] px-3.5 py-1.5 font-medium text-white hover:bg-neutral-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-12">
        {/* Lista de Clientes com Kill-Switch Centralizado */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="font-playfair text-2xl font-bold">
              Estabelecimentos na Plataforma
            </h2>
            <span className="text-xs text-neutral-500">
              {restaurants.length} clientes
            </span>
          </div>

          {loading ? (
            <p className="text-sm text-neutral-500">Carregando clientes...</p>
          ) : (
            restaurants.map((r) => (
              <div
                key={r.id}
                className={`rounded-3xl border bg-white p-6 shadow-sm transition ${
                  r.active ? "border-black/10" : "border-[#7A1F16]/40 bg-[#7A1F16]/5"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[#C17A47]" />
                      <h3 className="font-playfair text-xl font-bold">
                        {r.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-montserrat text-[9px] font-semibold uppercase tracking-wider ${
                          r.active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-[#7A1F16] text-white"
                        }`}
                      >
                        {r.active ? "Ativo" : "Suspenso"}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-neutral-500">
                      capturarsolutions.com/{r.slug}
                    </p>
                    {!r.active && r.suspendedReason && (
                      <p className="mt-2 text-xs font-medium text-[#7A1F16]">
                        Motivo: {r.suspendedReason}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleStatus(r)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                      r.active
                        ? "border border-[#7A1F16]/40 text-[#7A1F16] hover:bg-[#7A1F16] hover:text-white"
                        : "bg-[#141414] text-white hover:bg-neutral-800"
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {r.active ? "Suspender Acesso" : "Reativar Cliente"}
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-[#FAF8F5] p-3.5 text-center text-xs">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-neutral-500">
                      Pedidos
                    </span>
                    <strong className="text-sm">{r.ordersCount}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-neutral-500">
                      Faturamento
                    </span>
                    <strong className="text-sm">
                      {formatCurrency(r.revenueCents)}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-neutral-500">
                      Pratos / Usuários
                    </span>
                    <strong className="text-sm">
                      {r.itemsCount} / {r.usersCount}
                    </strong>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/${r.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-1.5 text-xs font-medium hover:bg-neutral-50"
                  >
                    Cardápio
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link
                    href={`/${r.slug}/cozinha`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-1.5 text-xs font-medium hover:bg-neutral-50"
                  >
                    <ChefHat className="h-3.5 w-3.5 text-[#C17A47]" />
                    Cozinha
                  </Link>
                  <Link
                    href={`/${r.slug}/admin`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3.5 py-1.5 text-xs font-medium hover:bg-neutral-50"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 text-[#7A1F16]" />
                    Admin do Cliente
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Provisionar Novo Cliente */}
        <form
          onSubmit={handleCreate}
          className="h-fit space-y-4 rounded-3xl border border-black/10 bg-white p-6 shadow-sm lg:col-span-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[#7A1F16]" />
            <h2 className="font-playfair text-xl font-bold">
              Novo Estabelecimento
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-neutral-500">
            Cria automaticamente a rota <code>/slug</code>, o cardápio e o
            primeiro acesso administrativo do cliente.
          </p>

          <div>
            <label className="mb-1 block text-xs font-medium">Nome</label>
            <input
              required
              placeholder="Ex.: Osteria da Serra"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full rounded-xl border border-black/15 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Rota (slug após a barra)
            </label>
            <input
              required
              placeholder="ex: osteria"
              value={form.slug}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                }))
              }
              className="w-full rounded-xl border border-black/15 px-3 py-2 font-mono text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              E-mail do Admin inicial
            </label>
            <input
              type="email"
              placeholder="dono@restaurante.com"
              value={form.adminEmail}
              onChange={(e) =>
                setForm((f) => ({ ...f, adminEmail: e.target.value }))
              }
              className="w-full rounded-xl border border-black/15 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Senha inicial
            </label>
            <input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={form.adminPassword}
              onChange={(e) =>
                setForm((f) => ({ ...f, adminPassword: e.target.value }))
              }
              className="w-full rounded-xl border border-black/15 px-3 py-2 text-xs"
            />
          </div>

          {msg && (
            <p className="rounded-xl bg-[#FAF8F5] p-3 text-xs font-medium text-[#7A1F16]">
              {msg}
            </p>
          )}

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-full bg-[#141414] py-3 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
          >
            {creating ? "Criando..." : "Provisionar Cliente"}
          </button>
        </form>
      </main>
    </div>
  );
}
