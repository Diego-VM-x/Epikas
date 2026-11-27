import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { Producto } from "../types";
import { generarId } from "../types";
import { generarSlug } from "../lib/utils";
import { usarFirebase } from "../lib/env";
import {
  eliminarProducto as eliminarEnFirestore,
  guardarProducto,
  suscribirProductos,
} from "../lib/firestore/productos";

export function useProductos() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const usaFirebase = usarFirebase("productos");

  useEffect(() => {
    if (usaFirebase) {
      setLoading(true);
      return suscribirProductos((productos) => {
        setProductos(productos);
        setLoading(false);
      });
    }

    fetchProductos();

    const channel = supabase
      .channel("productos-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "productos" }, (payload) => {
        if (
          payload.eventType === "INSERT" ||
          payload.eventType === "UPDATE" ||
          payload.eventType === "DELETE"
        ) {
          fetchProductos();
        }
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.warn("Productos realtime channel error, will retry on next mount");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchProductos() {
    try {
      const { data, error } = await supabase
        .from("productos")
        .select("*")
        .eq("activo", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const productosMapeados: Producto[] = (data || []).map((p) => ({
        id: p.id,
        slug: p.slug || generarSlug(p.nombre),
        nombre: p.nombre,
        categoria: p.categoria,
        precio: p.precio,
        material: p.material || "",
        descripcion: p.descripcion || "",
        imagen: p.imagen || "",
        stock: Number(p.stock ?? 0),
        materialGrupo: p.material_grupo ?? undefined,
        ocasion: p.ocasion ?? undefined,
        nuevo: p.nuevo || false,
        favorito: p.favorito_admin || false,
      }));

      setProductos(productosMapeados);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }

  async function agregarProducto(producto: Omit<Producto, "id">) {
    const slug = generarSlug(producto.nombre);

    if (usaFirebase) {
      const nuevo = { ...producto, id: generarId(), slug } as Producto;
      await guardarProducto(nuevo);
      return nuevo;
    }

    const { data, error } = await supabase
      .from("productos")
      .insert({
        nombre: producto.nombre,
        slug,
        categoria: producto.categoria,
        precio: producto.precio,
        material: producto.material,
        descripcion: producto.descripcion,
        imagen: producto.imagen,
        nuevo: producto.nuevo,
        favorito_admin: producto.favorito,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async function actualizarProducto(id: string, producto: Partial<Producto>) {
    if (usaFirebase) {
      await guardarProducto({ id, ...producto } as Producto);
      return;
    }

    const { error } = await supabase
      .from("productos")
      .update({
        nombre: producto.nombre,
        ...(producto.nombre ? { slug: generarSlug(producto.nombre) } : {}),
        categoria: producto.categoria,
        precio: producto.precio,
        material: producto.material,
        descripcion: producto.descripcion,
        imagen: producto.imagen,
        nuevo: producto.nuevo,
        favorito_admin: producto.favorito,
      })
      .eq("id", id);

    if (error) throw error;
  }

  async function eliminarProducto(id: string) {
    if (usaFirebase) {
      await eliminarEnFirestore(id);
      return;
    }

    const { error } = await supabase.from("productos").update({ activo: false }).eq("id", id);

    if (error) throw error;
  }

  return {
    productos,
    loading,
    error,
    agregarProducto,
    actualizarProducto,
    eliminarProducto,
    refetch: fetchProductos,
  };
}
