import { describe, it, expect } from "vitest";
import { cartReducer } from "../contexts/CartContext";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  slug: "rosario-luz",
  nombre: "Rosario Luz",
  categoria: "rosarios",
  precio: 549,
  material: "Oro laminado",
  descripcion: "Rosario artesanal",
  imagen: "/img.jpg",
  stock: 5,
};

const vacio = { items: [], saved: [] };

describe("cartReducer", () => {
  it("agrega un producto y acumula su cantidad", () => {
    const primero = cartReducer(vacio, { type: "ADD_ITEM", producto });
    expect(primero.items).toHaveLength(1);
    expect(primero.items[0].cantidad).toBe(1);

    const segundo = cartReducer(primero, { type: "ADD_ITEM", producto });
    expect(segundo.items).toHaveLength(1);
    expect(segundo.items[0].cantidad).toBe(2);
  });

  it("elimina el producto cuando la cantidad llega a cero", () => {
    const conDos = cartReducer(vacio, { type: "ADD_ITEM", producto });
    const resultado = cartReducer(conDos, {
      type: "UPDATE_QUANTITY",
      productoId: producto.id,
      cantidad: 0,
    });
    expect(resultado.items).toHaveLength(0);
  });

  it("limita la cantidad máxima al stock disponible", () => {
    const conUno = cartReducer(vacio, { type: "ADD_ITEM", producto });
    const resultado = cartReducer(conUno, {
      type: "UPDATE_QUANTITY",
      productoId: producto.id,
      cantidad: 99,
    });
    expect(resultado.items[0].cantidad).toBe(producto.stock);
  });

  it("mueve productos entre el carrito y guardados sin duplicarlos", () => {
    const conUno = cartReducer(vacio, { type: "ADD_ITEM", producto });
    const guardado = cartReducer(conUno, { type: "MOVE_TO_SAVED", productoId: producto.id });
    expect(guardado.items).toHaveLength(0);
    expect(guardado.saved).toHaveLength(1);

    const otraVez = cartReducer(guardado, { type: "MOVE_TO_SAVED", productoId: producto.id });
    expect(otraVez.saved).toHaveLength(1);

    const deVuelta = cartReducer(guardado, { type: "MOVE_TO_CART", productoId: producto.id });
    expect(deVuelta.items).toHaveLength(1);
    expect(deVuelta.saved).toHaveLength(0);
  });

  it("vacía el carrito sin tocar los guardados", () => {
    const conUno = cartReducer(vacio, { type: "ADD_ITEM", producto });
    const guardado = cartReducer(conUno, { type: "MOVE_TO_SAVED", productoId: producto.id });
    const conDos = cartReducer(guardado, { type: "MOVE_TO_CART", productoId: producto.id });
    const vaciado = cartReducer(conDos, { type: "CLEAR_CART" });
    expect(vaciado.items).toHaveLength(0);
    expect(vaciado.saved).toHaveLength(0);
  });
});
