"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  ChefHat,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  LogOut,
  Plus,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { HorizontalScroll } from "@/components/ui/HorizontalScroll";
import {
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
} from "@/lib/format";
import { compressImageToWebP } from "@/lib/image-compress";

interface RestaurantInfo {
  id: string;
  slug: string;
  name: string;
  serviceFeePercent: number;
  showAddonImages: boolean;
  pixKey: string;
  pixReceiverName: string;
  pixCity: string;
  openingHours: string;
  executiveHours: string;
  tableCount: number;
  posIntegration: string;
}

interface AnalyticsData {
  kpis: {
    grossRevenueCents: number;
    totalOrders: number;
    totalDishesSold: number;
    averageTicketCents: number;
    bestSellingItem: { name: string; quantity: number; revenueCents: number } | null;
  };
  topItems: Array<{ name: string; quantity: number; revenueCents: number }>;
  ordersByHour: Array<{ hour: string; orders: number; revenueCents: number }>;
  paymentBreakdown: Record<string, { count: number; totalCents: number }>;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  featured: boolean;
  badge: string | null;
  available: boolean;
  prepTimeMin: number;
  askDoneness: boolean;
  category: { name: string; slug: string };
}

interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderCents: number;
  active: boolean;
  usageCount: number;
}

interface OrderRecord {
  id: string;
  orderNumber: number;
  tableNumber: string;
  customerName: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalCents: number;
  createdAt: string;
  items: Array<{ id: string; nameSnapshot: string; quantity: number }>;
}

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: string;
  authProvider: string;
  active: boolean;
}

type AdminTab = "dashboard" | "menu" | "orders" | "coupons" | "settings";

