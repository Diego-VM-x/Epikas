import { useEffect, useState } from "react";
import type { Producto } from "../types";
import { generarId } from "../types";
import { generarSlug } from "../lib/utils";
import {
  eliminarProducto as eliminarEnFirestore,
  guardarProducto,
  suscribirProductos,
} from "../lib/firestore/productos";

export function useProductos() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    return suscribirProductos((productos) => {
      setProductos(productos);
      setLoading(false);
    });
  }, []);

  async function agregarProducto(producto: Omit<Producto, "id">) {
    const nuevo = { ...producto, id: generarId(), slug: generarSlug(producto.nombre) } as Producto;
    await guardarProducto(nuevo);
    return nuevo;
  }

  async function actualizarProducto(id: string, producto: Partial<Producto>) {
    await guardarProducto({ id, ...producto } as Producto);
  }

  async function eliminarProducto(id: string) {
    await eliminarEnFirestore(id);
  }

  return {
    productos,
    loading,
    error,
    agregarProducto,
    actualizarProducto,
    eliminarProducto,
    refetch: async () => undefined,
  };
}
