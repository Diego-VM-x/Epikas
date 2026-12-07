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

import CarritoPanel from "../components/seleccion/CarritoPanel";
import FavoritosPanel from "../components/seleccion/FavoritosPanel";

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

afterEach(cleanup);

describe("panel de carrito", () => {
  it("muestra stock, total y checkout de WhatsApp", () => {
    render(
      <CarritoPanel
        items={[itemStock2]}
        totalItems={2}
        totalPrice={1098}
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

  it("muestra Agotado cuando el stock es cero", () => {
    render(
      <CarritoPanel
        items={[{ producto: { ...producto, stock: 0 }, cantidad: 1, agregadoEn: 1 }]}
        totalItems={1}
        totalPrice={549}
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
