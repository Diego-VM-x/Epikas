import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { guardarProducto, suscribirProductos } from "../lib/firestore/productos";
import { useProductos } from "../hooks/useProductos";
import type { Producto } from "../types";

vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));
vi.mock("../lib/firestore/productos", () => ({
  suscribirProductos: vi.fn(),
  guardarProducto: vi.fn(async () => undefined),
  eliminarProducto: vi.fn(async () => undefined),
}));

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz",
  categoria: "rosarios",
  precio: 549,
  material: "Oro laminado",
  descripcion: "Rosario artesanal",
  imagen: "/img.webp",
  stock: 4,
};

describe("useProductos con Firestore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(suscribirProductos).mockImplementation((cb) => {
      cb([producto]);
      return vi.fn();
    });
  });

  it("carga los productos de la suscripción", async () => {
    const { result } = renderHook(() => useProductos());
    await waitFor(() => expect(result.current.productos).toEqual([producto]));
  });

  it("guarda un producto nuevo en Firestore", async () => {
    const { result } = renderHook(() => useProductos());
    const { id: _id, ...sinId } = producto;
    await result.current.agregarProducto(sinId);
    expect(guardarProducto).toHaveBeenCalledTimes(1);
    expect(guardarProducto).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: producto.nombre }),
    );
  });
});
