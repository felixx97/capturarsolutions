"use client";

import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HorizontalScrollProps {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Quantidade aproximada de pixels por clique nas setas (se omitido, usa ~75% da largura visível) */
  scrollStep?: number;
  /** Tamanho visual das setas: "md" para carrosséis de cards, "sm" para barras de abas/categorias */
  arrowSize?: "sm" | "md";
  /** Cor de fundo do degradê lateral para suavizar o corte dos itens */
  fadeColor?: string;
  /** Rótulo acessível da região rolável */
  ariaLabel?: string;
}

export function HorizontalScroll({
  children,
  className = "",
  contentClassName = "",
  scrollStep,
  arrowSize = "md",
  fadeColor = "#0B0B0B",
  ariaLabel,
}: HorizontalScrollProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const updateScrollability = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    updateScrollability();
    const rafId = requestAnimationFrame(updateScrollability);

    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(() => {
        if (!cancelled) updateScrollability();
      });
    }

    const resizeObserver = new ResizeObserver(() => {
      updateScrollability();
    });
    resizeObserver.observe(el);
    Array.from(el.children).forEach((child) => resizeObserver.observe(child));

    el.addEventListener("scroll", updateScrollability, { passive: true });
    window.addEventListener("resize", updateScrollability);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      el.removeEventListener("scroll", updateScrollability);
      window.removeEventListener("resize", updateScrollability);
    };
  }, [updateScrollability, children]);

  useEffect(() => {
    const handleMouseMove = (e: globalThis.MouseEvent) => {
      const state = dragStateRef.current;
      const el = containerRef.current;
      if (!state.active || !el) return;

      const dx = e.clientX - state.startX;
      if (!state.moved && Math.abs(dx) > 6) {
        state.moved = true;
        setIsDragging(true);
      }

      if (state.moved) {
        e.preventDefault();
        el.scrollLeft = state.startScrollLeft - dx;
      }
    };

    const stopDragging = () => {
      const state = dragStateRef.current;
      if (!state.active) return;

      if (state.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }

      state.active = false;
      state.moved = false;
      setIsDragging(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", stopDragging);
    window.addEventListener("blur", stopDragging);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", stopDragging);
      window.removeEventListener("blur", stopDragging);
    };
  }, []);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = containerRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 2) return;

    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const scrollByDirection = (direction: "left" | "right") => {
    const el = containerRef.current;
    if (!el) return;
    const distance =
      scrollStep ?? Math.max(220, Math.round(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  const hasOverflow = canScrollLeft || canScrollRight;
  const isCompact = arrowSize === "sm";

  return (
    <div className={`relative ${className}`}>
      {/* Degradê + seta esquerda */}
      {canScrollLeft && (
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center ${
            isCompact ? "w-12 pl-0.5" : "w-16 pl-1 sm:pl-2"
          }`}
          style={{
            background: `linear-gradient(to right, ${fadeColor} 35%, transparent 100%)`,
          }}
        >
          <button
            type="button"
            onClick={() => scrollByDirection("left")}
            aria-label="Rolar para a esquerda"
            className={`pointer-events-auto flex items-center justify-center rounded-full border border-[#C17A47]/60 bg-[#0B0B0B]/95 text-[#E8D8C7] shadow-lg shadow-black/60 backdrop-blur-sm transition hover:scale-105 hover:border-[#C17A47] hover:bg-[#7A1F16] active:scale-95 ${
              isCompact ? "h-7 w-7" : "h-10 w-10"
            }`}
          >
            <ChevronLeft className={isCompact ? "h-4 w-4" : "h-5 w-5"} />
          </button>
        </div>
      )}

      {/* Área rolável com suporte a arraste pelo mouse */}
      <div
        ref={containerRef}
        role={ariaLabel ? "region" : undefined}
        aria-label={ariaLabel}
        onMouseDown={handleMouseDown}
        onClickCapture={handleClickCapture}
        onDragStart={(e) => e.preventDefault()}
        className={`no-scrollbar overflow-x-auto ${
          hasOverflow
            ? isDragging
              ? "cursor-grabbing select-none"
              : "cursor-grab"
            : ""
        } ${contentClassName}`}
      >
        {children}
      </div>

      {/* Degradê + seta direita */}
      {canScrollRight && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center justify-end ${
            isCompact ? "w-12 pr-0.5" : "w-16 pr-1 sm:pr-2"
          }`}
          style={{
            background: `linear-gradient(to left, ${fadeColor} 35%, transparent 100%)`,
          }}
        >
          <button
            type="button"
            onClick={() => scrollByDirection("right")}
            aria-label="Rolar para a direita"
            className={`pointer-events-auto flex items-center justify-center rounded-full border border-[#C17A47]/60 bg-[#0B0B0B]/95 text-[#E8D8C7] shadow-lg shadow-black/60 backdrop-blur-sm transition hover:scale-105 hover:border-[#C17A47] hover:bg-[#7A1F16] active:scale-95 ${
              isCompact ? "h-7 w-7" : "h-10 w-10"
            }`}
          >
            <ChevronRight className={isCompact ? "h-4 w-4" : "h-5 w-5"} />
          </button>
        </div>
      )}
    </div>
  );
}
