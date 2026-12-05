import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("../contexts/CurrencyContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CurrencyContext")>();
  return {
    ...actual,
    useCurrency: () => ({
      moneda: "USD",
      toggle: vi.fn(),
      cargando: false,
      convertir: (n: number) => n,
    }),
    formatearPrecioDual: () => ({ grande: "$549.00", pequeño: "Bs. 20.038,50" }),
  };
});
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));
vi.mock("../components/Reveal", async () => {
  const React = await import("react");
  return {
    default: ({ children, className }: { children?: unknown; className?: string }) =>
      React.createElement("div", { className }, children as never),
  };
});

import Catalogo from "../components/Catalogo";
import type { Producto } from "../types";

const base: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Acero inoxidable · piedras naturales",
  descripcion: "Rosario artesanal con detalles de acero inoxidable y piedras naturales.",
  imagen: "/img.webp",
  stock: 6,
};

function renderTarjeta(producto: Producto, onVer = vi.fn()) {
  const utils = render(
    <Catalogo
      productos={[producto]}
      categoria="todos"
      onCategoria={vi.fn()}
      busqueda=""
      onBusqueda={vi.fn()}
      onVer={onVer}
      esAdmin={false}
      onEditar={vi.fn()}
      onEliminar={vi.fn()}
      favoritos={[]}
      onToggleFavorito={vi.fn()}
      esFavorito={vi.fn(() => false)}
    />,
  );
  return { ...utils, onVer };
}

afterEach(cleanup);

describe("tarjeta de producto", () => {
  it("no muestra la descripción en la tarjeta (solo en el modal de detalle)", () => {
    const descripcionUnica = "DESCRIPCION_SOLO_EN_MODAL_XYZ";
    renderTarjeta({ ...base, descripcion: descripcionUnica });
    expect(screen.queryByText(descripcionUnica)).toBeNull();
    expect(screen.queryByText(/filigrana/)).toBeNull();
  });

  it("el botón Agregar al carrito muestra solo el SVG en móvil y texto en escritorio", () => {
    const { container } = renderTarjeta(base);
    const boton = screen.getByRole("button", { name: "Agregar al carrito" });
    expect(boton.getAttribute("title")).toBe("Agregar al carrito");
    expect(boton.className).toContain("h-11");
    // Acción de compra principal: relleno dorado, por encima del enlace de WhatsApp.
    expect(boton.className).toContain("bg-oro-400");
    expect((boton as HTMLButtonElement).disabled).toBe(false);

    const movil = Array.from(boton.querySelectorAll("span")).find((s) =>
      s.className.includes("sm:hidden"),
    );
    expect(movil).toBeDefined();
    expect(movil?.textContent).toBe("");
    expect(movil?.querySelector("svg")).not.toBeNull();

    const escritorio = Array.from(boton.querySelectorAll("span")).find((s) =>
      s.className.includes("sm:flex"),
    );
    expect(escritorio?.textContent).toContain("Agregar");
    expect(screen.getByText("Agregar")).not.toBeNull();
    expect(
      container.querySelector('svg path[d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"]'),
    ).not.toBeNull();
  });

  it("el CTA de WhatsApp es verde, circular de 44 px y no muestra texto en móvil", () => {
    renderTarjeta(base);
    const enlace = screen.getByRole("link", { name: "Pedir por WhatsApp" });
    expect(enlace.getAttribute("aria-label")).toBe("Pedir por WhatsApp");
    expect(enlace.className).toContain("bg-emerald-700");
    expect(enlace.className).toContain("hover:bg-emerald-800");
    expect(enlace.className).toContain("text-white");
    expect(enlace.className).toContain("h-11");
    expect(enlace.className).toContain("w-11");
    expect(enlace.className).toContain("rounded-full");

    // En móvil solo el icono: el texto vive dentro de un contenedor `hidden sm:flex`.
    const iconoMovil = Array.from(enlace.querySelectorAll("span")).find((s) =>
      s.className.includes("sm:hidden"),
    );
    expect(iconoMovil).toBeDefined();
    expect(iconoMovil?.className).toContain("h-11");
    expect(iconoMovil?.textContent).toBe("");
    expect(iconoMovil?.querySelector("svg")).not.toBeNull();
    // Trazo característico de IconoWhatsApp.
    expect(enlace.querySelector('path[d^="M20.5 11.5"]')).not.toBeNull();

    const texto = screen.getByText("Pedir por WhatsApp");
    expect(texto.parentElement?.className).toContain("hidden");
    expect(texto.parentElement?.className).toContain("sm:flex");
    const textoDirecto = Array.from(enlace.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && Boolean(n.textContent?.trim()),
    );
    expect(textoDirecto).toBe(false);
  });

  it("el botón Ver llama a onVer", () => {
    const { onVer, container } = renderTarjeta(base);
    const boton = screen.getByRole("button", { name: "Ver" });
    expect(boton).not.toBeNull();
    expect(screen.getByText("Ver")).not.toBeNull();
    fireEvent.click(boton);
    expect(onVer).toHaveBeenCalledTimes(1);
    expect(container.querySelector("article")?.className).toContain("bg-[#1F1018]");
  });

  it("mantiene jerarquía visual, precio, confianza y stock", () => {
    renderTarjeta({ ...base, stock: 0, nuevo: true });
    expect(screen.getByText("Acero inoxidable · piedras naturales")).not.toBeNull();
    expect(screen.getByText("Hecho a mano")).not.toBeNull();
    expect(screen.queryByText(/bendici|bendecid|lujo|oro|plata/i)).toBeNull();
    expect(screen.getAllByText("Agotado").length).toBeGreaterThan(0);
    expect(
      (screen.getByRole("button", { name: "Agregar al carrito" }) as HTMLButtonElement).disabled,
    ).toBe(true);

    const articulo = screen.getByText(/ROSARIO LUZ DE MARÍA/i).closest("article");
    expect(articulo?.className).toContain("border-oro-400/30");
    const imagen = articulo?.querySelector('img[alt="Rosario Luz de María"]');
    expect(imagen?.parentElement?.className).toContain("aspect-square");
  });
});
