import { collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { PageSection } from "../../types";

export type ConfigColeccion = "site_config" | "portada_config";

export async function leerConfig<T>(coleccion: ConfigColeccion): Promise<T | null> {
  const snap = await getDoc(doc(db, coleccion, "main"));
  return snap.exists() ? (snap.data() as T) : null;
}

export async function guardarConfig(
  coleccion: ConfigColeccion,
  datos: Record<string, unknown>,
): Promise<void> {
  await setDoc(
    doc(db, coleccion, "main"),
    { ...datos, actualizadoEn: serverTimestamp() },
    { merge: true },
  );
}

export function suscribirSecciones(cb: (secciones: PageSection[]) => void): () => void {
  return onSnapshot(collection(db, "page_sections"), (snap) => {
    const secciones = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as PageSection)
      .filter((s) => s.is_active)
      .sort((a, b) => a.order_index - b.order_index);
    cb(secciones);
  });
}

export async function guardarSecciones(secciones: PageSection[]): Promise<void> {
  await Promise.all(
    secciones.map((s) =>
      setDoc(
        doc(db, "page_sections", s.id),
        { ...s, actualizadoEn: serverTimestamp() },
        { merge: true },
      ),
    ),
  );
}
