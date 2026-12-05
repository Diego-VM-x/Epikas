import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { cartReducer, type CartItem, type SavedItem } from "../contexts/CartContext";

type CartState = { items: CartItem[]; saved: SavedItem[] };
import type { Producto } from "../types";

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

afterEach(cleanup);

describe("carrito con stock", () => {
  it("no permite agregar más unidades que el stock", () => {
    let estado: CartState = { items: [], saved: [] };
    for (let i = 0; i < 5; i++) {
      estado = cartReducer(estado, { type: "ADD_ITEM", producto });
    }
    expect(estado.items[0].cantidad).toBe(2);

    const actualizado = cartReducer(estado, {
      type: "UPDATE_QUANTITY",
      productoId: "p-1",
      cantidad: 10,
    });
    expect(actualizado.items[0].cantidad).toBe(2);
  });
});

vi.mock(import("../contexts/CartContext"), async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CartContext")>();
  return {
    ...actual,
    useCart: (() => ({
      items: [
        {
          producto: {
            id: "p-1",
            nombre: "Rosario Luz de María",
            categoria: "rosarios",
            precio: 549,
            material: "Oro laminado",
            descripcion: "Rosario artesanal.",
            imagen: "/img.webp",
            stock: 2,
          },
          cantidad: 2,
          agregadoEn: 1,
        },
      ],
      saved: [],
      removeItem: vi.fn(),
      updateQuantity: vi.fn(),
      moveToSaved: vi.fn(),
      moveToCart: vi.fn(),
      deleteSaved: vi.fn(),
      clearCart: vi.fn(),
      totalItems: 2,
      totalPrice: 1098,
      savedCount: 0,
    })) as never,
  };
});

vi.mock("../contexts/CurrencyContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CurrencyContext")>();
  return {
    ...actual,
    useCurrency: () => ({ moneda: "USD", toggle: vi.fn(), cargando: false }),
    formatearPrecioDual: () => "Bs. 1.098,00",
  };
});

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));

import CarritoModal from "../components/CarritoModal";

describe("diseño del carrito", () => {
  it("muestra el botón principal con alto contraste y sin ocultarlo", () => {
    render(<CarritoModal abierto onClose={vi.fn()} />);
    const boton = screen.getByRole("link", { name: /pedir por whatsapp/i });
    expect(boton.className).toContain("bg-emerald-700");
    expect(boton.className).toContain("text-white");
    expect(boton.className).not.toContain("opacity-0");
    expect(screen.getAllByText(/disponible/i).length).toBeGreaterThan(0);
  });
});
