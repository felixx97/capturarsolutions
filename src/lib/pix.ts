import QRCode from "qrcode";

function sanitizePixText(input: string, maxLen: number): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 .\-]/g, "")
    .trim()
    .slice(0, maxLen)
    .toUpperCase();
}

function formatTlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export interface PixChargeInput {
  pixKey: string;
  receiverName: string;
  city: string;
  amountCents: number;
  txId: string;
  description?: string;
}

/**
 * Gera payload PIX EMVCo / BR Code válido padrão Banco Central do Brasil.
 */
export function buildPixPayload(input: PixChargeInput): string {
  const gui = formatTlv("00", "br.gov.bcb.pix");
  const key = formatTlv("01", input.pixKey.trim());
  const desc = input.description
    ? formatTlv("02", sanitizePixText(input.description, 40))
    : "";

  const merchantAccountInfo = formatTlv("26", `${gui}${key}${desc}`);
  const amount = (input.amountCents / 100).toFixed(2);
  const cleanTxId =
    input.txId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 25) || "CAPTURAR01";

  const payloadWithoutCrc = [
    formatTlv("00", "01"), // Payload Format Indicator
    formatTlv("01", "11"), // Static/Dynamic reusable
    merchantAccountInfo,
    formatTlv("52", "0000"), // Merchant Category Code
    formatTlv("53", "986"), // BRL Currency
    formatTlv("54", amount),
    formatTlv("58", "BR"),
    formatTlv("59", sanitizePixText(input.receiverName, 25) || "RESTAURANTE"),
    formatTlv("60", sanitizePixText(input.city, 15) || "BRASIL"),
    formatTlv("62", formatTlv("05", cleanTxId)),
    "6304",
  ].join("");

  const crc = crc16Ccitt(payloadWithoutCrc);
  return `${payloadWithoutCrc}${crc}`;
}

export async function generatePixQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    color: {
      dark: "#0B0B0B",
      light: "#FFFFFF",
    },
  });
}
