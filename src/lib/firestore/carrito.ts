import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Producto } from "../../types";

export interface ItemCarritoFirestore {
  productoId: string;
  producto: Producto;
  cantidad: number;
}

export function suscribirCarrito(
  uid: string,
  cb: (items: ItemCarritoFirestore[]) => void,
): () => void {
  return onSnapshot(collection(db, "carrito", uid, "items"), (snap) => {
    cb(
      snap.docs.map((d) => ({
        productoId: d.id,
        ...(d.data() as Omit<ItemCarritoFirestore, "productoId">),
      })),
    );
  });
}

export async function upsertCarrito(
  uid: string,
  productoId: string,
  cantidad: number,
  producto: Producto,
): Promise<void> {
  const ref = doc(db, "carrito", uid, "items", productoId);
  if (cantidad <= 0) {
    await deleteDoc(ref);
    return;
  }
  await setDoc(ref, { producto, cantidad, actualizadoEn: serverTimestamp() }, { merge: true });
}
