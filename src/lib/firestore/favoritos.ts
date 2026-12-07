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

export function suscribirFavoritos(
  uid: string,
  cb: (ids: string[]) => void,
  onError?: (error: Error) => void,
): () => void {
  return onSnapshot(
    collection(db, "favoritos", uid, "items"),
    (snap) => cb(snap.docs.map((d) => d.id)),
    (error) => {
      // Sin este callback, un fallo de permisos queda invisible para la UI.
      console.warn("No se pudo escuchar los favoritos:", error.code);
      onError?.(error);
    },
  );
}

/**
 * Escribe el estado deseado de un favorito sin leerlo antes. La UI es optimista:
 * si Firestore falla (por ejemplo, reglas no desplegadas), el favorito local se
 * conserva y el error solo se registra. El contador vive en `metricas/{productoId}`
 * y solo el servidor lo escribe (Admin SDK), por eso se usan /api/metricas*.
 */
export async function escribirFavorito(
  uid: string,
  productoId: string,
  activo: boolean,
): Promise<void> {
  const ref = doc(db, "favoritos", uid, "items", productoId);
  const snap = await getDoc(ref);
  const yaExiste = snap.exists();

  // Repetir la misma orden (reintentos, dos pestañas) no debe volver a contar.
  if (activo === yaExiste) return;

  if (activo) {
    await setDoc(ref, { creadoEn: serverTimestamp() }, { merge: true });
  } else {
    await deleteDoc(ref);
  }

  const delta = activo ? 1 : -1;
  // La métrica nunca bloquea el favorito.
  try {
    await incrementarMetrica(productoId, "favoritos", delta);
  } catch {
    /* ignore */
  }
  try {
    await incrementarMetricaUsuario(uid, productoId, "favoritos", delta);
  } catch {
    /* ignore */
  }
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
    // La métrica solo se escribe desde el servidor (Admin SDK); si falla, no bloquea el favorito.
    try {
      await incrementarMetrica(productoId, "favoritos", -1);
    } catch {
      /* ignore */
    }
    try {
      await incrementarMetricaUsuario(uid, productoId, "favoritos", -1);
    } catch {
      /* ignore */
    }
    return;
  }

  await setDoc(ref, { creadoEn: serverTimestamp() });
  try {
    await incrementarMetrica(productoId, "favoritos");
  } catch {
    /* ignore */
  }
  try {
    await incrementarMetricaUsuario(uid, productoId, "favoritos");
  } catch {
    /* ignore */
  }
}
