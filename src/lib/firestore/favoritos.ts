import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";

export function suscribirFavoritos(uid: string, cb: (ids: string[]) => void): () => void {
  return onSnapshot(collection(db, "favoritos", uid, "items"), (snap) => {
    cb(snap.docs.map((d) => d.id));
  });
}

export async function toggleFavorito(uid: string, productoId: string): Promise<void> {
  const ref = doc(db, "favoritos", uid, "items", productoId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await deleteDoc(ref);
    try {
      const metricaRef = doc(db, "metricas", productoId);
      const mSnap = await getDoc(metricaRef);
      if (mSnap.exists()) {
        const favActual = Number((mSnap.data() as Record<string, unknown>).favoritos ?? 0);
        await updateDoc(metricaRef, {
          favoritos: Math.max(0, favActual - 1),
          actualizadoEn: serverTimestamp(),
        });
      } else {
        await setDoc(metricaRef, {
          vistas: 0,
          clicks: 0,
          favoritos: 0,
          enCarrito: 0,
          ventas: 0,
          ingresosTotales: 0,
          stock: 0,
          actualizadoEn: serverTimestamp(),
        });
      }
    } catch {
      // No romper la UI si falla la métrica
    }
  } else {
    await setDoc(ref, { creadoEn: serverTimestamp() });
    try {
      const metricaRef = doc(db, "metricas", productoId);
      const mSnap = await getDoc(metricaRef);
      if (mSnap.exists()) {
        const favActual = Number((mSnap.data() as Record<string, unknown>).favoritos ?? 0);
        await updateDoc(metricaRef, {
          favoritos: favActual + 1,
          actualizadoEn: serverTimestamp(),
        });
      } else {
        await setDoc(metricaRef, {
          vistas: 0,
          clicks: 0,
          favoritos: 1,
          enCarrito: 0,
          ventas: 0,
          ingresosTotales: 0,
          stock: 0,
          actualizadoEn: serverTimestamp(),
        });
      }
    } catch {
      // No romper la UI si falla la métrica
    }
  }
}
