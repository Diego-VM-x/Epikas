import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { cabecerasAuth } from "./apiAuth";
import { db } from "./firebase";

/**
 * Métricas de la tienda para el panel de administración y el MCP.
 * Un documento por producto en la colección `metricas`.
 * Las escrituras van al servidor (Admin SDK) y la lectura es en tiempo real
 * con `onSnapshot` (regla de lectura pública en firestore.rules).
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

export function metricaVacia(): ContadorMetrica {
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

/** Normaliza los datos de Firestore al contador tipado. */
function aContador(datos: Record<string, unknown> | undefined): ContadorMetrica {
  const numero = (valor: unknown) =>
    typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
  return {
    vistas: numero(datos?.vistas),
    clicks: numero(datos?.clicks),
    favoritos: numero(datos?.favoritos),
    enCarrito: numero(datos?.enCarrito),
    ventas: numero(datos?.ventas),
    ingresosTotales: numero(datos?.ingresosTotales),
    stock: numero(datos?.stock),
    actualizadoEn: datos?.actualizadoEn ?? null,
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

/** Lee las métricas de un producto directamente de Firestore. */
export async function obtenerMetrica(productoId: string): Promise<ContadorMetrica> {
  try {
    const snap = await getDoc(doc(db, "metricas", productoId));
    return snap.exists() ? aContador(snap.data()) : metricaVacia();
  } catch {
    return metricaVacia();
  }
}

/** Lee las métricas de varios productos a la vez. */
export async function obtenerMetricas(
  productosIds: string[],
): Promise<Record<string, ContadorMetrica>> {
  const pares = await Promise.all(
    productosIds.map(async (id) => [id, await obtenerMetrica(id)] as const),
  );
  return Object.fromEntries(pares);
}

/**
 * Suscribe en tiempo real a las métricas de un producto.
 * Devuelve la función para cancelar la suscripción.
 */
export function suscribirMetricaProducto(
  productoId: string,
  cb: (metrica: ContadorMetrica) => void,
): () => void {
  return onSnapshot(
    doc(db, "metricas", productoId),
    (snap) => cb(snap.exists() ? aContador(snap.data()) : metricaVacia()),
    (error) => {
      console.warn(`No se pudo escuchar la métrica de ${productoId}:`, error.code);
      cb(metricaVacia());
    },
  );
}

/** Incrementa un contador de métrica del usuario autenticado para un producto. */
export async function incrementarMetricaUsuario(
  uid: string,
  productoId: string,
  tipo: TipoMetrica,
  cantidad = 1,
): Promise<void> {
  try {
    const cabeceras = await cabecerasAuth();
    // Sin sesión no hay a quién atribuir la métrica (y el servidor la rechazaría).
    if (!cabeceras.Authorization || !uid) return;

    const respuesta = await fetch("/api/metricas-usuario", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...cabeceras },
      body: JSON.stringify({ productoId, tipo, cantidad }),
    });
    if (!respuesta.ok) {
      console.warn(
        `No se pudo incrementar métrica ${tipo} del usuario para producto ${productoId}:`,
        respuesta.status,
      );
    }
  } catch (e) {
    console.warn("Error enviando métrica de usuario al servidor:", e);
  }
}
