/**
 * Camada de abstração para integrações futuras com PDVs externos (ex.: Saipos Garçom),
 * maquininhas de cartão (Stone / PagBank / Mercado Pago Point) e ponte de impressão ESC/POS.
 *
 * Por padrão opera em modo 100% independente ("NONE") sem depender de APIs de terceiros.
 */

export interface ExternalOrderEvent {
  restaurantSlug: string;
  posIntegration: string;
  orderNumber: number;
  tableNumber: string;
  totalCents: number;
  paymentMethod: string;
  items: Array<{
    name: string;
    quantity: number;
    unitPriceCents: number;
    doneness?: string | null;
    notes?: string | null;
  }>;
}

export async function dispatchOrderToExternalPos(
  event: ExternalOrderEvent
): Promise<{ dispatched: boolean; provider: string; note: string }> {
  if (!event.posIntegration || event.posIntegration === "NONE") {
    return {
      dispatched: false,
      provider: "CAPTURAR_NATIVE",
      note: "Operação 100% nativa na Capturar Solutions.",
    };
  }

  // Ponto de extensão preparado para Saipos Garçom ou outro PDV no futuro
  if (event.posIntegration === "SAIPOS") {
    console.info(
      `[PosAdapter] Hook Saipos preparado para pedido #${event.orderNumber} (${event.restaurantSlug})`
    );
    return {
      dispatched: false,
      provider: "SAIPOS_READY",
      note: "Adaptador Saipos pronto para receber credenciais de API.",
    };
  }

  return {
    dispatched: false,
    provider: event.posIntegration,
    note: "Provedor registrado.",
  };
}
