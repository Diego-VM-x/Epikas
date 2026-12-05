import { useCallback } from "react";
import type { Producto, PageSection } from "../../../types";
import { useProductos } from "../../../hooks/useProductos";
import { guardarSecciones, guardarConfig, leerConfig } from "../../../lib/firestore/config";
import { subirImagenAGaleria, borrarImagen, listarImagenes } from "../../../lib/galeria";
import type { AdminResultado, AdminPortadaConfig, AdminConfigGlobal } from "../types";

/**
 * Acciones unificadas y tipadas del panel de administración.
 * Esta es la superficie que un MCP podrá consumir en el futuro.
 * Toda acción devuelve AdminResultado con ok, datos o error.
 */
export function useAdminActions() {
  const {
    agregarProducto,
    actualizarProducto,
    eliminarProducto: eliminarProductoHook,
  } = useProductos();

  // eliminarProducto (soft-delete) de useProductos

  /** Guardar (crear o actualizar) un producto en Firestore. */
  const guardarProducto = useCallback(
    async (producto: Producto): Promise<AdminResultado> => {
      try {
        if (!producto.id) {
          const nuevo = await agregarProducto(producto as Omit<Producto, "id">);
          return { ok: true, datos: nuevo };
        }
        await actualizarProducto(producto.id, producto);
        return { ok: true, datos: producto };
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : "Error al guardar el producto",
        };
      }
    },
    [agregarProducto, actualizarProducto],
  );

  /** Eliminar un producto (soft-delete: activo = false). */
  const eliminarProductoAction = useCallback(
    async (id: string): Promise<AdminResultado> => {
      try {
        await eliminarProductoHook(id);
        return { ok: true };
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : "Error al eliminar el producto",
        };
      }
    },
    [eliminarProductoHook],
  );

  /** Guardar la lista completa de secciones (orden + visibilidad + config). */
  const guardarSeccionesConLista = useCallback(
    async (secciones: PageSection[]): Promise<AdminResultado> => {
      try {
        await guardarSecciones(secciones);
        return { ok: true };
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : "Error al guardar las secciones",
        };
      }
    },
    [],
  );

  /** Guardar configuración de portada (portada_config/main). */
  const guardarPortada = useCallback(
    async (datos: Partial<AdminPortadaConfig>): Promise<AdminResultado> => {
      try {
        const remoto = await leerConfig<Record<string, unknown>>("portada_config");
        await guardarConfig("portada_config", { ...(remoto ?? {}), ...datos });
        return { ok: true };
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : "Error al guardar la portada",
        };
      }
    },
    [],
  );

  /** Guardar configuración global (site_config). */
  const guardarConfigGlobal = useCallback(
    async (datos: AdminConfigGlobal): Promise<AdminResultado> => {
      try {
        await guardarConfig("site_config", datos as unknown as Record<string, unknown>);
        return { ok: true };
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : "Error al guardar la configuración global",
        };
      }
    },
    [],
  );

  /** Subir una imagen a la galería de Tigris. */
  const subirImagen = useCallback(
    async (archivo: File): Promise<AdminResultado<{ url: string }>> => {
      try {
        const url = await subirImagenAGaleria(archivo);
        if (!url) {
          return { ok: false, error: "No se pudo subir la imagen" };
        }
        return { ok: true, datos: { url } };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : "Error al subir la imagen" };
      }
    },
    [],
  );

  /** Borrar una imagen de la galería de Tigris. */
  const borrarImagenGaleria = useCallback(async (key: string): Promise<AdminResultado> => {
    try {
      await borrarImagen(key);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Error al eliminar la imagen" };
    }
  }, []);

  /** Listar imágenes de la galería de Tigris. */
  const obtenerImagenes = useCallback(async (): Promise<AdminResultado<{ urls: string[] }>> => {
    try {
      const imagenes = await listarImagenes();
      return { ok: true, datos: { urls: imagenes.map((i) => i.url) } };
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "Error al cargar la galería",
      };
    }
  }, []);

  return {
    guardarProducto,
    eliminarProducto: eliminarProductoAction,
    guardarSeccionesConLista,
    guardarPortada,
    guardarConfigGlobal,
    subirImagen,
    borrarImagenGaleria,
    obtenerImagenes,
  };
}
