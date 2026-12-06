import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "./firebase";

export interface MetricaProducto {
  id: string;
  nombre: string;
  categoria: string;
  stock: number;
  vistas: number;
  clicks: number;
  favoritos: number;
  enCarrito: number;
  ventas: number;
  ingresosTotales: number;
}

/** Cuenta cuántos usuarios tienen un producto en favoritos (agregado global). */
export async function contarFavoritosProducto(productoId: string): Promise<number> {
  try {
    const coleccionFavoritos = collection(db, "favoritos");
    const snap = await getDocs(coleccionFavoritos);
    let total = 0;
    for (const docUsuario of snap.docs) {
      const itemsRef = collection(db, "favoritos", docUsuario.id, "items");
      const itemsSnap = await getDocs(query(itemsRef, where(productoId, "==", true)));
      // where sobre el id del documento dentro de la subcolección no es directo;
      // recorremos los items y comparamos el id del documento.
      itemsSnap.docs.forEach((d) => {
        if (d.id === productoId) total += 1;
      });
    }
    return total;
  } catch {
    return 0;
  }
}

/** Cuenta cuántos usuarios tienen un producto en carrito (agregado global). */
export async function contarCarritoProducto(productoId: string): Promise<number> {
  try {
    const coleccionCarrito = collection(db, "carrito");
    const snap = await getDocs(coleccionCarrito);
    let total = 0;
    for (const docUsuario of snap.docs) {
      const itemsRef = collection(db, "carrito", docUsuario.id, "items");
      const itemsSnap = await getDocs(query(itemsRef, where(productoId, "==", true)));
      itemsSnap.docs.forEach((d) => {
        if (d.id === productoId) total += 1;
      });
    }
    return total;
  } catch {
    return 0;
  }
}

/** Suscribe a cambios de métricas globales de un producto. */
export function suscribirMetricaGlobalProducto(
  productoId: string,
  cb: (favoritos: number, enCarrito: number) => void,
): () => void {
  // Refresco cada 30s: no usamos onSnapshot en subcolecciones dinámicas por simplicidad.
  const intervalo = setInterval(async () => {
    const [favoritos, enCarrito] = await Promise.all([
      contarFavoritosProducto(productoId),
      contarCarritoProducto(productoId),
    ]);
    cb(favoritos, enCarrito);
  }, 30000);

  // Ejecutar una vez al montar
  (async () => {
    const [favoritos, enCarrito] = await Promise.all([
      contarFavoritosProducto(productoId),
      contarCarritoProducto(productoId),
    ]);
    cb(favoritos, enCarrito);
  })();

  return () => clearInterval(intervalo);
}
