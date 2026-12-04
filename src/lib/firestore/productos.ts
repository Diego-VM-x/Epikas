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

/** Normaliza la galería: solo URLs de texto, sin huecos. */
function imagenesDelDocumento(p: DocProducto): string[] | undefined {
  if (!Array.isArray(p.imagenes)) return undefined;
  const urls = p.imagenes.filter((url): url is string => typeof url === "string" && url.length > 0);
  return urls.length ? urls : undefined;
}

/** Normaliza las valoraciones descartando entradas incompletas. */
function valoracionesDelDocumento(p: DocProducto): Producto["valoraciones"] {
  if (!Array.isArray(p.valoraciones)) return undefined;
  const valoraciones = p.valoraciones
    .filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
    .map((v) => ({
      autor: String(v.autor ?? ""),
      estrellas: Math.min(5, Math.max(1, Number(v.estrellas) || 1)),
      comentario: typeof v.comentario === "string" ? v.comentario : undefined,
      fecha: typeof v.fecha === "string" ? v.fecha : undefined,
    }));
  return valoraciones.length ? valoraciones : undefined;
}

export function mapearProducto(p: DocProducto): Producto {
  return {
    id: p.id,
    slug: (p.slug as string) || undefined,
    nombre: String(p.nombre ?? ""),
    categoria: p.categoria as Producto["categoria"],
    precio: Number(p.precio ?? 0),
    material: String(p.material ?? ""),
    descripcion: String(p.descripcion ?? ""),
    imagen: String(p.imagen ?? ""),
    imagenes: imagenesDelDocumento(p),
    imagen_fit: p.imagen_fit === "cover" ? "cover" : "contain",
    valoraciones: valoracionesDelDocumento(p),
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
  const datos: Record<string, unknown> = {
    ...producto,
    imagenes: producto.imagenes?.filter(Boolean) ?? [],
    valoraciones: producto.valoraciones ?? [],
    activo: true,
    actualizadoEn: serverTimestamp(),
  };
  // Firestore rechaza los campos con valor `undefined`: se omiten en el merge.
  for (const clave of Object.keys(datos)) {
    if (datos[clave] === undefined) delete datos[clave];
  }
  await setDoc(doc(db, "productos", producto.id), datos, { merge: true });
}

export async function eliminarProducto(id: string): Promise<void> {
  await updateDoc(doc(db, "productos", id), { activo: false });
}

export async function borrarProducto(id: string): Promise<void> {
  await deleteDoc(doc(db, "productos", id));
}
