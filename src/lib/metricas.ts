import { doc, getDoc, increment, onSnapshot, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

/**
 * Métricas de la tienda para el panel de administración y el MCP.
 * Un documento por producto en la colección `metricas`.
 * Los contadores se incrementan de forma atómica con Firestore `increment`.
 */
export type TipoMetrica = "vistas" | "clicks" | "favoritos" | "ventas";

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

/** Incrementa un contador de métrica de un producto (atómico).
 * Falla silenciosamente si Firestore no está disponible (tests, modo demo).
 */
export async function incrementarMetrica(
  productoId: string,
  tipo: TipoMetrica,
  cantidad = 1,
): Promise<void> {
  try {
    const ref = doc(db, "metricas", productoId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        vistas: tipo === "vistas" ? cantidad : 0,
        clicks: tipo === "clicks" ? cantidad : 0,
        favoritos: tipo === "favoritos" ? cantidad : 0,
        enCarrito: 0,
        ventas: tipo === "ventas" ? cantidad : 0,
        ingresosTotales: 0,
        stock: 0,
        actualizadoEn: new Date().toISOString(),
      });
      return;
    }
    await updateDoc(ref, {
      [tipo]: increment(cantidad),
      actualizadoEn: new Date().toISOString(),
    });
  } catch {
    // No romper la UI ni lanzar unhandled rejections si Firestore no está listo.
  }
}

/** Lee las métricas de un producto. Devuelve ceros si no existe. */
export async function obtenerMetrica(productoId: string): Promise<ContadorMetrica> {
  const snap = await getDoc(doc(db, "metricas", productoId));
  if (!snap.exists()) {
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
  const datos = snap.data() as Partial<ContadorMetrica>;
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

/** Suscribe en tiempo real a las métricas de un producto. */
export function suscribirMetricaProducto(
  productoId: string,
  cb: (metrica: ContadorMetrica) => void,
): () => void {
  const ref = doc(db, "metricas", productoId);
  return onSnapshot(ref, (snap) => {
    if (!snap.exists()) {
      cb({
        vistas: 0,
        clicks: 0,
        favoritos: 0,
        enCarrito: 0,
        ventas: 0,
        ingresosTotales: 0,
        stock: 0,
        actualizadoEn: null,
      });
      return;
    }
    const datos = snap.data() as Partial<ContadorMetrica>;
    cb({
      vistas: typeof datos.vistas === "number" ? datos.vistas : 0,
      clicks: typeof datos.clicks === "number" ? datos.clicks : 0,
      favoritos: typeof datos.favoritos === "number" ? datos.favoritos : 0,
      enCarrito: typeof datos.enCarrito === "number" ? datos.enCarrito : 0,
      ventas: typeof datos.ventas === "number" ? datos.ventas : 0,
      ingresosTotales: typeof datos.ingresosTotales === "number" ? datos.ingresosTotales : 0,
      stock: typeof datos.stock === "number" ? datos.stock : 0,
      actualizadoEn: datos.actualizadoEn ?? null,
    });
  });
}
