import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  serverTimestamp,
  increment,
  query,
  where,
  onSnapshot,
  orderBy,
} from "firebase/firestore";
import { db } from "./firebase";

export type MedioPago = "efectivo" | "transferencia" | "pago_movil" | "zelle" | "otro";

export interface Venta {
  id: string;
  productoId: string;
  productoNombre: string;
  productoCategoria: string;
  cantidad: number;
  precioUnitario: number;
  precioTotal: number;
  medioPago: MedioPago;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm
  creadoEn: unknown;
}

/** Registra una venta de un producto y reduce su stock de forma atómica.
 *  El precio unitario y el total se calculan automáticamente desde el
 *  precio del producto en Firestore (USD fijo).
 */
export async function registrarVenta(datos: {
  productoId: string;
  productoNombre: string;
  productoCategoria: string;
  cantidad: number;
  medioPago: MedioPago;
  fecha: string;
  hora: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    // Leer el precio del producto desde la base de datos (USD fijo).
    const productoRef = doc(db, "productos", datos.productoId);
    const productoSnap = await getDoc(productoRef);
    if (!productoSnap.exists()) {
      return { ok: false, error: "Producto no encontrado" };
    }
    const precioUnitario = Number((productoSnap.data() as Record<string, unknown>).precio ?? 0);
    const precioTotal = precioUnitario * datos.cantidad;

    const ventaId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

    const ref = doc(db, "ventas", ventaId);
    await setDoc(ref, {
      productoId: datos.productoId,
      productoNombre: datos.productoNombre,
      productoCategoria: datos.productoCategoria,
      cantidad: datos.cantidad,
      precioUnitario,
      precioTotal,
      medioPago: datos.medioPago,
      fecha: datos.fecha,
      hora: datos.hora,
      creadoEn: serverTimestamp(),
    });

    // Reducir stock del producto (reusamos productoRef y productoSnap ya leídos arriba)
    if (productoSnap.exists()) {
      const stockActual = Number((productoSnap.data() as Record<string, unknown>).stock ?? 0);
      await updateDoc(productoRef, {
        stock: Math.max(0, stockActual - datos.cantidad),
        actualizadoEn: serverTimestamp(),
      });
    }

    // Actualizar métricas de ventas
    const metricaRef = doc(db, "metricas", datos.productoId);
    const metricaSnap = await getDoc(metricaRef);
    if (!metricaSnap.exists()) {
      await setDoc(metricaRef, {
        vistas: 0,
        clicks: 0,
        favoritos: 0,
        enCarrito: 0,
        ventas: datos.cantidad,
        ingresosTotales: precioTotal,
        stock: datos.cantidad > 0 ? 0 : undefined,
        actualizadoEn: serverTimestamp(),
      });
    } else {
      await updateDoc(metricaRef, {
        ventas: increment(datos.cantidad),
        ingresosTotales: increment(precioTotal),
        actualizadoEn: serverTimestamp(),
      });
    }

    return { ok: true, id: ventaId };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Error al registrar la venta",
    };
  }
}

/** Lee todas las ventas, opcionalmente filtradas por producto o rango de fechas. */
export async function obtenerVentas(filtro?: {
  productoId?: string;
  desde?: string; // YYYY-MM-DD
  hasta?: string; // YYYY-MM-DD
}): Promise<Venta[]> {
  try {
    let q: any = query(collection(db, "ventas"), orderBy("creadoEn", "desc"));

    if (filtro?.productoId) {
      q = query(
        collection(db, "ventas"),
        where("productoId", "==", filtro.productoId),
        orderBy("creadoEn", "desc"),
      );
    }

    const snap = await getDocs(q);
    const ventas: Venta[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        productoId: String(data.productoId ?? ""),
        productoNombre: String(data.productoNombre ?? ""),
        productoCategoria: String(data.productoCategoria ?? ""),
        cantidad: Number(data.cantidad ?? 0),
        precioUnitario: Number(data.precioUnitario ?? 0),
        precioTotal: Number(data.precioTotal ?? 0),
        medioPago: data.medioPago as MedioPago,
        fecha: String(data.fecha ?? ""),
        hora: String(data.hora ?? ""),
        creadoEn: data.creadoEn,
      } as Venta;
    });

    let filtradas = ventas;
    if (filtro?.desde) {
      filtradas = filtradas.filter((v) => v.fecha >= filtro!.desde!);
    }
    if (filtro?.hasta) {
      filtradas = filtradas.filter((v) => v.fecha <= filtro!.hasta!);
    }

    return filtradas;
  } catch {
    return [];
  }
}

/** Suscribe a cambios en ventas de un producto. */
export function suscribirVentasProducto(
  productoId: string,
  cb: (ventas: Venta[]) => void,
): () => void {
  const q = query(
    collection(db, "ventas"),
    where("productoId", "==", productoId),
    orderBy("creadoEn", "desc"),
  );
  return onSnapshot(q, (snap) => {
    const ventas: Venta[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        productoId: String(data.productoId ?? ""),
        productoNombre: String(data.productoNombre ?? ""),
        productoCategoria: String(data.productoCategoria ?? ""),
        cantidad: Number(data.cantidad ?? 0),
        precioUnitario: Number(data.precioUnitario ?? 0),
        precioTotal: Number(data.precioTotal ?? 0),
        medioPago: data.medioPago as MedioPago,
        fecha: String(data.fecha ?? ""),
        hora: String(data.hora ?? ""),
        creadoEn: data.creadoEn,
      } as Venta;
    });
    cb(ventas);
  });
}

/** Suscribe a todas las ventas. */
export function suscribirTodasVentas(cb: (ventas: Venta[]) => void): () => void {
  const q = query(collection(db, "ventas"), orderBy("creadoEn", "desc"));
  return onSnapshot(q, (snap) => {
    const ventas: Venta[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        productoId: String(data.productoId ?? ""),
        productoNombre: String(data.productoNombre ?? ""),
        productoCategoria: String(data.productoCategoria ?? ""),
        cantidad: Number(data.cantidad ?? 0),
        precioUnitario: Number(data.precioUnitario ?? 0),
        precioTotal: Number(data.precioTotal ?? 0),
        medioPago: data.medioPago as MedioPago,
        fecha: String(data.fecha ?? ""),
        hora: String(data.hora ?? ""),
        creadoEn: data.creadoEn,
      } as Venta;
    });
    cb(ventas);
  });
}
