import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import type { MaterialGrupo, Ocasion, Producto } from "../../types";

type DocProducto = Record<string, unknown> & { id: string };

function mapearProducto(p: DocProducto): Producto {
  return {
    id: p.id,
    slug: (p.slug as string) || undefined,
    nombre: String(p.nombre ?? ""),
    categoria: p.categoria as Producto["categoria"],
    precio: Number(p.precio ?? 0),
    material: String(p.material ?? ""),
    descripcion: String(p.descripcion ?? ""),
    imagen: String(p.imagen ?? ""),
    stock: Number(p.stock ?? 0),
    materialGrupo: p.materialGrupo as MaterialGrupo | undefined,
    ocasion: p.ocasion as Ocasion[] | undefined,
    nuevo: Boolean(p.nuevo),
    favorito: Boolean(p.favorito),
  };
}

export function suscribirProductos(cb: (productos: Producto[]) => void): () => void {
  const q = query(collection(db, "productos"), where("activo", "==", true));
  return onSnapshot(q, (snap) => {
    const productos = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as DocProducto)
      .filter((p) => p.activo !== false)
      .map(mapearProducto);
    cb(productos);
  });
}

export async function guardarProducto(producto: Producto): Promise<void> {
  await setDoc(
    doc(db, "productos", producto.id),
    { ...producto, activo: true, actualizadoEn: serverTimestamp() },
    { merge: true },
  );
}

export async function eliminarProducto(id: string): Promise<void> {
  await updateDoc(doc(db, "productos", id), { activo: false });
}

export async function borrarProducto(id: string): Promise<void> {
  await deleteDoc(doc(db, "productos", id));
}
