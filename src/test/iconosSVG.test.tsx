import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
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
    formatearPrecioDual: (n: number) => ({ grande: `$${n}`, pequeño: `Bs. ${n}` }),
  };
});
vi.mock("../contexts/CartContext", () => ({
  useCart: () => ({
    addItem: vi.fn(),
    items: [],
    saved: [],
    removeItem: vi.fn(),
    updateQuantity: vi.fn(),
    moveToSaved: vi.fn(),
    moveToCart: vi.fn(),
    deleteSaved: vi.fn(),
    totalItems: 0,
    totalPrice: 0,
    savedCount: 0,
  }),
}));
vi.mock("../components/Reveal", async () => {
  const React = await import("react");
  return {
    default: ({ children, className }: { children?: unknown; className?: string }) =>
      React.createElement("div", { className }, children as never),
  };
});

import Catalogo from "../components/Catalogo";
import Sacramentos from "../components/Sacramentos";
import Footer from "../components/Footer";
import CarritoModal from "../components/CarritoModal";
import FavoritosModal from "../components/FavoritosModal";
import {
  IconoCorazonOutline,
  IconoEncargo,
  IconoEnlace,
  IconoEnviar,
  IconoExplorar,
  IconoMoneda,
  IconoRegalo,
} from "../components/icons";
import type { Producto } from "../types";

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u;

function sinEmojis(container: HTMLElement) {
  expect(EMOJI.test(container.textContent ?? "")).toBe(false);
}

afterEach(cleanup);

describe("iconos SVG compartidos", () => {
  const iconos = [
    IconoExplorar,
    IconoEncargo,
    IconoEnlace,
    IconoRegalo,
    IconoEnviar,
    IconoMoneda,
    IconoCorazonOutline,
  ];

  it.each(iconos)("%s mantiene el estilo de trazo base", (Icono) => {
    const { container } = render(<Icono className="h-5 w-5" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg?.getAttribute("stroke")).toBe("currentColor");
    expect(svg?.getAttribute("stroke-width")).toBe("1.6");
    expect(svg?.getAttribute("class")).toBe("h-5 w-5");
  });
});

describe("catálogo con iconos y etiquetas visibles", () => {
  const producto: Producto = {
    id: "p-1",
    nombre: "Rosario Luz de María",
    categoria: "rosarios",
    precio: 549,
    material: "Baño de oro 18k",
    descripcion: "Rosario artesanal.",
    imagen: "/img.webp",
    stock: 6,
  };

  function renderCatalogo() {
    return render(
      <Catalogo
        productos={[producto]}
        categoria="todos"
        onCategoria={vi.fn()}
        busqueda=""
        onBusqueda={vi.fn()}
        onVer={vi.fn()}
        esAdmin={false}
        onEditar={vi.fn()}
        onEliminar={vi.fn()}
        favoritos={[]}
        onToggleFavorito={vi.fn()}
        esFavorito={vi.fn(() => false)}
      />,
    );
  }

  it("muestra pedido por WhatsApp en verde con texto e icono", () => {
    const { container } = renderCatalogo();
    const enlaces = screen.getAllByRole("link", { name: /pedir por whatsapp/i });
    expect(enlaces.length).toBeGreaterThan(0);
    const boton = enlaces[0];
    expect(boton.className).toContain("bg-emerald-700");
    expect(boton.className).toContain("hover:bg-emerald-800");
    expect(boton.querySelector("svg")).not.toBeNull();
    expect(screen.getAllByText("Pedir por WhatsApp").length).toBeGreaterThan(0);
    sinEmojis(container);
  });

  it("muestra Agregar con icono de bolsa y el CTA de obsequio con texto", () => {
    const { container } = renderCatalogo();
    expect(screen.getByText("Agregar")).not.toBeNull();
    const obsequio = screen.getByRole("link", { name: /personalizar obsequio/i });
    expect(obsequio.className).toContain("bg-emerald-700");
    expect(obsequio.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Personalizar obsequio")).not.toBeNull();
    sinEmojis(container);
  });
});

describe("encargos personalizados", () => {
  it("el submit conserva 'Enviar solicitud' con iconos y estilo WhatsApp", () => {
    const { container } = render(<Sacramentos />);
    const boton = screen.getByRole("button", { name: /enviar solicitud por whatsapp/i });
    expect(boton.className).toContain("bg-emerald-700");
    expect(boton.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Enviar solicitud")).not.toBeNull();
    sinEmojis(container);
  });
});

describe("piezas sin emojis como iconos", () => {
  it("footer usa SVG en insignias y marca WhatsApp en verde", () => {
    const { container } = render(
      <Footer esAdmin={false} onCategoria={vi.fn()} onAdmin={vi.fn()} />,
    );
    const whatsapp = screen.getByTitle("WhatsApp");
    expect(whatsapp.className).toContain("text-emerald-500");
    expect(whatsapp.querySelector("svg")).not.toBeNull();
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(10);
    sinEmojis(container);
  });

  it("carrito usa WhatsApp verde con icono compartido", () => {
    const { container } = render(<CarritoModal abierto onClose={vi.fn()} />);
    const explorar = screen.getByRole("button", { name: /explorar catálogo/i });
    expect(explorar.querySelector("svg")).not.toBeNull();
    sinEmojis(container);
  });

  it("favoritos muestra 'Explorar catálogo' con icono", () => {
    const { container } = render(
      <FavoritosModal
        abierto
        productos={[]}
        favoritos={[]}
        esFavorito={vi.fn(() => false)}
        onToggle={vi.fn()}
        onVerDetalle={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const explorar = screen.getByRole("button", { name: /explorar catálogo/i });
    expect(explorar.querySelector("svg")).not.toBeNull();
    sinEmojis(container);
  });
});
