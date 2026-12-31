"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  ExternalLink,
  Flame,
  LayoutDashboard,
  LogOut,
  PauseCircle,
  PlayCircle,
  Printer,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  formatCurrency,
  formatDateTime,
  formatTime,
  ORDER_STATUS_META,
  PAYMENT_METHOD_META,
} from "@/lib/format";

interface OrderItem {
  id: string;
  nameSnapshot: string;
  quantity: number;
  doneness: string | null;
  notes: string | null;
  addonsJson: string;
  totalPriceCents: number;
}

interface Order {
  id: string;
  orderNumber: number;
  tableNumber: string;
  customerName: string | null;
  customerNotes: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  pixReceiptCode: string | null;
  subtotalCents: number;
  discountCents: number;
  serviceFeeCents: number;
  totalCents: number;
  printedAt: string | null;
  createdAt: string;
  items: OrderItem[];
}

interface AvailabilityCategory {
  id: string;
  name: string;
  items: Array<{
    id: string;
    name: string;
    priceCents: number;
    available: boolean;
  }>;
}

interface AvailabilityAddon {
  id: string;
  name: string;
  available: boolean;
  group: { name: string };
}

export function KitchenClient({
  restaurant,
  user,
}: {
  restaurant: { slug: string; name: string; address: string };
  user: { name: string; role: string };
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [stockOpen, setStockOpen] = useState(false);
  const [categories, setCategories] = useState<AvailabilityCategory[]>([]);
  const [addons, setAddons] = useState<AvailabilityAddon[]>([]);
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch(`/api/restaurants/${restaurant.slug}/orders`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
        setLastUpdated(new Date());
      }
    } finally {
      setLoading(false);
    }
  }, [restaurant.slug]);

  const loadAvailability = useCallback(async () => {
    const res = await fetch(`/api/restaurants/${restaurant.slug}/availability`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories || []);
      setAddons(data.addons || []);
    }
  }, [restaurant.slug]);

  useEffect(() => {
    loadOrders();
    loadAvailability();
    const timer = setInterval(loadOrders, 4000);
    return () => clearInterval(timer);
  }, [loadOrders, loadAvailability]);

  async function updateOrderStatus(orderId: string, status: string) {
    const res = await fetch(
      `/api/restaurants/${restaurant.slug}/orders/${orderId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    }
  }

  async function markPaid(orderId: string) {
    const res = await fetch(
      `/api/restaurants/${restaurant.slug}/orders/${orderId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: "PAID" }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    }
  }

  async function triggerPrint(order: Order) {
    setPrintOrder(order);
    await fetch(`/api/restaurants/${restaurant.slug}/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markPrinted: true }),
    });
    setTimeout(() => {
      window.print();
      loadOrders();
    }, 150);
  }

  async function toggleAvailability(
    type: "item" | "addon",
    id: string,
    available: boolean
  ) {
    const res = await fetch(`/api/restaurants/${restaurant.slug}/availability`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id, available }),
    });
    if (res.ok) {
      loadAvailability();
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const columns: Array<{ key: "NEW" | "PREPARING" | "READY"; title: string; accent: string }> = [
    { key: "NEW", title: "Novo", accent: "border-[#7A1F16] bg-[#7A1F16]/20 text-[#E8D8C7]" },
    { key: "PREPARING", title: "Em preparo", accent: "border-[#C17A47] bg-[#C17A47]/20 text-[#E8D8C7]" },
    { key: "READY", title: "Pronto", accent: "border-[#E8D8C7]/35 bg-[#E8D8C7]/10 text-[#E8D8C7]" },
  ];

  const unavailableCount =
    categories.flatMap((c) => c.items).filter((i) => !i.available).length +
    addons.filter((a) => !a.available).length;

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#E8D8C7]">
      {/* Header Cozinha & Caixa */}
      <header className="sticky top-0 z-30 border-b border-[#C17A47]/25 bg-[#0B0B0B]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7A1F16] text-[#E8D8C7]">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                KDS Cozinha & Caixa • Ao Vivo
              </p>
              <h1 className="font-playfair text-xl font-bold text-[#E8D8C7]">
                {restaurant.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                loadAvailability();
                setStockOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C17A47]/50 bg-[#7A1F16]/25 px-3.5 py-2 text-xs font-semibold text-[#E8D8C7] transition hover:bg-[#7A1F16]/45"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#C17A47]" />
              Pausar Itens
              {unavailableCount > 0 && (
                <span className="rounded-full bg-[#C17A47] px-1.5 py-0.5 text-[10px] font-bold text-[#0B0B0B]">
                  {unavailableCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D8C7]/15 px-3 py-2 text-xs text-[#E8D8C7]/80 transition hover:border-[#C17A47]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#C17A47]" />
              {lastUpdated ? formatTime(lastUpdated) : "Atualizar"}
            </button>

            <Link
              href={`/${restaurant.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D8C7]/15 px-3 py-2 text-xs text-[#E8D8C7]/80 hover:border-[#C17A47]"
            >
              Cardápio
              <ExternalLink className="h-3 w-3" />
            </Link>

            {user.role !== "KITCHEN" && (
              <Link
                href={`/${restaurant.slug}/admin`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D8C7]/15 px-3 py-2 text-xs text-[#E8D8C7]/80 hover:border-[#C17A47]"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#C17A47]" />
                Admin
              </Link>
            )}

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-full border border-[#E8D8C7]/15 px-3 py-2 text-xs text-[#E8D8C7]/70 hover:border-[#7A1F16] hover:text-[#E8D8C7]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Board Kanban de 3 Status Estritos (Novo | Em preparo | Pronto) */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="py-20 text-center text-sm text-[#E8D8C7]/60">
            Carregando fila de pedidos da cozinha...
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {columns.map((col) => {
              const colOrders = orders.filter((o) => o.status === col.key);
              return (
                <section
                  key={col.key}
                  className="flex flex-col rounded-3xl border border-[#C17A47]/20 bg-[#121212] p-4"
                >
                  <div
                    className={`mb-4 flex items-center justify-between rounded-2xl border px-4 py-3 ${col.accent}`}
                  >
                    <div className="flex items-center gap-2">
                      <Flame className="h-4 w-4 text-[#C17A47]" />
                      <h2 className="font-playfair text-lg font-bold">
                        {col.title}
                      </h2>
                    </div>
                    <span className="rounded-full bg-[#0B0B0B]/60 px-2.5 py-0.5 font-montserrat text-xs font-bold text-[#C17A47]">
                      {colOrders.length}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {colOrders.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#E8D8C7]/10 p-8 text-center text-xs text-[#E8D8C7]/45">
                        Nenhum pedido em “{col.title}”.
                      </div>
                    ) : (
                      colOrders.map((order) => (
                        <article
                          key={order.id}
                          className="rounded-2xl border border-[#C17A47]/25 bg-[#0B0B0B] p-4 shadow-lg"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-playfair text-xl font-bold text-[#E8D8C7]">
                                  Mesa {order.tableNumber}
                                </span>
                                <span className="rounded-full bg-[#7A1F16]/35 px-2 py-0.5 font-mono text-[11px] font-bold text-[#C17A47]">
                                  #{order.orderNumber}
                                </span>
                              </div>
                              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#E8D8C7]/60">
                                <Clock className="h-3 w-3 text-[#C17A47]" />
                                {formatTime(order.createdAt)}
                                {order.customerName
                                  ? ` • ${order.customerName}`
                                  : ""}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => triggerPrint(order)}
                              title="Imprimir comanda térmica 80mm"
                              className="inline-flex items-center gap-1 rounded-xl border border-[#C17A47]/35 px-2.5 py-1.5 text-[11px] font-medium text-[#E8D8C7] transition hover:bg-[#C17A47] hover:text-[#0B0B0B]"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              {order.printedAt ? "Reimprimir" : "Imprimir"}
                            </button>
                          </div>

                          {/* Itens do pedido */}
                          <ul className="mt-3.5 space-y-2 border-y border-[#E8D8C7]/10 py-3 text-sm">
                            {order.items.map((item) => {
                              let addonsList: Array<{ name: string }> = [];
                              try {
                                addonsList = JSON.parse(item.addonsJson || "[]");
                              } catch {
                                addonsList = [];
                              }
                              return (
                                <li key={item.id} className="leading-snug">
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-[#E8D8C7]">
                                      <span className="text-[#C17A47]">
                                        {item.quantity}x
                                      </span>{" "}
                                      {item.nameSnapshot}
                                    </span>
                                  </div>
                                  {item.doneness && (
                                    <p className="ml-5 text-xs font-semibold text-[#C17A47]">
                                      → Ponto: {item.doneness}
                                    </p>
                                  )}
                                  {addonsList.length > 0 && (
                                    <p className="ml-5 text-xs text-[#E8D8C7]/70">
                                      + {addonsList.map((a) => a.name).join(", ")}
                                    </p>
                                  )}
                                  {item.notes && (
                                    <p className="ml-5 text-xs italic text-[#E8D8C7]/60">
                                      Obs: {item.notes}
                                    </p>
                                  )}
                                </li>
                              );
                            })}
                          </ul>

                          {/* Pagamento & Caixa */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#E8D8C7]">
                              {formatCurrency(order.totalCents)} •{" "}
                              <span className="text-[#C17A47]">
                                {PAYMENT_METHOD_META[order.paymentMethod]
                                  ?.shortLabel || order.paymentMethod}
                              </span>
                            </span>

                            {order.paymentStatus === "PAID" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8D8C7]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#E8D8C7]">
                                <CheckCircle2 className="h-3 w-3 text-[#C17A47]" />
                                Pago
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => markPaid(order.id)}
                                className="rounded-full border border-[#C17A47] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#C17A47] transition hover:bg-[#C17A47] hover:text-[#0B0B0B]"
                              >
                                Confirmar no Caixa
                              </button>
                            )}
                          </div>

                          {/* Botões de Avanço de Status (Novo -> Em preparo -> Pronto) */}
                          <div className="mt-3.5 flex gap-2">
                            {ORDER_STATUS_META[order.status]?.next && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateOrderStatus(
                                    order.id,
                                    ORDER_STATUS_META[order.status].next!
                                  )
                                }
                                className="flex-1 rounded-xl bg-[#7A1F16] py-2.5 text-xs font-semibold text-[#E8D8C7] transition hover:bg-[#93261c]"
                              >
                                {ORDER_STATUS_META[order.status].nextLabel}
                              </button>
                            )}
                            {order.status === "PREPARING" && (
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(order.id, "NEW")}
                                className="rounded-xl border border-[#E8D8C7]/15 px-3 py-2 text-[11px] text-[#E8D8C7]/60 hover:border-[#C17A47]"
                              >
                                Voltar
                              </button>
                            )}
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Drawer: Controle Rápido de Disponibilidade da Cozinha (Pratos, Bebidas, Acompanhamentos) */}
      {stockOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#C17A47]/30 bg-[#0B0B0B] text-[#E8D8C7]">
            <div className="flex items-center justify-between border-b border-[#C17A47]/20 px-5 py-4">
              <div>
                <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C17A47]">
                  Controle da Cozinha
                </p>
                <h3 className="font-playfair text-xl font-bold">
                  Disponibilidade em Tempo Real
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStockOpen(false)}
                className="text-[#E8D8C7]/60 hover:text-[#E8D8C7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <p className="text-xs leading-relaxed text-[#E8D8C7]/65">
                Marque pratos, acompanhamentos ou bebidas como{" "}
                <strong>temporariamente indisponíveis</strong>. O cardápio das
                mesas bloqueia o item instantaneamente.
              </p>

              {categories.map((cat) => (
                <div key={cat.id}>
                  <p className="mb-2 font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                    {cat.name}
                  </p>
                  <div className="space-y-2">
                    {cat.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E8D8C7]/10 bg-[#141414] px-3.5 py-2.5"
                      >
                        <span
                          className={`text-xs font-medium ${
                            item.available
                              ? "text-[#E8D8C7]"
                              : "line-through text-[#E8D8C7]/40"
                          }`}
                        >
                          {item.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            toggleAvailability("item", item.id, !item.available)
                          }
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                            item.available
                              ? "bg-[#E8D8C7]/10 text-[#E8D8C7] hover:bg-[#7A1F16]"
                              : "bg-[#7A1F16] text-[#E8D8C7] hover:bg-[#C17A47] hover:text-[#0B0B0B]"
                          }`}
                        >
                          {item.available ? (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" />
                              Pausar
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5" />
                              Reativar
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {addons.length > 0 && (
                <div>
                  <p className="mb-2 font-montserrat text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C17A47]">
                    Adicionais & Molhos
                  </p>
                  <div className="space-y-2">
                    {addons.map((addon) => (
                      <div
                        key={addon.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E8D8C7]/10 bg-[#141414] px-3.5 py-2.5"
                      >
                        <span
                          className={`text-xs font-medium ${
                            addon.available
                              ? "text-[#E8D8C7]"
                              : "line-through text-[#E8D8C7]/40"
                          }`}
                        >
                          {addon.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            toggleAvailability("addon", addon.id, !addon.available)
                          }
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                            addon.available
                              ? "bg-[#E8D8C7]/10 text-[#E8D8C7] hover:bg-[#7A1F16]"
                              : "bg-[#7A1F16] text-[#E8D8C7]"
                          }`}
                        >
                          {addon.available ? "Pausar" : "Reativar"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Template Oculto para Impressora Térmica 80mm (visível apenas no @media print) */}
      {printOrder && (
        <div id="thermal-receipt" className="hidden print:block">
          <div style={{ textAlign: "center", borderBottom: "1px dashed #000", paddingBottom: "8px" }}>
            <strong style={{ fontSize: "15px" }}>{restaurant.name.toUpperCase()}</strong>
            <div>COMANDA DE COZINHA / CAIXA</div>
            <div>{formatDateTime(printOrder.createdAt)}</div>
          </div>
          <div style={{ margin: "8px 0", fontSize: "14px", fontWeight: "bold" }}>
            PEDIDO #{printOrder.orderNumber} — MESA {printOrder.tableNumber}
          </div>
          {printOrder.customerName && <div>Cliente: {printOrder.customerName}</div>}
          <div style={{ borderTop: "1px dashed #000", borderBottom: "1px dashed #000", padding: "8px 0", margin: "8px 0" }}>
            {printOrder.items.map((item) => (
              <div key={item.id} style={{ marginBottom: "6px" }}>
                <strong>
                  {item.quantity}x {item.nameSnapshot}
                </strong>
                {item.doneness && <div>  Ponto: {item.doneness}</div>}
                {item.notes && <div>  Obs: {item.notes}</div>}
              </div>
            ))}
          </div>
          <div>Pagamento: {PAYMENT_METHOD_META[printOrder.paymentMethod]?.shortLabel}</div>
          <div>Status Pgto: {printOrder.paymentStatus === "PAID" ? "PAGO" : "PENDENTE NO CAIXA"}</div>
          <div style={{ fontWeight: "bold", marginTop: "6px" }}>
            TOTAL: {formatCurrency(printOrder.totalCents)}
          </div>
          <div style={{ marginTop: "10px", textAlign: "center", fontSize: "10px" }}>
            Capturar Solutions • Comanda Digital
          </div>
        </div>
      )}
    </div>
  );
}
