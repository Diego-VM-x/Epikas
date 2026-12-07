import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "@testing-library/react";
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
