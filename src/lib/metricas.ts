import { doc, getDoc, increment, onSnapshot, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

/**
 * Métricas de la tienda para el panel de administración y el MCP.
 * Un documento por producto en la colección `metricas`.
 * Los contadores se incrementan de forma atómica con Firestore `increment`.
 * También se persisten en localStorage como respaldo para que las métricas
 * siempre estén disponibles aunque Firestore no esté configurado o no responda.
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

const LOCALSTORAGE_KEY = "epikas_metricas";

function leerMetricasLocales(): Record<string, ContadorMetrica> {
  try {
    const raw = localStorage.getItem(LOCALSTORAGE_KEY);
    if (!raw) return {};
    const datos = JSON.parse(raw) as Record<string, ContadorMetrica>;
    return datos;
  } catch {
    return {};
  }
}

function guardarMetricasLocales(metricas: Record<string, ContadorMetrica>): void {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify(metricas));
  } catch {
    // Ignorar errores de cuota de localStorage
  }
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

/** Incrementa un contador de métrica de un producto (atómico en Firestore y localStorage). */
export async function incrementarMetrica(
  productoId: string,
  tipo: TipoMetrica,
  cantidad = 1,
): Promise<void> {
  let firestoreOk = false;

  // 1. Intentar escribir en Firestore
  try {
    const ref = doc(db, "metricas", productoId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        vistas: tipo === "vistas" ? cantidad : 0,
        clicks: tipo === "clicks" ? cantidad : 0,
        favoritos: tipo === "favoritos" ? cantidad : 0,
        enCarrito: tipo === "enCarrito" ? cantidad : 0,
        ventas: tipo === "ventas" ? cantidad : 0,
        ingresosTotales: 0,
        stock: 0,
        actualizadoEn: new Date().toISOString(),
      });
      firestoreOk = true;
    } else {
      await updateDoc(ref, {
        [tipo]: increment(cantidad),
        actualizadoEn: new Date().toISOString(),
      });
      firestoreOk = true;
    }
  } catch {
    // Firestore no disponible, seguimos con localStorage
  }

  // 2. Siempre guardar en localStorage como respaldo (o única fuente si Firestore falló)
  try {
    const locales = leerMetricasLocales();
    const actual: ContadorMetrica = locales[productoId] ?? metricaVacia();
    actual[tipo] = (actual[tipo] ?? 0) + cantidad;
    actual.actualizadoEn = new Date().toISOString();
    locales[productoId] = actual;
    guardarMetricasLocales(locales);
    notificarMetricasActualizadas();
  } catch {
    // No romper la UI si localStorage falla
  }

  // 3. Enviar al endpoint /api/metricas para que el servidor MCP pueda leerlo mediante HTTP
  try {
    await fetch("/api/metricas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productoId,
        [tipo]: cantidad,
        actualizadoEn: new Date().toISOString(),
      }),
    });
  } catch {
    // Si el endpoint no está disponible, seguimos con localStorage
  }

  // Si Firestore falló, no lanzamos error: la UI sigue funcionando con localStorage.
  if (!firestoreOk) {
    // Silencioso: ya guardamos en localStorage y enviamos al endpoint
  }
}

/** Lee las métricas de un producto desde localStorage (respaldo inmediato). */
export function leerMetricaLocal(productoId: string): ContadorMetrica {
  const locales = leerMetricasLocales();
  return locales[productoId] ?? metricaVacia();
}

/** Evento personalizado que se dispara cuando se escriben métricas en localStorage
 *  desde la misma pestaña, para que el admin se entere sin recargar. */
export const EVENTO_METRICAS_ACTUALIZADAS = "epikas_metricas_actualizadas";

function notificarMetricasActualizadas(): void {
  try {
    window.dispatchEvent(new CustomEvent(EVENTO_METRICAS_ACTUALIZADAS));
  } catch {
    // Ignorar si no se puede disparar el evento
  }
}

/** Lee las métricas de un producto. Prioriza Firestore, respalda en localStorage. */
export async function obtenerMetrica(productoId: string): Promise<ContadorMetrica> {
  // 1. Intentar Firestore
  try {
    const snap = await getDoc(doc(db, "metricas", productoId));
    if (snap.exists()) {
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
  } catch {
    // Firestore no disponible, caemos a localStorage
  }

  // 2. Respaldo en localStorage
  const locales = leerMetricasLocales();
  return locales[productoId] ?? metricaVacia();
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
  // 1. Suscripción a Firestore (si está disponible)
  let firestoreUnsubscribe: (() => void) | null = null;
  try {
    const ref = doc(db, "metricas", productoId);
    firestoreUnsubscribe = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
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
      } else {
        // Documento no existe en Firestore: leer de localStorage
        const locales = leerMetricasLocales();
        cb(locales[productoId] ?? metricaVacia());
      }
    });
  } catch {
    // Firestore no disponible: usaremos solo localStorage
  }

  // 2. Enviar valor inicial desde localStorage inmediatamente
  const locales = leerMetricasLocales();
  cb(locales[productoId] ?? metricaVacia());

  // 3. Escuchar cambios en localStorage (misma pestaña o pestañas/ventanas abiertas)
  const manejarMetricasActualizadas = () => {
    const locales = leerMetricasLocales();
    cb(locales[productoId] ?? metricaVacia());
  };

  const manejarStorage = (evento: StorageEvent) => {
    if (evento.key === LOCALSTORAGE_KEY) {
      try {
        const datos = JSON.parse(evento.newValue ?? "{}") as Record<string, ContadorMetrica>;
        cb(datos[productoId] ?? metricaVacia());
      } catch {
        // Ignorar parseo inválido
      }
    }
  };
  window.addEventListener("storage", manejarStorage);
  window.addEventListener(EVENTO_METRICAS_ACTUALIZADAS, manejarMetricasActualizadas);

  return () => {
    if (firestoreUnsubscribe) firestoreUnsubscribe();
    window.removeEventListener("storage", manejarStorage);
    window.removeEventListener(EVENTO_METRICAS_ACTUALIZADAS, manejarMetricasActualizadas);
  };
}
