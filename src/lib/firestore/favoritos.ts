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
  } else {
    await setDoc(ref, { creadoEn: serverTimestamp() });
  }
}
