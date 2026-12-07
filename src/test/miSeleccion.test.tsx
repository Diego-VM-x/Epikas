import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Producto } from "../types";
import type { CartItem } from "../contexts/CartContext";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../contexts/CurrencyContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CurrencyContext")>();
  return {
    ...actual,
    useCurrency: () => ({
      moneda: "USD",
      tasa: 1,
      convertir: (n: number) => n,
      toggle: vi.fn(),
      cargando: false,
    }),
    formatearPrecioDual: (n: number) => ({ grande: `$${n}`, pequeño: `Bs. ${n}` }),
  };
});

const { carrito } = vi.hoisted(() => {
  const items: import("../contexts/CartContext").CartItem[] = [];
  const saved: import("../contexts/CartContext").SavedItem[] = [];
  return {
    carrito: {
      items,
      saved,
      addItem: vi.fn(),
      removeItem: vi.fn(),
      updateQuantity: vi.fn(),
      moveToSaved: vi.fn(),
      moveToCart: vi.fn(),
      deleteSaved: vi.fn(),
      clearCart: vi.fn(),
      totalItems: 0,
      totalPrice: 0,
      savedCount: 0,
    },
  };
});

vi.mock("../contexts/CartContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CartContext")>();
  return { ...actual, useCart: () => carrito };
});

import CarritoPanel from "../components/seleccion/CarritoPanel";
import FavoritosPanel from "../components/seleccion/FavoritosPanel";
import MiSeleccionPage from "../pages/MiSeleccionPage";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Oro laminado",
  descripcion: "Rosario artesanal.",
  imagen: "/img.webp",
  stock: 2,
};

const producto2: Producto = {
  id: "p-2",
  nombre: "Anillo Fe y Promesa",
  categoria: "anillos",
  precio: 320,
  material: "Plata 925",
  descripcion: "Anillo artesanal.",
  imagen: "/img2.webp",
  stock: 5,
};

const itemStock2: CartItem = { producto, cantidad: 2, agregadoEn: 1 };

afterEach(() => {
  cleanup();
  carrito.items = [];
  carrito.saved = [];
  carrito.totalItems = 0;
  carrito.totalPrice = 0;
});

