import type { Producto } from "../types";

export type TipoOrden =
  "nuevos" | "precio-asc" | "precio-desc" | "nombre-asc" | "nombre-desc" | "valoracion-desc";

export type Calificaciones = Record<string, { promedio: number; cantidad: number }>;

/** Slug determinista y apto para URL, con soporte para acentos y la ñ. */
export function generarSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const OPCIONES_ORDEN: { id: TipoOrden; label: string }[] = [
  { id: "nuevos", label: "Nuevos primero" },
  { id: "precio-asc", label: "Menor precio" },
  { id: "precio-desc", label: "Mayor precio" },
  { id: "nombre-asc", label: "A → Z" },
  { id: "nombre-desc", label: "Z → A" },
  { id: "valoracion-desc", label: "Mejor valoradas" },
];

export function ordenarProductos(
  lista: Producto[],
  tipo: TipoOrden,
  calificaciones: Calificaciones = {},
): Producto[] {
  return [...lista].sort((a, b) => {
    switch (tipo) {
      case "nuevos":
        return Number(Boolean(b.nuevo)) - Number(Boolean(a.nuevo));
      case "precio-asc":
        return a.precio - b.precio;
      case "precio-desc":
        return b.precio - a.precio;
      case "nombre-asc":
        return a.nombre.localeCompare(b.nombre, "es");
      case "nombre-desc":
        return b.nombre.localeCompare(a.nombre, "es");
      case "valoracion-desc": {
        const aNota = calificaciones[a.id];
        const bNota = calificaciones[b.id];
        return (
          (bNota?.promedio ?? -1) - (aNota?.promedio ?? -1) ||
          (bNota?.cantidad ?? 0) - (aNota?.cantidad ?? 0)
        );
      }
    }
  });
}
