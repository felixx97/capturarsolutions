"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  CreditCard,
  Flame,
  Image as ImageIcon,
  ImageOff,
  MapPin,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { BertolaWordmark } from "@/components/BertolaWordmark";
import { HorizontalScroll } from "@/components/ui/HorizontalScroll";
import {
  formatCurrency,
  formatTime,
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
} from "@/lib/format";

interface Addon {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  available: boolean;
}

interface AddonGroup {
  id: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  appliesToCategories: string;
  addons: Addon[];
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
  suggestedIds: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  items: MenuItem[];
}

interface RestaurantData {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  heroImageUrl: string | null;
  serviceFeePercent: number;
  showAddonImages: boolean;
  openingHours: string;
  executiveHours: string;
  address: string;
  phone: string;
  tableCount: number;
  categories: Category[];
  addonGroups: AddonGroup[];
  coupons: Array<{
    code: string;
    description: string;
    discountType: string;
    discountValue: number;
    minOrderCents: number;
  }>;
}

interface CartItem {
  cartKey: string;
  menuItem: MenuItem;
  quantity: number;
  doneness?: string;
  notes?: string;
  addons: Addon[];
}

interface TrackedOrder {
  id: string;
  orderNumber: number;
  tableNumber: string;
  customerName: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  pixPayload: string | null;
  pixReceiptCode: string | null;
  subtotalCents: number;
  discountCents: number;
  serviceFeeCents: number;
  totalCents: number;
  couponCode: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    nameSnapshot: string;
    quantity: number;
    doneness: string | null;
    notes: string | null;
    addonsJson: string;
    totalPriceCents: number;
  }>;
}

const DONENESS_OPTIONS = [
  "Mal Passado",
  "Ao Ponto para Mal",
  "Ao Ponto",
  "Ao Ponto para Bem",
  "Bem Passado",
];