describe("panel de carrito", () => {
  it("muestra stock, total y checkout de WhatsApp", () => {
    render(
      <CarritoPanel
        items={[itemStock2]}
        onUpdateQuantity={vi.fn()}
        onRemove={vi.fn()}
        onMoveToSaved={vi.fn()}
        onVerProducto={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    expect(screen.getByText(/stock disponible: 2/i)).not.toBeNull();
    const link = screen.getByRole("link", { name: /pedir por whatsapp/i });
    expect(link.className).toContain("bg-emerald-700");
    expect(link.className).toContain("text-white");
  });

  it("excluye del pedido de WhatsApp las piezas agotadas", () => {
    const agotado: CartItem = { producto: { ...producto2, stock: 0 }, cantidad: 1, agregadoEn: 1 };
    render(
      <CarritoPanel
        items={[itemStock2, agotado]}
        onUpdateQuantity={vi.fn()}
        onRemove={vi.fn()}
        onMoveToSaved={vi.fn()}
        onVerProducto={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    const link = screen.getByRole("link", { name: /pedir por whatsapp/i });
    const href = decodeURIComponent(link.getAttribute("href") ?? "");
    expect(href).toContain("Rosario Luz de María");
    expect(href).not.toContain("Anillo Fe y Promesa");
  });

  it("sin piezas disponibles no ofrece checkout", () => {
    render(
      <CarritoPanel
        items={[{ producto: { ...producto, stock: 0 }, cantidad: 1, agregadoEn: 1 }]}
        onUpdateQuantity={vi.fn()}
        onRemove={vi.fn()}
        onMoveToSaved={vi.fn()}
        onVerProducto={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    expect(screen.queryByRole("link", { name: /pedir por whatsapp/i })).toBeNull();
    expect(screen.getByText(/no hay piezas disponibles/i)).not.toBeNull();
  });

  it("el resumen no se pega bajo la barra móvil", () => {
    render(
      <CarritoPanel
        items={[itemStock2]}
        onUpdateQuantity={vi.fn()}
        onRemove={vi.fn()}
        onMoveToSaved={vi.fn()}
        onVerProducto={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    const resumen = screen.getByTestId("carrito-resumen");
    expect(resumen.className).toContain("md:sticky");
    expect(resumen.className).not.toMatch(/(^|\s)sticky(\s|$)/);
  });

  it("muestra Agotado cuando el stock es cero", () => {
    render(
      <CarritoPanel
        items={[{ producto: { ...producto, stock: 0 }, cantidad: 1, agregadoEn: 1 }]}
        onUpdateQuantity={vi.fn()}
        onRemove={vi.fn()}
        onMoveToSaved={vi.fn()}
        onVerProducto={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    expect(screen.getByText(/agotado/i)).not.toBeNull();
  });
});

describe("panel de favoritos", () => {
  it("lista piezas favoritas y guardados para después", () => {
    const onMover = vi.fn();
    render(
      <FavoritosPanel
        favoritos={[producto]}
        guardados={[{ producto: producto2, guardadoEn: 1 }]}
        onToggleFavorito={vi.fn()}
        onAgregarAlCarrito={vi.fn()}
        onMoverAlCarrito={onMover}
        onEliminarGuardado={vi.fn()}
        onVerProducto={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    expect(screen.getByText("Rosario Luz de María")).not.toBeNull();
    expect(screen.getByText(/guardados para después/i)).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /mover al carrito/i }));
    expect(onMover).toHaveBeenCalledWith("p-2");
  });

  it("sin favoritos ofrece explorar el catálogo con icono", () => {
    const { container } = render(
      <FavoritosPanel
        favoritos={[]}
        guardados={[]}
        onToggleFavorito={vi.fn()}
        onAgregarAlCarrito={vi.fn()}
        onMoverAlCarrito={vi.fn()}
        onEliminarGuardado={vi.fn()}
        onVerProducto={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    const explorar = screen.getByRole("button", { name: /explorar catálogo/i });
    expect(explorar.querySelector("svg")).not.toBeNull();
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });
});

describe("vista mi selección", () => {
  it("ofrece las dos pestañas y navega entre ellas", () => {
    const onNavegar = vi.fn();
    render(
      <MiSeleccionPage
        pestana="carrito"
        productos={[producto]}
        favoritos={[]}
        esFavorito={() => false}
        onToggleFavorito={vi.fn()}
        onVerProducto={vi.fn()}
        onNavegar={onNavegar}
        onExplorar={vi.fn()}
      />,
    );
    fireEvent.click(screen.getAllByRole("tab", { name: /favoritos/i })[0]);
    expect(onNavegar).toHaveBeenCalledWith("favoritos");
    expect(screen.getAllByRole("tab", { name: /carrito/i }).length).toBeGreaterThanOrEqual(2);
  });

  it("mantiene la pestaña activa marcada y el carrito visible", () => {
    carrito.items = [itemStock2];
    carrito.totalItems = 2;
    carrito.totalPrice = 1098;
    render(
      <MiSeleccionPage
        pestana="carrito"
        productos={[producto]}
        favoritos={[]}
        esFavorito={() => false}
        onToggleFavorito={vi.fn()}
        onVerProducto={vi.fn()}
        onNavegar={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    expect(screen.getByRole("link", { name: /pedir por whatsapp/i })).not.toBeNull();
    const activas = screen
      .getAllByRole("tab", { name: /carrito/i })
      .filter((t) => t.getAttribute("aria-selected") === "true");
    expect(activas.length).toBe(2);
  });

  it("usa el stock vivo del catálogo, no la foto guardada", () => {
    carrito.items = [itemStock2];
    carrito.totalItems = 2;
    carrito.totalPrice = 1098;
    render(
      <MiSeleccionPage
        pestana="carrito"
        productos={[{ ...producto, stock: 0 }]}
        favoritos={[]}
        esFavorito={() => false}
        onToggleFavorito={vi.fn()}
        onVerProducto={vi.fn()}
        onNavegar={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    expect(screen.getByText(/agotado/i)).not.toBeNull();
    expect(screen.queryByRole("link", { name: /pedir por whatsapp/i })).toBeNull();
  });

  it("en favoritos muestra las piezas marcadas", () => {
    carrito.saved = [{ producto: producto2, guardadoEn: 1 }];
    render(
      <MiSeleccionPage
        pestana="favoritos"
        productos={[producto, producto2]}
        favoritos={["p-1"]}
        esFavorito={(id) => id === "p-1"}
        onToggleFavorito={vi.fn()}
        onVerProducto={vi.fn()}
        onNavegar={vi.fn()}
        onExplorar={vi.fn()}
      />,
    );
    expect(screen.getByText("Rosario Luz de María")).not.toBeNull();
    expect(screen.getByText(/guardados para después/i)).not.toBeNull();
  });
});
