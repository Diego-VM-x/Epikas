import { auth } from "./firebase";
import type { Producto } from "../types";

type ValoracionBase = NonNullable<Producto["valoraciones"]>[number];

/** Valoración devuelta por /api/valoraciones, compatible con Producto.valoraciones. */
export interface ValoracionRemota extends ValoracionBase {
  id: string;
  productoId: string;
  uid: string;
  comentario: string;
  fecha: string;
}

function mapear(raw: unknown): ValoracionRemota | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  const id = typeof d.id === "string" ? d.id : "";
  if (!id) return null;
  const estrellas = Number(d.estrellas);
  return {
    id,
    productoId: typeof d.productoId === "string" ? d.productoId : "",
    uid: typeof d.uid === "string" ? d.uid : "",
    autor: typeof d.autor === "string" ? d.autor : "",
    estrellas: Number.isFinite(estrellas) ? estrellas : 0,
    comentario: typeof d.comentario === "string" ? d.comentario : "",
    fecha: typeof d.fecha === "string" ? d.fecha : "",
  };
}

/** Lectura pública de las valoraciones de una pieza. Devuelve [] si falla. */
export async function listarValoraciones(productoId: string): Promise<ValoracionRemota[]> {
  try {
    const respuesta = await fetch(`/api/valoraciones?producto=${encodeURIComponent(productoId)}`);
    if (!respuesta.ok) return [];
    const data = (await respuesta.json()) as { valoraciones?: unknown };
    if (!Array.isArray(data.valoraciones)) return [];
    return data.valoraciones.map(mapear).filter((v): v is ValoracionRemota => v !== null);
  } catch {
    return [];
  }
}

/** Lista todas las valoraciones (catálogo). Devuelve [] si falla. */
export async function listarTodasValoraciones(): Promise<ValoracionRemota[]> {
  try {
    const respuesta = await fetch("/api/valoraciones");
    if (!respuesta.ok) return [];
    const data = (await respuesta.json()) as { valoraciones?: unknown };
    if (!Array.isArray(data.valoraciones)) return [];
    return data.valoraciones.map(mapear).filter((v): v is ValoracionRemota => v !== null);
  } catch {
    return [];
  }
}

/** Elimina la valoración del usuario autenticado. */
export async function eliminarValoracion(productoId: string): Promise<void> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Inicia sesión para valorar");

  const respuesta = await fetch("/api/valoraciones", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ productoId }),
  });
  if (!respuesta.ok) {
    const data = (await respuesta.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "No se pudo eliminar la valoración");
  }
}

/** Publica una valoración; requiere sesión iniciada y lanza el error de la API. */
export async function guardarValoracion(
  productoId: string,
  datos: { autor: string; estrellas: number; comentario?: string },
): Promise<ValoracionRemota> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Inicia sesión para valorar");

  const respuesta = await fetch("/api/valoraciones", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ productoId, ...datos }),
  });

  const data = (await respuesta.json().catch(() => ({}))) as {
    error?: string;
  } & Record<string, unknown>;
  if (!respuesta.ok) {
    throw new Error(
      typeof data.error === "string" ? data.error : "No se pudo guardar la valoración",
    );
  }

  const valoracion = mapear(data);
  if (!valoracion) throw new Error("No se pudo guardar la valoración");
  return valoracion;
}