export function AdminClient({
  restaurant: initialRestaurant,
  user,
}: {
  restaurant: RestaurantInfo;
  user: { name: string; email: string; role: string };
}) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [restaurant, setRestaurant] = useState<RestaurantInfo>(initialRestaurant);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);

  // Modal de criação/edição de prato
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemForm, setItemForm] = useState({
    name: "",
    description: "",
    categoryId: "",
    priceReais: "",
    imageUrl: "",
    badge: "",
    featured: false,
    available: true,
    askDoneness: false,
    prepTimeMin: "18",
  });
  const [uploadStatus, setUploadStatus] = useState("");

  // Form cupom
  const [couponForm, setCouponForm] = useState({
    code: "",
    description: "",
    discountType: "PERCENT",
    discountValue: "10",
    minOrderReais: "0",
  });

  // Form novo usuário
  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "KITCHEN",
  });
  const [feedback, setFeedback] = useState("");

  const loadAll = useCallback(async () => {
    const [anRes, itRes, orRes, cpRes, stRes] = await Promise.all([
      fetch(`/api/restaurants/${restaurant.slug}/admin/analytics`, { cache: "no-store" }),
      fetch(`/api/restaurants/${restaurant.slug}/admin/items`, { cache: "no-store" }),
      fetch(`/api/restaurants/${restaurant.slug}/orders`, { cache: "no-store" }),
      fetch(`/api/restaurants/${restaurant.slug}/admin/coupons`, { cache: "no-store" }),
      fetch(`/api/restaurants/${restaurant.slug}/admin/settings`, { cache: "no-store" }),
    ]);

    if (anRes.ok) setAnalytics(await anRes.json());
    if (itRes.ok) {
      const d = await itRes.json();
      setCategories(d.categories || []);
      setItems(d.items || []);
    }
    if (orRes.ok) {
      const d = await orRes.json();
      setOrders(d.orders || []);
    }
    if (cpRes.ok) {
      const d = await cpRes.json();
      setCoupons(d.coupons || []);
    }
    if (stRes.ok) {
      const d = await stRes.json();
      if (d.restaurant) setRestaurant(d.restaurant);
      setStaffUsers(d.users || []);
    }
  }, [restaurant.slug]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function showToast(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3200);
  }

  function openNewItemModal() {
    setEditingItem(null);
    setItemForm({
      name: "",
      description: "",
      categoryId: categories[0]?.id || "",
      priceReais: "",
      imageUrl: "",
      badge: "",
      featured: false,
      available: true,
      askDoneness: false,
      prepTimeMin: "18",
    });
    setUploadStatus("");
    setItemModalOpen(true);
  }

  function openEditItemModal(item: MenuItem) {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      description: item.description,
      categoryId: item.categoryId,
      priceReais: (item.priceCents / 100).toFixed(2).replace(".", ","),
      imageUrl: item.imageUrl || "",
      badge: item.badge || "",
      featured: item.featured,
      available: item.available,
      askDoneness: item.askDoneness,
      prepTimeMin: String(item.prepTimeMin),
    });
    setUploadStatus("");
    setItemModalOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("Comprimindo imagem para WebP...");
    try {
      const { blob, originalKB, compressedKB } = await compressImageToWebP(file);
      const formData = new FormData();
      formData.append(
        "file",
        new File([blob], "upload.webp", { type: "image/webp" })
      );
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setUploadStatus(data.error || "Falha no envio.");
        return;
      }
      setItemForm((f) => ({ ...f, imageUrl: data.url }));
      setUploadStatus(
        `Otimizada com sucesso: ${originalKB} KB → ${compressedKB} KB (WebP)`
      );
    } catch {
      setUploadStatus("Erro ao comprimir imagem.");
    }
  }

  async function saveMenuItem(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(itemForm.priceReais.replace(",", "."));
    const priceCents = Math.round(numericPrice * 100);
    if (!itemForm.name || !itemForm.categoryId || isNaN(priceCents) || priceCents <= 0) {
      showToast("Preencha nome, categoria e preço válido.");
      return;
    }

    const payload = {
      name: itemForm.name,
      description: itemForm.description,
      categoryId: itemForm.categoryId,
      priceCents,
      imageUrl: itemForm.imageUrl || null,
      badge: itemForm.badge || null,
      featured: itemForm.featured,
      available: itemForm.available,
      askDoneness: itemForm.askDoneness,
      prepTimeMin: Number(itemForm.prepTimeMin || 18),
    };

    const url = editingItem
      ? `/api/restaurants/${restaurant.slug}/admin/items/${editingItem.id}`
      : `/api/restaurants/${restaurant.slug}/admin/items`;
    const method = editingItem ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setItemModalOpen(false);
      showToast(editingItem ? "Prato atualizado!" : "Novo prato cadastrado!");
      loadAll();
    }
  }

  async function quickPatchItem(id: string, patch: Record<string, unknown>) {
    const res = await fetch(
      `/api/restaurants/${restaurant.slug}/admin/items/${id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }
    );
    if (res.ok) {
      loadAll();
    }
  }

  async function deleteItem(id: string) {
    if (!confirm("Remover este prato definitivamente do cardápio?")) return;
    const res = await fetch(
      `/api/restaurants/${restaurant.slug}/admin/items/${id}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      showToast("Prato removido.");
      loadAll();
    }
  }

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const rawValue = Number(couponForm.discountValue.replace(",", "."));
    const discountValue =
      couponForm.discountType === "FIXED"
        ? Math.round(rawValue * 100)
        : Math.round(rawValue);
    const minOrderCents = Math.round(
      Number(couponForm.minOrderReais.replace(",", ".") || 0) * 100
    );

    const res = await fetch(`/api/restaurants/${restaurant.slug}/admin/coupons`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponForm.code,
        description: couponForm.description,
        discountType: couponForm.discountType,
        discountValue,
        minOrderCents,
      }),
    });
    if (res.ok) {
      setCouponForm({
        code: "",
        description: "",
        discountType: "PERCENT",
        discountValue: "10",
        minOrderReais: "0",
      });
      showToast("Cupom criado!");
      loadAll();
    }
  }

  async function toggleCoupon(id: string, active: boolean) {
    await fetch(`/api/restaurants/${restaurant.slug}/admin/coupons`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active }),
    });
    loadAll();
  }

  async function deleteCoupon(id: string) {
    await fetch(`/api/restaurants/${restaurant.slug}/admin/coupons?id=${id}`, {
      method: "DELETE",
    });
    loadAll();
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/restaurants/${restaurant.slug}/admin/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(restaurant),
    });
    if (res.ok) {
      showToast("Configurações salvas!");
      loadAll();
    }
  }

  async function createStaffUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/restaurants/${restaurant.slug}/admin/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ createUser: true, ...newUserForm }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Erro ao criar usuário.");
      return;
    }
    setNewUserForm({ name: "", email: "", password: "", role: "KITCHEN" });
    showToast("Usuário cadastrado com acesso individual!");
    loadAll();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const maxHourlyOrders = Math.max(
    1,
    ...(analytics?.ordersByHour.map((h) => h.orders) || [1])
  );

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#E8D8C7]">
      {/* Header Admin */}
      <header className="sticky top-0 z-30 border-b border-[#C17A47]/25 bg-[#0B0B0B]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div>
            <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C17A47]">
              Painel Administrativo • Capturar Solutions
            </p>
            <h1 className="font-playfair text-xl font-bold text-[#E8D8C7]">
              {restaurant.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${restaurant.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C17A47]/35 px-3.5 py-1.5 text-xs font-medium text-[#E8D8C7] hover:border-[#C17A47]"
            >
              Cardápio
              <ExternalLink className="h-3 w-3 text-[#C17A47]" />
            </Link>
            <Link
              href={`/${restaurant.slug}/cozinha`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7A1F16] px-3.5 py-1.5 text-xs font-semibold text-[#E8D8C7] hover:bg-[#93261c]"
            >
              <ChefHat className="h-3.5 w-3.5" />
              Abrir Cozinha/Caixa
            </Link>
            {user.role === "MASTER" && (
              <Link
                href="/master"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C17A47] px-3.5 py-1.5 text-xs font-semibold text-[#C17A47]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Master
              </Link>
            )}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-full border border-[#E8D8C7]/15 px-3 py-1.5 text-xs text-[#E8D8C7]/70 hover:text-[#E8D8C7]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mx-auto max-w-7xl px-4 pb-2 sm:px-6">
          <HorizontalScroll
            contentClassName="flex gap-1"
            arrowSize="sm"
            scrollStep={220}
            ariaLabel="Abas do painel administrativo"
          >
            {(
              [
                { id: "dashboard", label: "Indicadores", icon: BarChart3 },
                { id: "menu", label: "Cardápio & Fotos", icon: UtensilsCrossed },
                { id: "orders", label: "Histórico de Pedidos", icon: Receipt },
                { id: "coupons", label: "Cupons", icon: Tag },
                { id: "settings", label: "Equipe, PIX & Mesas", icon: Settings },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    tab === t.id
                      ? "bg-[#E8D8C7] text-[#0B0B0B]"
                      : "text-[#E8D8C7]/70 hover:bg-[#E8D8C7]/10 hover:text-[#E8D8C7]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </HorizontalScroll>
        </div>
      </header>

      {feedback && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl border border-[#C17A47] bg-[#141414] px-5 py-3 text-xs font-semibold text-[#E8D8C7] shadow-2xl">
          {feedback}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* TAB 1: DASHBOARD & INDICADORES (Ata de Reunião) */}
        {tab === "dashboard" && analytics && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6">
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                  Faturamento Bruto
                </p>
                <p className="mt-2 font-playfair text-3xl font-bold text-[#E8D8C7]">
                  {formatCurrency(analytics.kpis.grossRevenueCents)}
                </p>
                <p className="mt-1 text-xs text-[#E8D8C7]/55">
                  {analytics.kpis.totalOrders} pedidos registrados
                </p>
              </div>

              <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6">
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                  Pratos Vendidos
                </p>
                <p className="mt-2 font-playfair text-3xl font-bold text-[#E8D8C7]">
                  {analytics.kpis.totalDishesSold}
                </p>
                <p className="mt-1 text-xs text-[#E8D8C7]/55">
                  Unidades servidas nas mesas
                </p>
              </div>

              <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6">
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                  Ticket Médio
                </p>
                <p className="mt-2 font-playfair text-3xl font-bold text-[#E8D8C7]">
                  {formatCurrency(analytics.kpis.averageTicketCents)}
                </p>
                <p className="mt-1 text-xs text-[#E8D8C7]/55">
                  Valor médio por comanda
                </p>
              </div>

              <div className="rounded-3xl border border-[#C17A47]/40 bg-[#7A1F16]/25 p-6">
                <p className="flex items-center gap-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                  <Award className="h-3.5 w-3.5" />
                  Item Mais Vendido
                </p>
                <p className="mt-2 font-playfair text-xl font-bold leading-snug text-[#E8D8C7]">
                  {analytics.kpis.bestSellingItem?.name || "—"}
                </p>
                <p className="mt-1 text-xs text-[#E8D8C7]/75">
                  {analytics.kpis.bestSellingItem
                    ? `${analytics.kpis.bestSellingItem.quantity} un. • ${formatCurrency(
                        analytics.kpis.bestSellingItem.revenueCents
                      )}`
                    : "Sem vendas ainda"}
                </p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Gráfico Pedidos por Horário */}
              <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                      Fluxo Operacional
                    </p>
                    <h2 className="mt-1 font-playfair text-xl font-bold">
                      Pedidos por Horário
                    </h2>
                  </div>
                  <TrendingUp className="h-5 w-5 text-[#C17A47]" />
                </div>

                <div className="mt-6 flex h-52 items-end gap-2">
                  {analytics.ordersByHour.map((bucket) => {
                    const heightPct = Math.max(
                      6,
                      Math.round((bucket.orders / maxHourlyOrders) * 100)
                    );
                    return (
                      <div
                        key={bucket.hour}
                        className="group flex flex-1 flex-col items-center gap-2"
                      >
                        <span className="text-[10px] font-semibold text-[#C17A47]">
                          {bucket.orders > 0 ? bucket.orders : ""}
                        </span>
                        <div className="flex h-36 w-full items-end rounded-t-lg bg-[#0B0B0B]/60 p-0.5">
                          <div
                            style={{ height: `${bucket.orders > 0 ? heightPct : 4}%` }}
                            className={`w-full rounded-t-md transition ${
                              bucket.orders > 0
                                ? "bg-gradient-to-t from-[#7A1F16] to-[#C17A47]"
                                : "bg-[#E8D8C7]/10"
                            }`}
                            title={`${bucket.hour}: ${bucket.orders} pedidos (${formatCurrency(
                              bucket.revenueCents
                            )})`}
                          />
                        </div>
                        <span className="text-[10px] text-[#E8D8C7]/55">
                          {bucket.hour}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Itens & Formas de Pagamento */}
              <div className="space-y-6 lg:col-span-5">
                <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6">
                  <h2 className="font-playfair text-xl font-bold">
                    O que mais saiu
                  </h2>
                  <div className="mt-4 space-y-3">
                    {analytics.topItems.map((it, idx) => (
                      <div
                        key={it.name}
                        className="flex items-center justify-between border-b border-[#E8D8C7]/10 pb-2.5 text-xs last:border-0"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7A1F16]/35 font-mono text-[11px] font-bold text-[#C17A47]">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-[#E8D8C7]">
                            {it.name}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block font-bold text-[#C17A47]">
                            {it.quantity} un.
                          </span>
                          <span className="text-[10px] text-[#E8D8C7]/50">
                            {formatCurrency(it.revenueCents)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6">
                  <h2 className="font-playfair text-lg font-bold">
                    Pagamentos
                  </h2>
                  <div className="mt-3 space-y-2 text-xs">
                    {Object.entries(analytics.paymentBreakdown).map(
                      ([method, info]) => (
                        <div
                          key={method}
                          className="flex items-center justify-between rounded-xl bg-[#0B0B0B] px-3.5 py-2.5"
                        >
                          <span className="text-[#E8D8C7]/80">
                            {PAYMENT_METHOD_META[method]?.shortLabel || method} (
                            {info.count})
                          </span>
                          <span className="font-bold text-[#C17A47]">
                            {formatCurrency(info.totalCents)}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GESTÃO DO CARDÁPIO, PREÇOS, DESTAQUES E IMAGENS */}
        {tab === "menu" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-playfair text-2xl font-bold">
                  Cardápio & Disponibilidade
                </h2>
                <p className="text-xs text-[#E8D8C7]/65">
                  Cadastre novos pratos, altere preços, destaque itens e envie
                  fotos já comprimidas em WebP.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewItemModal}
                className="inline-flex items-center gap-2 rounded-full bg-[#7A1F16] px-5 py-2.5 text-xs font-semibold text-[#E8D8C7] transition hover:bg-[#94261c]"
              >
                <Plus className="h-4 w-4" />
                Novo Prato
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 rounded-2xl border border-[#C17A47]/20 bg-[#141414] p-4"
                >
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#0B0B0B]">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#C17A47]/35">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-montserrat text-[9px] font-semibold uppercase tracking-[0.16em] text-[#C17A47]">
                            {item.category.name}
                          </span>
                          <h3 className="font-playfair text-base font-bold text-[#E8D8C7]">
                            {item.name}
                          </h3>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#C17A47]">
                          {formatCurrency(item.priceCents)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          quickPatchItem(item.id, { available: !item.available })
                        }
                        className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                          item.available
                            ? "bg-[#E8D8C7]/15 text-[#E8D8C7]"
                            : "bg-[#7A1F16] text-[#E8D8C7]"
                        }`}
                      >
                        {item.available ? "Disponível" : "Indisponível"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          quickPatchItem(item.id, { featured: !item.featured })
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                          item.featured
                            ? "border-[#C17A47] bg-[#C17A47]/20 text-[#C17A47]"
                            : "border-[#E8D8C7]/15 text-[#E8D8C7]/55"
                        }`}
                      >
                        <Star className="h-3 w-3" />
                        Destaque
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditItemModal(item)}
                        className="rounded-full border border-[#E8D8C7]/20 px-3 py-1 text-[10px] font-semibold text-[#E8D8C7] hover:border-[#C17A47]"
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteItem(item.id)}
                        className="ml-auto text-[#E8D8C7]/40 hover:text-[#7A1F16]"
                        aria-label="Excluir prato"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: HISTÓRICO DE PEDIDOS */}
        {tab === "orders" && (
          <div className="space-y-4">
            <h2 className="font-playfair text-2xl font-bold">
              Histórico Completo de Pedidos
            </h2>
            <div className="overflow-x-auto rounded-3xl border border-[#C17A47]/20 bg-[#141414]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#C17A47]/20 font-montserrat text-[10px] uppercase tracking-[0.16em] text-[#C17A47]">
                  <tr>
                    <th className="px-4 py-3.5">Comanda</th>
                    <th className="px-4 py-3.5">Mesa / Cliente</th>
                    <th className="px-4 py-3.5">Itens</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Pagamento</th>
                    <th className="px-4 py-3.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D8C7]/10">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#E8D8C7]/5">
                      <td className="px-4 py-3.5 font-mono font-bold text-[#C17A47]">
                        #{ord.orderNumber}
                        <span className="block font-sans text-[10px] font-normal text-[#E8D8C7]/50">
                          {formatDateTime(ord.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <strong className="text-[#E8D8C7]">
                          Mesa {ord.tableNumber}
                        </strong>
                        {ord.customerName && (
                          <span className="block text-[#E8D8C7]/60">
                            {ord.customerName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[#E8D8C7]/80">
                        {ord.items
                          .map((i) => `${i.quantity}x ${i.nameSnapshot}`)
                          .join(", ")}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full border border-[#C17A47]/35 px-2.5 py-0.5 text-[10px] font-semibold">
                          {ORDER_STATUS_META[ord.status]?.label || ord.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span>
                          {PAYMENT_METHOD_META[ord.paymentMethod]?.shortLabel}
                        </span>
                        <span className="ml-2 text-[10px] text-[#C17A47]">
                          ({ord.paymentStatus === "PAID" ? "Pago" : "Pendente"})
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#E8D8C7]">
                        {formatCurrency(ord.totalCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: CUPONS */}
        {tab === "coupons" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={createCoupon}
              className="space-y-4 rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6 lg:col-span-5"
            >
              <h2 className="font-playfair text-xl font-bold">
                Cadastrar Cupom
              </h2>
              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Código do Cupom
                </label>
                <input
                  required
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm((c) => ({
                      ...c,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="EX: BEMVINDO10"
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs uppercase text-[#E8D8C7]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Descrição
                </label>
                <input
                  value={couponForm.description}
                  onChange={(e) =>
                    setCouponForm((c) => ({ ...c, description: e.target.value }))
                  }
                  placeholder="10% off na primeira visita"
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                    Tipo
                  </label>
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm((c) => ({
                        ...c,
                        discountType: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                  >
                    <option value="PERCENT">Percentual (%)</option>
                    <option value="FIXED">Valor fixo (R$)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                    Valor
                  </label>
                  <input
                    required
                    value={couponForm.discountValue}
                    onChange={(e) =>
                      setCouponForm((c) => ({
                        ...c,
                        discountValue: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Pedido mínimo (R$)
                </label>
                <input
                  value={couponForm.minOrderReais}
                  onChange={(e) =>
                    setCouponForm((c) => ({ ...c, minOrderReais: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#7A1F16] py-3 text-xs font-semibold text-[#E8D8C7] hover:bg-[#93261c]"
              >
                Criar Cupom
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C17A47]/20 bg-[#141414] p-4"
                >
                  <div>
                    <span className="font-mono text-base font-bold text-[#C17A47]">
                      {c.code}
                    </span>
                    <p className="text-xs text-[#E8D8C7]/75">
                      {c.discountType === "PERCENT"
                        ? `${c.discountValue}% de desconto`
                        : `${formatCurrency(c.discountValue)} de desconto`}{" "}
                      • Mínimo {formatCurrency(c.minOrderCents)} • Usado{" "}
                      {c.usageCount}x
                    </p>
                    {c.description && (
                      <p className="text-[11px] text-[#E8D8C7]/50">
                        {c.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCoupon(c.id, !c.active)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        c.active
                          ? "bg-[#E8D8C7]/15 text-[#E8D8C7]"
                          : "bg-[#7A1F16] text-[#E8D8C7]"
                      }`}
                    >
                      {c.active ? "Ativo" : "Pausado"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCoupon(c.id)}
                      className="text-[#E8D8C7]/40 hover:text-[#7A1F16]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: EQUIPE, PIX, VERSÃO ADICIONAIS & QR CODES DAS MESAS */}
        {tab === "settings" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={saveSettings}
              className="space-y-4 rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6 lg:col-span-6"
            >
              <h2 className="font-playfair text-xl font-bold">
                Operação, PIX & Cardápio
              </h2>

              <label className="flex items-center justify-between rounded-2xl border border-[#C17A47]/25 bg-[#0B0B0B] p-4">
                <div>
                  <p className="text-xs font-semibold text-[#E8D8C7]">
                    Exibir fotos nos adicionais (versão padrão)
                  </p>
                  <p className="text-[11px] text-[#E8D8C7]/55">
                    Define o padrão entre cardápio com ou sem imagem nos
                    adicionais.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={restaurant.showAddonImages}
                  onChange={(e) =>
                    setRestaurant((r) => ({
                      ...r,
                      showAddonImages: e.target.checked,
                    }))
                  }
                  className="h-5 w-5 accent-[#C17A47]"
                />
              </label>

              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Chave PIX oficial do restaurante
                </label>
                <input
                  value={restaurant.pixKey}
                  onChange={(e) =>
                    setRestaurant((r) => ({ ...r, pixKey: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                    Beneficiário PIX
                  </label>
                  <input
                    value={restaurant.pixReceiverName}
                    onChange={(e) =>
                      setRestaurant((r) => ({
                        ...r,
                        pixReceiverName: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                    Taxa de serviço (%) — 0% no Bertola
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={restaurant.serviceFeePercent}
                    onChange={(e) =>
                      setRestaurant((r) => ({
                        ...r,
                        serviceFeePercent: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                    Quantidade de Mesas
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={restaurant.tableCount}
                    onChange={(e) =>
                      setRestaurant((r) => ({
                        ...r,
                        tableCount: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                    Integração PDV (futuro)
                  </label>
                  <select
                    value={restaurant.posIntegration}
                    onChange={(e) =>
                      setRestaurant((r) => ({
                        ...r,
                        posIntegration: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2.5 text-xs text-[#E8D8C7]"
                  >
                    <option value="NONE">100% Próprio (Capturar Nativo)</option>
                    <option value="SAIPOS">Saipos Garçom (Hook preparado)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-[#7A1F16] py-3 text-xs font-semibold text-[#E8D8C7] hover:bg-[#93261c]"
              >
                Salvar Configurações
              </button>
            </form>

            {/* Equipe Individual & Links de Mesa */}
            <div className="space-y-6 lg:col-span-6">
              <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6">
                <h2 className="flex items-center gap-2 font-playfair text-xl font-bold">
                  <Users className="h-5 w-5 text-[#C17A47]" />
                  Acessos Individuais da Equipe
                </h2>
                <div className="mt-4 space-y-2">
                  {staffUsers.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-xl bg-[#0B0B0B] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#E8D8C7]">{u.name}</p>
                        <p className="text-[11px] text-[#E8D8C7]/55">
                          {u.email} • {u.role === "RESTAURANT_ADMIN" ? "Admin" : "Cozinha/Caixa"}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#C17A47]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {u.active ? "Ativo" : "Inativo"}
                      </span>
                    </div>
                  ))}
                </div>

                <form onSubmit={createStaffUser} className="mt-4 space-y-2.5 border-t border-[#E8D8C7]/10 pt-4">
                  <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C17A47]">
                    Novo acesso (e-mail institucional ou Gmail)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="Nome"
                      value={newUserForm.name}
                      onChange={(e) =>
                        setNewUserForm((u) => ({ ...u, name: e.target.value }))
                      }
                      className="rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2 text-xs text-[#E8D8C7]"
                    />
                    <input
                      required
                      type="email"
                      placeholder="email@gmail.com"
                      value={newUserForm.email}
                      onChange={(e) =>
                        setNewUserForm((u) => ({ ...u, email: e.target.value }))
                      }
                      className="rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2 text-xs text-[#E8D8C7]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      type="password"
                      placeholder="Senha (mín. 6)"
                      value={newUserForm.password}
                      onChange={(e) =>
                        setNewUserForm((u) => ({ ...u, password: e.target.value }))
                      }
                      className="rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2 text-xs text-[#E8D8C7]"
                    />
                    <select
                      value={newUserForm.role}
                      onChange={(e) =>
                        setNewUserForm((u) => ({ ...u, role: e.target.value }))
                      }
                      className="rounded-xl border border-[#C17A47]/25 bg-[#0B0B0B] px-3 py-2 text-xs text-[#E8D8C7]"
                    >
                      <option value="KITCHEN">Cozinha / Caixa</option>
                      <option value="RESTAURANT_ADMIN">Admin Restaurante</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl border border-[#C17A47] py-2 text-xs font-semibold text-[#C17A47] hover:bg-[#C17A47] hover:text-[#0B0B0B]"
                  >
                    Adicionar Usuário
                  </button>
                </form>
              </div>

              {/* Links diretos para QR Codes das mesas */}
              <div className="rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-6">
                <h2 className="flex items-center gap-2 font-playfair text-lg font-bold">
                  <QrCode className="h-5 w-5 text-[#C17A47]" />
                  Links de QR Code por Mesa
                </h2>
                <p className="mt-1 text-xs text-[#E8D8C7]/60">
                  Cada mesa pode ter seu próprio QR Code apontando para a URL
                  com o número da mesa já preenchido:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from(
                    { length: Math.min(12, restaurant.tableCount) },
                    (_, i) => String(i + 1).padStart(2, "0")
                  ).map((mesa) => (
                    <Link
                      key={mesa}
                      href={`/${restaurant.slug}/mesa/${mesa}`}
                      target="_blank"
                      className="rounded-xl border border-[#C17A47]/30 bg-[#0B0B0B] px-3 py-1.5 font-mono text-[11px] text-[#E8D8C7] hover:border-[#C17A47] hover:text-[#C17A47]"
                    >
                      /{restaurant.slug}/mesa/{mesa}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal Criar / Editar Prato com Compressão WebP */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={saveMenuItem}
            className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl border border-[#C17A47]/35 bg-[#0B0B0B] p-6 text-[#E8D8C7]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-playfair text-2xl font-bold">
                {editingItem ? "Editar Prato" : "Cadastrar Novo Prato"}
              </h3>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="text-[#E8D8C7]/60 hover:text-[#E8D8C7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Nome do Prato
                </label>
                <input
                  required
                  value={itemForm.name}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#141414] px-3 py-2.5 text-sm text-[#E8D8C7]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Categoria
                </label>
                <select
                  required
                  value={itemForm.categoryId}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, categoryId: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#141414] px-3 py-2.5 text-xs text-[#E8D8C7]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Preço (R$)
                </label>
                <input
                  required
                  placeholder="98,00"
                  value={itemForm.priceReais}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, priceReais: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#141414] px-3 py-2.5 text-sm text-[#E8D8C7]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Descrição gastronômica
                </label>
                <textarea
                  rows={3}
                  value={itemForm.description}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#141414] px-3 py-2 text-xs text-[#E8D8C7]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Selo / Badge (opcional)
                </label>
                <input
                  placeholder="Ex.: Carro-Chefe"
                  value={itemForm.badge}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, badge: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#141414] px-3 py-2 text-xs text-[#E8D8C7]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#E8D8C7]/70">
                  Tempo de preparo (min)
                </label>
                <input
                  type="number"
                  value={itemForm.prepTimeMin}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, prepTimeMin: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#C17A47]/25 bg-[#141414] px-3 py-2 text-xs text-[#E8D8C7]"
                />
              </div>

              {/* Upload com Compressão Automática WebP */}
              <div className="sm:col-span-2 rounded-2xl border border-[#C17A47]/25 bg-[#141414] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#E8D8C7]">
                    Foto do Prato (compressão automática WebP)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#7A1F16] px-3 py-1.5 text-[11px] font-semibold text-[#E8D8C7] hover:bg-[#93261c]">
                    <Upload className="h-3.5 w-3.5" />
                    Enviar Foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {uploadStatus && (
                  <p className="mt-2 text-[11px] text-[#C17A47]">
                    {uploadStatus}
                  </p>
                )}
                {itemForm.imageUrl && (
                  <img
                    src={itemForm.imageUrl}
                    alt="Preview"
                    className="mt-2.5 h-28 w-full rounded-xl object-cover"
                  />
                )}
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={itemForm.featured}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, featured: e.target.checked }))
                  }
                  className="accent-[#C17A47]"
                />
                Destacar nas Sugestões da Casa
              </label>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={itemForm.askDoneness}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, askDoneness: e.target.checked }))
                  }
                  className="accent-[#C17A47]"
                />
                Perguntar Ponto da Carne
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#7A1F16] py-3 text-xs font-semibold text-[#E8D8C7] hover:bg-[#93261c]"
            >
              {editingItem ? "Salvar Alterações" : "Cadastrar no Cardápio"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
