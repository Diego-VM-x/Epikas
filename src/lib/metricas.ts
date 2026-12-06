import type { DocumentSnapshot } from "firebase/firestore";
import { db } from "./firebase";

/**
 * Métricas de la tienda para el panel de administración y el MCP.
 * Un documento por producto en la colección `metricas`.
 * Los contadores se incrementan de forma atómica con Firestore `increment`.
 * Todas las escrituras y lecturas van directamente a Firestore a través del servidor.
 */

export type TipoMetrica = "vistas" | "clicks" | "favoritos" | "enCarrito" | "ventas";

export interface ContadorMetrica {
  vistas: number;
  clicks: number;
  favoritos: number;
  enCarrito: number;
  ventas: number;
  ingresosTotales: number;
  stock: number;
  actualizadoEn: unknown;
}

function metricaVacia(): ContadorMetrica {
  return {
    vistas: 0,
    clicks: 0,
    favoritos: 0,
    enCarrito: 0,
    ventas: 0,
    ingresosTotales: 0,
    stock: 0,
    actualizadoEn: null,
  };
}

/** Incrementa un contador de métrica de un producto (atómico en Firestore vía endpoint HTTP). */
export async function incrementarMetrica(
  productoId: string,
  tipo: TipoMetrica,
  cantidad = 1,
): Promise<void> {
  try {
    const respuesta = await fetch("/api/metricas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productoId, tipo, cantidad }),
    });
    if (!respuesta.ok) {
      console.warn(
        `No se pudo incrementar métrica ${tipo} para producto ${productoId}:`,
        respuesta.status,
      );
    }
  } catch (e) {
    console.warn("Error enviando métrica al servidor:", e);
  }
}

/** Lee las métricas de un producto desde Firestore a través del endpoint HTTP. */
export async function obtenerMetrica(productoId: string): Promise<ContadorMetrica> {
  try {
    const respuesta = await fetch(`/api/metricas?productoId=${encodeURIComponent(productoId)}`);
    if (!respuesta.ok) {
      return metricaVacia();
    }
    const datos = await respuesta.json();
    return {
      vistas: typeof datos.vistas === "number" ? datos.vistas : 0,
      clicks: typeof datos.clicks === "number" ? datos.clicks : 0,
      favoritos: typeof datos.favoritos === "number" ? datos.favoritos : 0,
      enCarrito: typeof datos.enCarrito === "number" ? datos.enCarrito : 0,
      ventas: typeof datos.ventas === "number" ? datos.ventas : 0,
      ingresosTotales: typeof datos.ingresosTotales === "number" ? datos.ingresosTotales : 0,
      stock: typeof datos.stock === "number" ? datos.stock : 0,
      actualizadoEn: datos.actualizadoEn ?? null,
    };
  } catch {
    return metricaVacia();
  }
}

/** Lee las métricas de varios productos a la vez. */
export async function obtenerMetricas(
  productosIds: string[],
): Promise<Record<string, ContadorMetrica>> {
  const resultado: Record<string, ContadorMetrica> = {};
  for (const id of productosIds) {
    resultado[id] = await obtenerMetrica(id);
  }
  return resultado;
}

/** Suscribe en tiempo real a las métricas de un producto desde Firestore. */
export function suscribirMetricaProducto(
  productoId: string,
  cb: (metrica: ContadorMetrica) => void,
): () => void {
  // Para simplicidad, devolvemos un no-op. Las secciones que necesitan
  // reactividad en tiempo real pueden usar el endpoint /api/metricas vía fetch.
  return () => {};
}

/** Incrementa un contador de métrica de un usuario para un producto (atómico en Firestore vía endpoint HTTP). */
export async function incrementarMetricaUsuario(
  uid: string,
  productoId: string,
  tipo: TipoMetrica,
  cantidad = 1,
): Promise<void> {
  try {
    const respuesta = await fetch("/api/metricas-usuario", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid, productoId, tipo, cantidad }),
    });
    if (!respuesta.ok) {
      console.warn(
        `No se pudo incrementar métrica ${tipo} para usuario ${uid} producto ${productoId}:`,
        respuesta.status,
      );
    }
  } catch (e) {
    console.warn("Error enviando métrica de usuario al servidor:", e);
  }
}
