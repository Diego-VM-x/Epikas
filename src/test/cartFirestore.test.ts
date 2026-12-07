import { describe, expect, it } from "vitest";
import { limpiarParaFirestore } from "../contexts/CartContext";

function tieneUndefined(valor: unknown): boolean {
  if (valor === undefined) return true;
  if (Array.isArray(valor)) return valor.some(tieneUndefined);
  if (valor && typeof valor === "object") {
    return Object.values(valor as Record<string, unknown>).some(tieneUndefined);
  }
  return false;
}

describe("limpiarParaFirestore", () => {
  it("elimina undefined anidados que Firestore rechaza al escribir el carrito", () => {
    const producto = {
      id: "p-1",
      nombre: "Rosario",
      slug: undefined,
      imagenes: undefined,
      valoraciones: [{ autor: "Ana", comentario: undefined }],
      variantes: [{ id: "v-1", precio: undefined, stock: 2 }],
    };

    const limpio = limpiarParaFirestore(producto);

    expect(tieneUndefined(limpio)).toBe(false);
    expect("slug" in limpio).toBe(false);
    expect("imagenes" in limpio).toBe(false);
    expect((limpio.valoraciones as Array<Record<string, unknown>>)[0]).toEqual({ autor: "Ana" });
    expect((limpio.variantes as Array<Record<string, unknown>>)[0]).toEqual({
      id: "v-1",
      stock: 2,
    });
  });

  it("conserva los valores válidos y los números cero", () => {
    const item = { id: "p-1", precio: 0, stock: 0, nombre: "Pieza", activo: false };
    expect(limpiarParaFirestore(item)).toEqual(item);
  });
});
