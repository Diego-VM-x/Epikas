import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Reveal from "../components/Reveal";
import PrecioDual from "../components/PrecioDual";
import { PREFERENCIA_ANIMACIONES } from "../lib/animaciones";
import {
  CurrencyProvider,
  TASA_VES_FALLBACK,
  formatearPrecioDual,
  useCurrency,
} from "../contexts/CurrencyContext";

const convertirConTasa = (tasa: number) => (precioUSD: number) => ({
  usd: precioUSD,
  ves: Math.round(precioUSD * tasa * 100) / 100,
});

function respuestaRate(promedio: number) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      promedio,
      compra: promedio - 1,
      venta: promedio + 1,
      fecha: "2026-01-01",
    }),
  };
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <CurrencyProvider>{children}</CurrencyProvider>
);

function stubMatchMedia(matches: boolean) {
  const addEventListener = vi.fn();
  const removeEventListener = vi.fn();
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches, addEventListener, removeEventListener })),
  );
  return { addEventListener, removeEventListener };
}

class IntersectionObserverStub {
  static instancias: IntersectionObserverStub[] = [];
  callback: IntersectionObserverCallback;
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    IntersectionObserverStub.instancias.push(this);
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  IntersectionObserverStub.instancias = [];
});

describe("formateo dual de precios", () => {
  it("usa el formato es-VE en ambos importes y respeta el orden USD/Bs", () => {
    const convertir = convertirConTasa(36.5);

    expect(formatearPrecioDual(549, "USD", convertir)).toEqual({
      grande: "$549,00 USD",
      pequeño: "Bs. 20.038,50",
    });
    expect(formatearPrecioDual(549, "VES", convertir)).toEqual({
      grande: "Bs. 20.038,50",
      pequeño: "$549,00 USD",
    });
  });

  it("redondea la conversión a dos decimales y admite importes fraccionarios", () => {
    expect(formatearPrecioDual(1.5, "VES", convertirConTasa(36.5))).toEqual({
      grande: "Bs. 54,75",
      pequeño: "$1,50 USD",
    });
  });

  it("nunca muestra NaN ni Infinity cuando el precio o la conversión son inválidos", () => {
    const convertir = () => ({ usd: Number.NaN, ves: Number.POSITIVE_INFINITY });
    const resultado = formatearPrecioDual(Number.NaN, "USD", convertir);

    expect(resultado).toEqual({ grande: "$0,00 USD", pequeño: "Bs. 0,00" });
    expect(JSON.stringify(resultado)).not.toMatch(/NaN|Infinity/);
  });
});

describe("CurrencyProvider", () => {
  it("convierte con la tasa obtenida y no refetcha al actualizar el estado", async () => {
    const fetchMock = vi.fn(async () => respuestaRate(40));
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useCurrency(), { wrapper });

    await waitFor(() => expect(result.current.tasa).toBe(40));
    expect(result.current.cargando).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.convertir(10)).toEqual({ usd: 10, ves: 400 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it("usa la tasa de referencia mientras carga y ante respuestas inválidas", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ promedio: "40" }) })),
    );

    const { result } = renderHook(() => useCurrency(), { wrapper });
    expect(result.current.convertir(2)).toEqual({ usd: 2, ves: 73 });

    await waitFor(() => expect(result.current.error).toBe("No se pudo obtener la tasa"));
    expect(result.current.tasa).toBe(TASA_VES_FALLBACK);
    expect(result.current.convertir(2).ves).toBe(73);
  });

  it("alterna la moneda y la persiste en localStorage", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    const { result } = renderHook(() => useCurrency(), { wrapper });

    expect(result.current.moneda).toBe("USD");
    act(() => result.current.toggle());
    expect(result.current.moneda).toBe("VES");
    expect(localStorage.getItem("epikas_moneda")).toBe("VES");

    act(() => result.current.toggle());
    expect(result.current.moneda).toBe("USD");
    expect(localStorage.getItem("epikas_moneda")).toBe("USD");
  });

  it("PrecioDual muestra ambos importes con la tasa de referencia", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    render(<PrecioDual precioUSD={10} />, { wrapper });

    expect(screen.getByText("$10,00 USD")).toBeTruthy();
    expect(screen.getByText("Bs. 365,00")).toBeTruthy();
  });
});

describe("Reveal y animaciones", () => {
  it("muestra el contenido de inmediato cuando el usuario desactiva las animaciones", () => {
    localStorage.setItem(PREFERENCIA_ANIMACIONES, "off");
    stubMatchMedia(true);
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);

    const { container } = render(<Reveal>Hola</Reveal>);
    expect((container.firstChild as HTMLElement).classList.contains("visible")).toBe(true);
    expect(IntersectionObserverStub.instancias).toHaveLength(0);
  });

  it("por defecto anima aunque el SO pida reducir movimiento", () => {
    stubMatchMedia(true);
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);

    const { container } = render(<Reveal>Hola</Reveal>);
    expect((container.firstChild as HTMLElement).classList.contains("visible")).toBe(false);
    expect(IntersectionObserverStub.instancias).toHaveLength(1);
  });

  it("revela al entrar en pantalla, deja de observar y limpia al desmontar", () => {
    stubMatchMedia(false);
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);

    const { container, unmount } = render(<Reveal delay={120}>Hola</Reveal>);
    expect((container.firstChild as HTMLElement).classList.contains("visible")).toBe(false);

    const io = IntersectionObserverStub.instancias[0];
    expect(io).toBeDefined();
    act(() => io.callback([{ isIntersecting: true } as IntersectionObserverEntry], io as never));

    expect((container.firstChild as HTMLElement).classList.contains("visible")).toBe(true);
    expect(io.unobserve).toHaveBeenCalledWith(container.firstChild);
    expect(io.disconnect).toHaveBeenCalledTimes(1);

    unmount();
    expect(io.disconnect).toHaveBeenCalledTimes(2);
  });

  it("el CSS respeta movimiento reducido y usa esquinas suaves", () => {
    const css = readFileSync("src/index.css", "utf8");

    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("var(--epikas-radius, 12px)");
    expect(css).not.toContain("999px 999px");
    expect(css).not.toContain("scale(1.25)");
    expect(css).not.toContain("border-top-left-radius: 9999px");
  });

  it("el dorado en cursiva sobre marfil es lo suficientemente oscuro", () => {
    const css = readFileSync("src/index.css", "utf8");

    expect(css).toMatch(/\.italic-gold\s*\{[^}]*color:\s*#8a6d1f\b/i);
    expect(css).not.toMatch(/\.italic-gold\s*\{[^}]*color:\s*#d4af37\b/i);
  });
});