export function MenuClient({
  restaurant,
  initialTable,
  initialShowAddonImages,
}: {
  restaurant: RestaurantData;
  initialTable: string;
  initialShowAddonImages: boolean;
}) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [tableNumber, setTableNumber] = useState(initialTable || "05");
  const [editingTable, setEditingTable] = useState(false);

  // Ata de Reunião: alternar versão COM imagens nos adicionais vs SEM imagens nos adicionais
  const [showAddonImages, setShowAddonImages] = useState(initialShowAddonImages);

  // Modal de customização de prato
  const [selectedItem, setSelectedItem] = useState<{
    item: MenuItem;
    categorySlug: string;
  } | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [modalDoneness, setModalDoneness] = useState("Ao Ponto");
  const [modalAddonIds, setModalAddonIds] = useState<string[]>([]);
  const [modalNotes, setModalNotes] = useState("");

  // Carrinho & Checkout
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "PIX" | "CASHIER_CARD" | "CASHIER_CASH"
  >("PIX");

  // Cupom
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    description: string;
    discountCents: number;
  } | null>(null);
  const [couponError, setCouponError] = useState("");

  // Envio & Acompanhamento ao vivo
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [activeOrder, setActiveOrder] = useState<TrackedOrder | null>(null);
  const [pixQrDataUrl, setPixQrDataUrl] = useState<string | null>(null);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [confirmingPix, setConfirmingPix] = useState(false);

  // Restaura pedido ativo da sessão da mesa
  useEffect(() => {
    const savedId = localStorage.getItem(`capturar_order_${restaurant.slug}`);
    if (savedId) {
      fetch(`/api/restaurants/${restaurant.slug}/orders/${savedId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.order) {
            setActiveOrder(data.order);
            setPixQrDataUrl(data.pixQrDataUrl || null);
          }
        })
        .catch(() => {});
    }
  }, [restaurant.slug]);

  // Polling leve do status do pedido ativo (Novo -> Em preparo -> Pronto)
  useEffect(() => {
    if (!activeOrder) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/restaurants/${restaurant.slug}/orders/${activeOrder.id}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.order) {
            setActiveOrder(data.order);
          }
        }
      } catch {
        // Silencioso em caso de rede instável
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeOrder?.id, restaurant.slug]);

  const allItems = useMemo(
    () =>
      restaurant.categories.flatMap((cat) =>
        cat.items.map((item) => ({ ...item, categorySlug: cat.slug, categoryName: cat.name }))
      ),
    [restaurant.categories]
  );

  const featuredItems = useMemo(
    () => allItems.filter((i) => i.featured && i.available),
    [allItems]
  );

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return restaurant.categories
      .filter((cat) => activeCategory === "all" || cat.slug === activeCategory)
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            (item.badge && item.badge.toLowerCase().includes(q)) ||
            cat.name.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [restaurant.categories, search, activeCategory]);

  // Sugestões inteligentes de harmonização no carrinho
  const cartSuggestions = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.menuItem.id));
    const suggestedIds = new Set<string>();
    for (const entry of cart) {
      try {
        const parsed = JSON.parse(entry.menuItem.suggestedIds || "[]") as string[];
        parsed.forEach((id) => suggestedIds.add(id));
      } catch {
        // ignore
      }
    }
    const matched = allItems.filter(
      (i) => i.available && !inCartIds.has(i.id) && suggestedIds.has(i.id)
    );
    if (matched.length >= 2) return matched.slice(0, 3);
    // Completa com destaques disponíveis que não estão no carrinho
    const fallback = allItems.filter(
      (i) =>
        i.available &&
        !inCartIds.has(i.id) &&
        !matched.some((m) => m.id === i.id) &&
        (i.featured || i.categorySlug === "bebidas" || i.categorySlug === "sobremesas")
    );
    return [...matched, ...fallback].slice(0, 3);
  }, [cart, allItems]);

  const applicableAddonGroups = useMemo(() => {
    if (!selectedItem) return [];
    return restaurant.addonGroups.filter((grp) => {
      if (grp.appliesToCategories === "*") return true;
      try {
        const list = JSON.parse(grp.appliesToCategories) as string[];
        return list.includes(selectedItem.categorySlug);
      } catch {
        return true;
      }
    });
  }, [selectedItem, restaurant.addonGroups]);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalCents = cart.reduce((sum, entry) => {
    const addonsCents = entry.addons.reduce((a, ad) => a + ad.priceCents, 0);
    return sum + (entry.menuItem.priceCents + addonsCents) * entry.quantity;
  }, 0);
  const discountCents = appliedCoupon
    ? Math.min(subtotalCents, appliedCoupon.discountCents)
    : 0;
  const taxable = Math.max(0, subtotalCents - discountCents);
  const serviceFeeCents =
    restaurant.serviceFeePercent > 0
      ? Math.round((taxable * restaurant.serviceFeePercent) / 100)
      : 0;
  const totalCents = taxable + serviceFeeCents;

  function openItemModal(item: MenuItem, categorySlug: string) {
    if (!item.available) return;
    setSelectedItem({ item, categorySlug });
    setModalQty(1);
    setModalDoneness("Ao Ponto");
    setModalAddonIds([]);
    setModalNotes("");
  }

  function toggleModalAddon(addonId: string, maxSelect: number, groupAddonIds: string[]) {
    setModalAddonIds((prev) => {
      if (prev.includes(addonId)) {
        return prev.filter((id) => id !== addonId);
      }
      const selectedInGroup = prev.filter((id) => groupAddonIds.includes(id));
      if (selectedInGroup.length >= maxSelect) {
        return prev;
      }
      return [...prev, addonId];
    });
  }

  function addSelectedToCart() {
    if (!selectedItem) return;
    const allAddons = restaurant.addonGroups.flatMap((g) => g.addons);
    const chosenAddons = allAddons.filter((a) => modalAddonIds.includes(a.id));
    const key = [
      selectedItem.item.id,
      selectedItem.item.askDoneness ? modalDoneness : "",
      chosenAddons.map((a) => a.id).sort().join(","),
      modalNotes.trim(),
    ].join("|");

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.cartKey === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + modalQty };
        return next;
      }
      return [
        ...prev,
        {
          cartKey: key,
          menuItem: selectedItem.item,
          quantity: modalQty,
          doneness: selectedItem.item.askDoneness ? modalDoneness : undefined,
          notes: modalNotes.trim() || undefined,
          addons: chosenAddons,
        },
      ];
    });
    setSelectedItem(null);
  }

  function quickAddItem(item: MenuItem) {
    if (!item.available) return;
    if (item.askDoneness) {
      const cat = restaurant.categories.find((c) => c.id === item.categoryId);
      openItemModal(item, cat?.slug || "");
      return;
    }
    const key = `${item.id}|||`;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.cartKey === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { cartKey: key, menuItem: item, quantity: 1, addons: [] }];
    });
  }

  function updateCartQty(cartKey: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  async function applyCoupon(codeOverride?: string) {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponError("");
    try {
      const res = await fetch(`/api/restaurants/${restaurant.slug}/coupons/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalCents }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error || "Cupom inválido.");
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon(data.coupon);
      setCouponInput(data.coupon.code);
    } catch {
      setCouponError("Erro ao validar cupom.");
    }
  }

  async function submitOrder() {
    if (cart.length === 0) return;
    setSubmitting(true);
    setOrderError("");
    try {
      const res = await fetch(`/api/restaurants/${restaurant.slug}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber,
          customerName: customerName.trim() || undefined,
          customerNotes: customerNotes.trim() || undefined,
          paymentMethod,
          couponCode: appliedCoupon?.code || undefined,
          items: cart.map((c) => ({
            menuItemId: c.menuItem.id,
            quantity: c.quantity,
            doneness: c.doneness,
            notes: c.notes,
            addonIds: c.addons.map((a) => a.id),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || "Não foi possível enviar o pedido.");
        setSubmitting(false);
        return;
      }

      setActiveOrder(data.order);
      setPixQrDataUrl(data.pixQrDataUrl || null);
      localStorage.setItem(`capturar_order_${restaurant.slug}`, data.order.id);
      setCart([]);
      setAppliedCoupon(null);
      setCouponInput("");
      setCustomerNotes("");
      setCartOpen(false);
      setTrackerOpen(true);
    } catch {
      setOrderError("Erro de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyPixCode() {
    if (!activeOrder?.pixPayload) return;
    try {
      await navigator.clipboard.writeText(activeOrder.pixPayload);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      // fallback silencioso
    }
  }

  async function confirmPixPayment() {
    if (!activeOrder) return;
    setConfirmingPix(true);
    try {
      const res = await fetch(
        `/api/restaurants/${restaurant.slug}/orders/${activeOrder.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "confirm_pix" }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setActiveOrder(data.order);
      }
    } finally {
      setConfirmingPix(false);
    }
  }

  const modalUnitTotalCents = useMemo(() => {
    if (!selectedItem) return 0;
    const allAddons = restaurant.addonGroups.flatMap((g) => g.addons);
    const addonsSum = allAddons
      .filter((a) => modalAddonIds.includes(a.id))
      .reduce((acc, a) => acc + a.priceCents, 0);
    return (selectedItem.item.priceCents + addonsSum) * modalQty;
  }, [selectedItem, restaurant.addonGroups, modalAddonIds, modalQty]);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#E8D8C7] pb-28">
      {/* Barra Superior Editorial */}
      <header className="sticky top-0 z-30 border-b border-[#C17A47]/20 bg-[#0B0B0B]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <BertolaWordmark name={restaurant.name} compact />

          <div className="flex items-center gap-2">
            {/* Switch para avaliação da Ata: Adicionais com imagem vs sem imagem */}
            <button
              type="button"
              onClick={() => setShowAddonImages((v) => !v)}
              title="Alternar versão do cardápio (adicionais com ou sem imagem) para avaliação"
              className="hidden items-center gap-1.5 rounded-full border border-[#C17A47]/35 bg-[#0B0B0B] px-3 py-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E8D8C7]/85 transition hover:border-[#C17A47] sm:inline-flex"
            >
              {showAddonImages ? (
                <>
                  <ImageIcon className="h-3.5 w-3.5 text-[#C17A47]" />
                  Adicionais: c/ foto
                </>
              ) : (
                <>
                  <ImageOff className="h-3.5 w-3.5 text-[#C17A47]" />
                  Adicionais: s/ foto
                </>
              )}
            </button>

            {/* Seletor de Mesa */}
            <button
              type="button"
              onClick={() => setEditingTable(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C17A47]/45 bg-[#7A1F16]/25 px-3.5 py-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8D8C7] transition hover:bg-[#7A1F16]/45"
            >
              <Utensils className="h-3.5 w-3.5 text-[#C17A47]" />
              Mesa {tableNumber}
            </button>

            {activeOrder && (
              <button
                type="button"
                onClick={() => setTrackerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#7A1F16] px-3 py-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E8D8C7] transition hover:bg-[#8f251b]"
              >
                <Receipt className="h-3.5 w-3.5" />#{activeOrder.orderNumber}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Editorial Gastronômico */}
      <section className="relative overflow-hidden border-b border-[#C17A47]/20">
        <div className="absolute inset-0">
          <img
            src={restaurant.heroImageUrl || "/images/bertola/hero-parrilla.jpg"}
            alt={restaurant.name}
            className="h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/70 to-[#0B0B0B]/30" />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-16">
          <BertolaWordmark name={restaurant.name} tagline={restaurant.tagline} />

          <p className="mt-4 max-w-xl font-playfair text-lg italic leading-relaxed text-[#E8D8C7]/90 sm:text-xl">
            “O sabor da parrilla começa na escolha do corte. Brasa acesa, mesa pronta.”
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#E8D8C7]/80">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#C17A47]" />
              {restaurant.executiveHours}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#C17A47]" />
              {restaurant.address}
            </span>
            {restaurant.serviceFeePercent === 0 && (
              <span className="rounded-full border border-[#C17A47]/40 px-2.5 py-0.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C17A47]">
                Sem taxa de serviço
              </span>
            )}
          </div>

          {/* Toggle mobile para versão dos adicionais */}
          <div className="mt-5 flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => setShowAddonImages((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C17A47]/40 bg-[#0B0B0B]/80 px-3 py-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E8D8C7]"
            >
              {showAddonImages ? (
                <>
                  <ImageIcon className="h-3.5 w-3.5 text-[#C17A47]" />
                  Versão: Adicionais c/ imagem
                </>
              ) : (
                <>
                  <ImageOff className="h-3.5 w-3.5 text-[#C17A47]" />
                  Versão: Adicionais s/ imagem
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Busca & Categorias Sticky */}
      <div className="sticky top-[57px] z-20 border-b border-[#C17A47]/20 bg-[#0B0B0B]/95 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[#C17A47]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cortes, almoço executivo, vinhos, entradas..."
              className="w-full rounded-full border border-[#C17A47]/30 bg-[#E8D8C7]/5 py-2.5 pl-11 pr-10 text-sm text-[#E8D8C7] placeholder:text-[#E8D8C7]/45 outline-none transition focus:border-[#C17A47] focus:bg-[#E8D8C7]/10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3.5 top-3 text-[#E8D8C7]/60 hover:text-[#E8D8C7]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <HorizontalScroll
            className="mt-3"
            contentClassName="flex items-center gap-2 pb-1"
            arrowSize="sm"
            scrollStep={240}
            ariaLabel="Categorias do cardápio"
          >
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`shrink-0 rounded-full px-4 py-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.16em] transition ${
                activeCategory === "all"
                  ? "bg-[#7A1F16] text-[#E8D8C7]"
                  : "border border-[#C17A47]/25 text-[#E8D8C7]/75 hover:border-[#C17A47]"
              }`}
            >
              Todo o Cardápio
            </button>
            {restaurant.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.slug)}
                className={`shrink-0 rounded-full px-4 py-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.16em] transition ${
                  activeCategory === cat.slug
                    ? "bg-[#7A1F16] text-[#E8D8C7]"
                    : "border border-[#C17A47]/25 text-[#E8D8C7]/75 hover:border-[#C17A47]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </HorizontalScroll>
        </div>
      </div>

      {/* Destaques & Sugestões da Casa (Editorial) */}
      {!search && activeCategory === "all" && featuredItems.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
          <div className="flex items-end justify-between border-b border-[#C17A47]/20 pb-3">
            <div>
              <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C17A47]">
                Seleção da Brasa
              </p>
              <h2 className="mt-1 font-playfair text-2xl font-bold text-[#E8D8C7]">
                Sugestões da Casa
              </h2>
            </div>
            <span className="hidden text-xs italic text-[#E8D8C7]/60 sm:inline">
              Toque para escolher o ponto e adicionais
            </span>
          </div>

          <HorizontalScroll
            className="mt-5"
            contentClassName="flex gap-4 pb-2"
            arrowSize="md"
            scrollStep={290}
            ariaLabel="Sugestões da Casa"
          >
            {featuredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => openItemModal(item, item.categorySlug)}
                className="group w-[270px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-[#C17A47]/25 bg-[#E8D8C7] text-[#0B0B0B] transition hover:border-[#C17A47]"
              >
                <div className="relative h-40 w-full overflow-hidden bg-[#0B0B0B]">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      draggable={false}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#C17A47]/40">
                      <Flame className="h-8 w-8" />
                    </div>
                  )}
                  {item.badge && (
                    <span className="absolute left-3 top-3 rounded-full bg-[#7A1F16] px-2.5 py-1 font-montserrat text-[9px] font-semibold uppercase tracking-[0.16em] text-[#E8D8C7]">
                      {item.badge}
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-playfair text-lg font-bold leading-snug text-[#0B0B0B]">
                    {item.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#0B0B0B]/70">
                    {item.description}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#0B0B0B]/10 pt-3">
                    <span className="text-sm font-bold text-[#7A1F16]">
                      {formatCurrency(item.priceCents)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0B0B0B] px-3 py-1 font-montserrat text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E8D8C7]">
                      <Plus className="h-3 w-3 text-[#C17A47]" />
                      Pedir
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </HorizontalScroll>
        </section>
      )}

      {/* Listagem por Categorias */}
      <main className="mx-auto max-w-5xl space-y-12 px-4 pt-10 sm:px-6">
        {filteredCategories.length === 0 ? (
          <div className="rounded-3xl border border-[#C17A47]/25 bg-[#E8D8C7]/5 p-12 text-center">
            <Search className="mx-auto h-8 w-8 text-[#C17A47]" />
            <h3 className="mt-3 font-playfair text-xl font-semibold text-[#E8D8C7]">
              Nenhum prato encontrado para “{search}”
            </h3>
            <p className="mt-1 text-sm text-[#E8D8C7]/65">
              Tente buscar por Ancho, Chorizo, Executivo, Provoleta ou Malbec.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveCategory("all");
              }}
              className="mt-5 rounded-full bg-[#7A1F16] px-5 py-2 text-xs font-semibold text-[#E8D8C7]"
            >
              Limpar busca
            </button>
          </div>
        ) : (
          filteredCategories.map((category) => (
            <section key={category.id} id={category.slug}>
              <div className="border-b border-[#C17A47]/25 pb-3">
                <h2 className="font-playfair text-2xl font-bold text-[#E8D8C7] sm:text-3xl">
                  {category.name}
                </h2>
                {category.description && (
                  <p className="mt-1 text-sm text-[#E8D8C7]/65">
                    {category.description}
                  </p>
                )}
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {category.items.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => openItemModal(item, category.slug)}
                    className={`group flex overflow-hidden rounded-2xl border transition ${
                      item.available
                        ? "cursor-pointer border-[#C17A47]/20 bg-[#E8D8C7] text-[#0B0B0B] hover:border-[#C17A47]"
                        : "cursor-not-allowed border-[#E8D8C7]/10 bg-[#E8D8C7]/10 text-[#E8D8C7]/50"
                    }`}
                  >
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {item.badge && item.available && (
                            <span className="rounded-full bg-[#7A1F16] px-2.5 py-0.5 font-montserrat text-[9px] font-semibold uppercase tracking-[0.14em] text-[#E8D8C7]">
                              {item.badge}
                            </span>
                          )}
                          {!item.available && (
                            <span className="rounded-full border border-[#C17A47]/40 px-2.5 py-0.5 font-montserrat text-[9px] font-semibold uppercase tracking-[0.14em] text-[#C17A47]">
                              Temporariamente indisponível
                            </span>
                          )}
                        </div>
                        <h3
                          className={`mt-1.5 font-playfair text-lg font-bold leading-snug ${
                            item.available ? "text-[#0B0B0B]" : "text-[#E8D8C7]/55"
                          }`}
                        >
                          {item.name}
                        </h3>
                        <p
                          className={`mt-1 line-clamp-3 text-xs leading-relaxed ${
                            item.available ? "text-[#0B0B0B]/70" : "text-[#E8D8C7]/45"
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between pt-2">
                        <div>
                          <span
                            className={`text-base font-bold ${
                              item.available ? "text-[#7A1F16]" : "text-[#E8D8C7]/40"
                            }`}
                          >
                            {formatCurrency(item.priceCents)}
                          </span>
                          <span
                            className={`ml-2 text-[11px] ${
                              item.available ? "text-[#0B0B0B]/55" : "text-[#E8D8C7]/35"
                            }`}
                          >
                            ~{item.prepTimeMin} min
                          </span>
                        </div>
                        {item.available && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openItemModal(item, category.slug);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B0B0B] text-[#E8D8C7] transition group-hover:bg-[#7A1F16]"
                            aria-label={`Adicionar ${item.name}`}
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {item.imageUrl && (
                      <div className="relative w-32 shrink-0 overflow-hidden bg-[#0B0B0B] sm:w-36">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className={`h-full w-full object-cover transition duration-500 ${
                            item.available
                              ? "group-hover:scale-105"
                              : "grayscale opacity-40"
                          }`}
                        />
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))
        )}

        {/* Rodapé institucional com atalhos discretos */}
        <footer className="border-t border-[#C17A47]/20 pt-8 text-center text-xs text-[#E8D8C7]/55">
          <p className="font-playfair text-sm italic text-[#E8D8C7]/80">
            {restaurant.name} • {restaurant.tagline}
          </p>
          <p className="mt-1">
            {restaurant.openingHours} • {restaurant.phone}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 font-montserrat text-[10px] uppercase tracking-[0.16em]">
            <Link href="/" className="text-[#C17A47] hover:underline">
              Capturar Solutions
            </Link>
            <span>•</span>
            <Link
              href={`/${restaurant.slug}/cozinha`}
              className="hover:text-[#E8D8C7]"
            >
              Acesso Cozinha/Caixa
            </Link>
            <span>•</span>
            <Link
              href={`/${restaurant.slug}/admin`}
              className="hover:text-[#E8D8C7]"
            >
              Painel Administrativo
            </Link>
          </div>
        </footer>
      </main>

      {/* Barra Flutuante da Sacola */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 mx-auto max-w-2xl px-4">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl border border-[#C17A47]/50 bg-[#7A1F16] px-5 py-4 text-[#E8D8C7] shadow-2xl transition hover:bg-[#8d241a]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0B0B0B]/35 text-xs font-bold">
                {cartCount}
              </span>
              <div className="text-left">
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E8D8C7]/80">
                  Mesa {tableNumber}
                </p>
                <p className="text-sm font-semibold">Ver Pedido & Pagamento</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold">
                {formatCurrency(totalCents)}
              </span>
              <ShoppingBag className="h-5 w-5 text-[#C17A47]" />
            </div>
          </button>
        </div>
      )}

      {/* Modal: Selecionar Mesa */}
      {editingTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-[#C17A47]/35 bg-[#0B0B0B] p-6 text-[#E8D8C7]">
            <div className="flex items-center justify-between">
              <h3 className="font-playfair text-xl font-bold">
                Qual é a sua mesa?
              </h3>
              <button
                type="button"
                onClick={() => setEditingTable(false)}
                className="text-[#E8D8C7]/60 hover:text-[#E8D8C7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#E8D8C7]/65">
              Confirme o número da mesa para a cozinha direcionar sua comanda.
            </p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {Array.from({ length: Math.min(20, restaurant.tableCount) }, (_, i) =>
                String(i + 1).padStart(2, "0")
              ).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setTableNumber(num);
                    setEditingTable(false);
                  }}
                  className={`rounded-xl py-2.5 text-xs font-semibold transition ${
                    tableNumber === num
                      ? "bg-[#7A1F16] text-[#E8D8C7]"
                      : "border border-[#C17A47]/25 bg-[#E8D8C7]/5 text-[#E8D8C7] hover:border-[#C17A47]"
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detalhe e Personalização do Prato */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#C17A47]/35 bg-[#0B0B0B] text-[#E8D8C7] sm:rounded-3xl">
            <div className="relative h-52 shrink-0 bg-[#0B0B0B]">
              {selectedItem.item.imageUrl && (
                <img
                  src={selectedItem.item.imageUrl}
                  alt={selectedItem.item.name}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-transparent to-black/30" />
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#0B0B0B]/80 text-[#E8D8C7] transition hover:bg-[#7A1F16]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-playfair text-2xl font-bold text-[#E8D8C7]">
                    {selectedItem.item.name}
                  </h3>
                  <span className="shrink-0 text-lg font-bold text-[#C17A47]">
                    {formatCurrency(selectedItem.item.priceCents)}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#E8D8C7]/75">
                  {selectedItem.item.description}
                </p>
              </div>

              {/* Ponto da Carne */}
              {selectedItem.item.askDoneness && (
                <div className="border-t border-[#C17A47]/20 pt-5">
                  <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                    Ponto da Carne • Obrigatório
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {DONENESS_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setModalDoneness(opt)}
                        className={`rounded-full px-3.5 py-2 text-xs font-medium transition ${
                          modalDoneness === opt
                            ? "bg-[#7A1F16] text-[#E8D8C7]"
                            : "border border-[#C17A47]/30 text-[#E8D8C7]/80 hover:border-[#C17A47]"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Adicionais (com ou sem imagem — alternável conforme Ata) */}
              {applicableAddonGroups.map((group) => {
                const groupIds = group.addons.map((a) => a.id);
                return (
                  <div
                    key={group.id}
                    className="border-t border-[#C17A47]/20 pt-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                        {group.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAddonImages((v) => !v)}
                        className="text-[11px] text-[#E8D8C7]/55 underline-offset-2 hover:text-[#C17A47] hover:underline"
                      >
                        {showAddonImages ? "Ocultar fotos" : "Mostrar fotos"}
                      </button>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {group.addons.map((addon) => {
                        const checked = modalAddonIds.includes(addon.id);
                        return (
                          <button
                            key={addon.id}
                            type="button"
                            disabled={!addon.available}
                            onClick={() =>
                              toggleModalAddon(addon.id, group.maxSelect, groupIds)
                            }
                            className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${
                              !addon.available
                                ? "cursor-not-allowed border-[#E8D8C7]/10 opacity-45"
                                : checked
                                  ? "border-[#C17A47] bg-[#7A1F16]/25"
                                  : "border-[#E8D8C7]/15 bg-[#E8D8C7]/5 hover:border-[#C17A47]/50"
                            }`}
                          >
                            {showAddonImages && addon.imageUrl && (
                              <img
                                src={addon.imageUrl}
                                alt={addon.name}
                                className="h-14 w-14 shrink-0 rounded-xl object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#E8D8C7]">
                                {addon.name}
                              </p>
                              <p className="truncate text-xs text-[#E8D8C7]/60">
                                {addon.available
                                  ? addon.description
                                  : "Temporariamente indisponível"}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <span className="text-xs font-semibold text-[#C17A47]">
                                +{formatCurrency(addon.priceCents)}
                              </span>
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                  checked
                                    ? "border-[#C17A47] bg-[#C17A47] text-[#0B0B0B]"
                                    : "border-[#E8D8C7]/35"
                                }`}
                              >
                                {checked && <Check className="h-3.5 w-3.5" />}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Observação */}
              <div className="border-t border-[#C17A47]/20 pt-5">
                <label className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                  Alguma observação para a cozinha?
                </label>
                <textarea
                  rows={2}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="Ex.: sem alho, servir o molho à parte..."
                  className="mt-2 w-full rounded-xl border border-[#C17A47]/25 bg-[#E8D8C7]/5 p-3 text-sm text-[#E8D8C7] placeholder:text-[#E8D8C7]/40 outline-none focus:border-[#C17A47]"
                />
              </div>
            </div>

            {/* Footer do Modal */}
            <div className="flex items-center justify-between gap-4 border-t border-[#C17A47]/25 bg-[#0B0B0B] px-6 py-4">
              <div className="flex items-center gap-2 rounded-full border border-[#C17A47]/35 px-2 py-1">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[#E8D8C7] hover:bg-[#E8D8C7]/10"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-bold">
                  {modalQty}
                </span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => q + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[#E8D8C7] hover:bg-[#E8D8C7]/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={addSelectedToCart}
                className="flex flex-1 items-center justify-between rounded-full bg-[#7A1F16] px-5 py-3 text-sm font-semibold text-[#E8D8C7] transition hover:bg-[#91261b]"
              >
                <span>Adicionar à Mesa</span>
                <span>{formatCurrency(modalUnitTotalCents)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer do Carrinho & Checkout */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-[#C17A47]/30 bg-[#0B0B0B] text-[#E8D8C7]">
            <div className="flex items-center justify-between border-b border-[#C17A47]/20 px-6 py-4">
              <div>
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                  Sua Comanda • Mesa {tableNumber}
                </p>
                <h3 className="font-playfair text-2xl font-bold">
                  Finalizar Pedido
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C17A47]/25 text-[#E8D8C7] hover:border-[#C17A47]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Itens do Carrinho */}
              <div className="space-y-3">
                {cart.map((entry) => {
                  const addonsSum = entry.addons.reduce(
                    (acc, a) => acc + a.priceCents,
                    0
                  );
                  const lineTotal =
                    (entry.menuItem.priceCents + addonsSum) * entry.quantity;
                  return (
                    <div
                      key={entry.cartKey}
                      className="rounded-2xl border border-[#C17A47]/20 bg-[#E8D8C7]/5 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-playfair text-base font-bold text-[#E8D8C7]">
                            {entry.menuItem.name}
                          </p>
                          {entry.doneness && (
                            <p className="text-xs text-[#C17A47]">
                              Ponto: {entry.doneness}
                            </p>
                          )}
                          {entry.addons.length > 0 && (
                            <p className="mt-0.5 text-xs text-[#E8D8C7]/65">
                              + {entry.addons.map((a) => a.name).join(", ")}
                            </p>
                          )}
                          {entry.notes && (
                            <p className="mt-0.5 text-xs italic text-[#E8D8C7]/55">
                              “{entry.notes}”
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#E8D8C7]">
                          {formatCurrency(lineTotal)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 rounded-full border border-[#C17A47]/30 px-2 py-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.cartKey, -1)}
                            className="p-1 text-[#E8D8C7]/80 hover:text-[#C17A47]"
                          >
                            {entry.quantity === 1 ? (
                              <Trash2 className="h-3.5 w-3.5" />
                            ) : (
                              <Minus className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <span className="min-w-[20px] text-center text-xs font-bold">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.cartKey, 1)}
                            className="p-1 text-[#E8D8C7]/80 hover:text-[#C17A47]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sugestões de Harmonização / Upsell Inteligente */}
              {cartSuggestions.length > 0 && (
                <div className="rounded-2xl border border-[#C17A47]/25 bg-[#E8D8C7]/5 p-4">
                  <p className="flex items-center gap-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Combine seu pedido com
                  </p>
                  <div className="mt-3 space-y-2">
                    {cartSuggestions.map((sug) => (
                      <div
                        key={sug.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E8D8C7]/10 bg-[#0B0B0B]/60 p-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          {sug.imageUrl && (
                            <img
                              src={sug.imageUrl}
                              alt={sug.name}
                              className="h-10 w-10 rounded-lg object-cover"
                            />
                          )}
                          <div>
                            <p className="text-xs font-semibold text-[#E8D8C7]">
                              {sug.name}
                            </p>
                            <p className="text-[11px] text-[#C17A47]">
                              {formatCurrency(sug.priceCents)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => quickAddItem(sug)}
                          className="rounded-full bg-[#7A1F16] px-3 py-1 text-[11px] font-semibold text-[#E8D8C7] hover:bg-[#91261b]"
                        >
                          + Incluir
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cupom de desconto */}
              <div>
                <label className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                  Cupom de Desconto
                </label>
                <div className="mt-2 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#C17A47]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Ex.: BRASA10"
                      className="w-full rounded-xl border border-[#C17A47]/30 bg-[#E8D8C7]/5 py-2.5 pl-9 pr-3 text-xs uppercase tracking-wider text-[#E8D8C7] outline-none focus:border-[#C17A47]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => applyCoupon()}
                    className="rounded-xl border border-[#C17A47] px-4 text-xs font-semibold text-[#C17A47] transition hover:bg-[#C17A47] hover:text-[#0B0B0B]"
                  >
                    Aplicar
                  </button>
                </div>
                {restaurant.coupons.length > 0 && !appliedCoupon && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {restaurant.coupons.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => applyCoupon(c.code)}
                        className="rounded-full border border-[#C17A47]/25 px-2.5 py-0.5 text-[10px] text-[#E8D8C7]/70 hover:border-[#C17A47] hover:text-[#C17A47]"
                      >
                        Usar {c.code}
                      </button>
                    ))}
                  </div>
                )}
                {couponError && (
                  <p className="mt-1.5 text-xs text-[#C17A47]">{couponError}</p>
                )}
                {appliedCoupon && (
                  <p className="mt-1.5 text-xs text-[#C17A47]">
                    Cupom <strong>{appliedCoupon.code}</strong> aplicado (-
                    {formatCurrency(appliedCoupon.discountCents)})
                  </p>
                )}
              </div>

              {/* Identificação do Cliente */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                    Seu Nome (opcional)
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex.: Ana Paula"
                    className="mt-1.5 w-full rounded-xl border border-[#C17A47]/25 bg-[#E8D8C7]/5 px-3 py-2.5 text-xs text-[#E8D8C7] outline-none focus:border-[#C17A47]"
                  />
                </div>
                <div>
                  <label className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                    Número da Mesa
                  </label>
                  <input
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#C17A47]/25 bg-[#E8D8C7]/5 px-3 py-2.5 text-xs text-[#E8D8C7] outline-none focus:border-[#C17A47]"
                  />
                </div>
              </div>

              {/* Forma de Pagamento (PIX nativo ou Caixa) */}
              <div>
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                  Forma de Pagamento
                </p>
                <div className="mt-2.5 grid gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("PIX")}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                      paymentMethod === "PIX"
                        ? "border-[#C17A47] bg-[#7A1F16]/25"
                        : "border-[#E8D8C7]/15 bg-[#E8D8C7]/5"
                    }`}
                  >
                    <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[#C17A47]" />
                    <div>
                      <p className="text-sm font-semibold text-[#E8D8C7]">
                        PIX na Mesa (QR Code + Copia e Cola)
                      </p>
                      <p className="text-xs text-[#E8D8C7]/65">
                        Pague direto pelo celular com confirmação e comprovante
                        instantâneo.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CASHIER_CARD")}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                      paymentMethod === "CASHIER_CARD"
                        ? "border-[#C17A47] bg-[#7A1F16]/25"
                        : "border-[#E8D8C7]/15 bg-[#E8D8C7]/5"
                    }`}
                  >
                    <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-[#C17A47]" />
                    <div>
                      <p className="text-sm font-semibold text-[#E8D8C7]">
                        Cartão — Pagar no Caixa
                      </p>
                      <p className="text-xs text-[#E8D8C7]/65">
                        Seu pedido já entra na cozinha; realize o pagamento no
                        caixa com o número da comanda.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("CASHIER_CASH")}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                      paymentMethod === "CASHIER_CASH"
                        ? "border-[#C17A47] bg-[#7A1F16]/25"
                        : "border-[#E8D8C7]/15 bg-[#E8D8C7]/5"
                    }`}
                  >
                    <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-[#C17A47]" />
                    <div>
                      <p className="text-sm font-semibold text-[#E8D8C7]">
                        Dinheiro — Pagar no Caixa
                      </p>
                      <p className="text-xs text-[#E8D8C7]/65">
                        Dirija-se ao caixa com o código do seu pedido para
                        acertar em dinheiro.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Resumo Financeiro */}
              <div className="space-y-2 rounded-2xl border border-[#C17A47]/25 bg-[#E8D8C7]/5 p-4 text-sm">
                <div className="flex justify-between text-[#E8D8C7]/75">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotalCents)}</span>
                </div>
                {discountCents > 0 && (
                  <div className="flex justify-between text-[#C17A47]">
                    <span>Desconto ({appliedCoupon?.code})</span>
                    <span>-{formatCurrency(discountCents)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#E8D8C7]/75">
                  <span>Taxa de serviço</span>
                  <span>
                    {serviceFeeCents === 0
                      ? "Isenta (R$ 0,00)"
                      : formatCurrency(serviceFeeCents)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#C17A47]/20 pt-2 text-base font-bold text-[#E8D8C7]">
                  <span>Total</span>
                  <span className="text-[#C17A47]">
                    {formatCurrency(totalCents)}
                  </span>
                </div>
              </div>

              {orderError && (
                <div className="rounded-xl border border-[#7A1F16] bg-[#7A1F16]/30 p-3 text-xs text-[#E8D8C7]">
                  {orderError}
                </div>
              )}
            </div>

            <div className="border-t border-[#C17A47]/25 p-5">
              <button
                type="button"
                disabled={submitting || cart.length === 0}
                onClick={submitOrder}
                className="w-full rounded-full bg-[#7A1F16] py-3.5 text-sm font-semibold text-[#E8D8C7] transition hover:bg-[#94261c] disabled:opacity-50"
              >
                {submitting
                  ? "Enviando pedido para a cozinha..."
                  : paymentMethod === "PIX"
                    ? `Gerar QR Code PIX • ${formatCurrency(totalCents)}`
                    : `Enviar Pedido e Pagar no Caixa • ${formatCurrency(totalCents)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Pagamento PIX / Direcionamento ao Caixa + Acompanhamento ao Vivo */}
      {trackerOpen && activeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#C17A47]/40 bg-[#0B0B0B] p-6 text-[#E8D8C7] shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C17A47]">
                  Comanda #{activeOrder.orderNumber} • Mesa{" "}
                  {activeOrder.tableNumber}
                </p>
                <h3 className="mt-1 font-playfair text-2xl font-bold">
                  {activeOrder.status === "READY"
                    ? "Seu pedido está pronto!"
                    : "Pedido enviado à cozinha"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrackerOpen(false)}
                className="text-[#E8D8C7]/60 hover:text-[#E8D8C7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Progresso estrito conforme Ata: Novo -> Em preparo -> Pronto */}
            <div className="mt-6 grid grid-cols-3 gap-2">
              {(["NEW", "PREPARING", "READY"] as const).map((step, idx) => {
                const currentIdx = ["NEW", "PREPARING", "READY"].indexOf(
                  activeOrder.status
                );
                const done = idx <= currentIdx;
                return (
                  <div
                    key={step}
                    className={`rounded-2xl border p-3 text-center transition ${
                      done
                        ? "border-[#C17A47] bg-[#7A1F16]/30"
                        : "border-[#E8D8C7]/10 bg-[#E8D8C7]/5 opacity-45"
                    }`}
                  >
                    <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C17A47]">
                      0{idx + 1}
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#E8D8C7]">
                      {ORDER_STATUS_META[step].label}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Área de Pagamento PIX ou Direcionamento ao Caixa */}
            {activeOrder.paymentMethod === "PIX" ? (
              <div className="mt-6 rounded-2xl border border-[#C17A47]/35 bg-[#E8D8C7] p-5 text-[#0B0B0B]">
                {activeOrder.paymentStatus === "PAID" ? (
                  <div className="text-center">
                    <CheckCircle2 className="mx-auto h-10 w-10 text-[#7A1F16]" />
                    <p className="mt-2 font-playfair text-xl font-bold text-[#0B0B0B]">
                      Pagamento PIX Confirmado
                    </p>
                    <p className="mt-1 text-xs text-[#0B0B0B]/70">
                      Comprovante digital registrado no caixa do{" "}
                      {restaurant.name}.
                    </p>
                    <div className="mt-4 rounded-xl border border-[#0B0B0B]/15 bg-white/70 p-3 text-left text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#0B0B0B]/65">Comprovante:</span>
                        <span className="font-mono font-bold">
                          {activeOrder.pixReceiptCode}
                        </span>
                      </div>
                      <div className="mt-1 flex justify-between">
                        <span className="text-[#0B0B0B]/65">Valor pago:</span>
                        <span className="font-bold text-[#7A1F16]">
                          {formatCurrency(activeOrder.totalCents)}
                        </span>
                      </div>
                      <div className="mt-1 flex justify-between">
                        <span className="text-[#0B0B0B]/65">Horário:</span>
                        <span>{formatTime(activeOrder.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A1F16]">
                      PIX Instantâneo • {formatCurrency(activeOrder.totalCents)}
                    </p>
                    {pixQrDataUrl && (
                      <img
                        src={pixQrDataUrl}
                        alt="QR Code PIX"
                        className="mx-auto mt-3 h-48 w-48 rounded-2xl border border-[#0B0B0B]/15 bg-white p-2"
                      />
                    )}
                    <p className="mt-3 text-xs text-[#0B0B0B]/75">
                      Escaneie pelo aplicativo do seu banco ou copie o código
                      abaixo:
                    </p>
                    <button
                      type="button"
                      onClick={copyPixCode}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#0B0B0B]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#0B0B0B] transition hover:bg-[#0B0B0B] hover:text-[#E8D8C7]"
                    >
                      {copiedPix ? (
                        <>
                          <Check className="h-4 w-4 text-[#C17A47]" />
                          Código PIX Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copiar código PIX Copia e Cola
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={confirmingPix}
                      onClick={confirmPixPayment}
                      className="mt-3 w-full rounded-xl bg-[#7A1F16] py-3 text-xs font-semibold text-[#E8D8C7] transition hover:bg-[#91261b] disabled:opacity-60"
                    >
                      {confirmingPix
                        ? "Confirmando..."
                        : "Já realizei o PIX • Emitir Comprovante"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-[#C17A47]/35 bg-[#E8D8C7] p-5 text-[#0B0B0B]">
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A1F16]">
                  {PAYMENT_METHOD_META[activeOrder.paymentMethod]?.label}
                </p>
                <p className="mt-2 font-playfair text-lg font-bold">
                  Finalize o pagamento diretamente no caixa
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#0B0B0B]/75">
                  {PAYMENT_METHOD_META[activeOrder.paymentMethod]?.instructions}{" "}
                  Informe a <strong>Comanda #{activeOrder.orderNumber}</strong>{" "}
                  (Mesa {activeOrder.tableNumber}) — Total:{" "}
                  <strong>{formatCurrency(activeOrder.totalCents)}</strong>.
                </p>
              </div>
            )}

            {/* Resumo dos Itens */}
            <div className="mt-5 border-t border-[#C17A47]/20 pt-4">
              <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                Itens da Comanda
              </p>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#E8D8C7]/85">
                {activeOrder.items.map((i) => (
                  <li key={i.id} className="flex justify-between">
                    <span>
                      {i.quantity}x {i.nameSnapshot}
                      {i.doneness ? ` (${i.doneness})` : ""}
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(i.totalPriceCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setTrackerOpen(false)}
                className="flex-1 rounded-full border border-[#C17A47]/40 py-2.5 text-xs font-semibold text-[#E8D8C7] hover:border-[#C17A47]"
              >
                Voltar ao Cardápio
              </button>
              <Link
                href={`/${restaurant.slug}/cozinha`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C17A47]/20 px-4 py-2.5 text-xs font-semibold text-[#C17A47] hover:bg-[#C17A47]/30"
              >
                <ChefHat className="h-3.5 w-3.5" />
                Ver na Cozinha
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
