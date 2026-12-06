import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { incrementarMetrica, incrementarMetricaUsuario } from "../metricas";

export function suscribirFavoritos(uid: string, cb: (ids: string[]) => void): () => void {
  return onSnapshot(collection(db, "favoritos", uid, "items"), (snap) => {
    cb(snap.docs.map((d) => d.id));
  });
}

/**
 * Añade o quita un favorito. El contador vive en `metricas/{productoId}` y solo
 * el servidor lo escribe (Admin SDK), por eso se usan los endpoints /api/metricas*.
 */
export async function toggleFavorito(uid: string, productoId: string): Promise<void> {
  const ref = doc(db, "favoritos", uid, "items", productoId);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    await deleteDoc(ref);
    void incrementarMetrica(productoId, "favoritos", -1);
    void incrementarMetricaUsuario(uid, productoId, "favoritos", -1);
    return;
  }

  await setDoc(ref, { creadoEn: serverTimestamp() });
  void incrementarMetrica(productoId, "favoritos");
  void incrementarMetricaUsuario(uid, productoId, "favoritos");
}
