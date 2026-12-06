import { doc, getDoc, updateDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

/** Aumenta o disminuye el stock de un producto. Devuelve el stock resultante. */
export async function ajustarStock(
  productoId: string,
  cantidad: number, // positivo para sumar, negativo para restar
): Promise<{ ok: true; stock: number } | { ok: false; error: string }> {
  try {
    const ref = doc(db, "productos", productoId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { ok: false, error: "Producto no encontrado" };
    }

    const stockActual = Number((snap.data() as Record<string, unknown>).stock ?? 0);
    const nuevoStock = Math.max(0, stockActual + cantidad);

    await updateDoc(ref, {
      stock: nuevoStock,
      actualizadoEn: serverTimestamp(),
    });

    // Sincronizar stock en métricas
    const metricaRef = doc(db, "metricas", productoId);
    const metricaSnap = await getDoc(metricaRef);
    if (!metricaSnap.exists()) {
      await setDoc(metricaRef, {
        vistas: 0,
        clicks: 0,
        favoritos: 0,
        enCarrito: 0,
        ventas: 0,
        ingresosTotales: 0,
        stock: nuevoStock,
        actualizadoEn: serverTimestamp(),
      });
    } else {
      await updateDoc(metricaRef, {
        stock: nuevoStock,
        actualizadoEn: serverTimestamp(),
      });
    }

    return { ok: true, stock: nuevoStock };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Error al ajustar el stock",
    };
  }
}
