import { Flame } from "lucide-react";

interface BertolaWordmarkProps {
  name: string;
  tagline?: string;
  compact?: boolean;
}

/**
 * Assinatura visual tipográfica limpa até o envio do arquivo vetorial oficial (SVG)
 * pelo restaurante, respeitando rigorosamente a paleta do Brand Book.
 */
export function BertolaWordmark({
  name,
  tagline,
  compact = false,
}: BertolaWordmarkProps) {
  const isBertola = name.toLowerCase().includes("bertola");

  if (compact) {
    return (
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C17A47]/40 bg-[#7A1F16]/20 text-[#C17A47]">
          <Flame className="h-4 w-4" />
        </div>
        <div className="leading-none">
          <span className="block font-playfair text-base font-bold tracking-wide text-[#E8D8C7]">
            {name}
          </span>
          {isBertola && (
            <span className="block font-montserrat text-[9px] font-semibold uppercase tracking-[0.26em] text-[#C17A47]">
              ESTD 2022 • PARRILLA
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-start">
      <div className="flex items-center gap-2">
        <span className="h-[1px] w-6 bg-[#C17A47]" />
        <Flame className="h-4 w-4 text-[#C17A47]" />
        <span className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.26em] text-[#C17A47]">
          {isBertola ? "ESTD 2022 • PARRILLA" : "CARDÁPIO DIGITAL"}
        </span>
      </div>
      <h1 className="mt-1.5 font-playfair text-4xl font-bold tracking-tight text-[#E8D8C7] sm:text-5xl">
        {name}
      </h1>
      {tagline && (
        <p className="mt-1 font-montserrat text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8D8C7]/75">
          {tagline}
        </p>
      )}
    </div>
  );
}
