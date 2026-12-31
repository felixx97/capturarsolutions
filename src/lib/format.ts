export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function formatTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDateTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; description: string; next?: string; nextLabel?: string }
> = {
  NEW: {
    label: "Novo",
    description: "Pedido recebido pela cozinha",
    next: "PREPARING",
    nextLabel: "Iniciar preparo",
  },
  PREPARING: {
    label: "Em preparo",
    description: "Na brasa e finalização",
    next: "READY",
    nextLabel: "Marcar como Pronto",
  },
  READY: {
    label: "Pronto",
    description: "Pronto para servir à mesa",
  },
};

export const PAYMENT_METHOD_META: Record<
  string,
  { label: string; shortLabel: string; instructions: string }
> = {
  PIX: {
    label: "PIX na Mesa (QR Code)",
    shortLabel: "PIX",
    instructions: "Escaneie o QR Code ou use o Copia e Cola para pagar agora.",
  },
  CASHIER_CARD: {
    label: "Cartão no Caixa",
    shortLabel: "Cartão (Caixa)",
    instructions:
      "Dirija-se ao caixa informando o número da sua comanda ou mesa para pagar no crédito/débito.",
  },
  CASHIER_CASH: {
    label: "Dinheiro no Caixa",
    shortLabel: "Dinheiro (Caixa)",
    instructions:
      "Dirija-se ao caixa informando o número da sua comanda ou mesa para pagamento em dinheiro.",
  },
};
