import { SEMILLA } from "../data/seed";
import type { Categoria, Producto } from "../types";

/** Slug público de una pieza (compatibilidad con documentos sin `slug`). */
export function slugDe(producto: Producto): string {
  return producto.slug || producto.id;
}

/** Catálogo local de ejemplo, usado mientras Firestore no tenga piezas publicadas. */
export function getProductosLocales(): Producto[] {
  return SEMILLA;
}

export function getProductoLocal(slug: string): Producto | undefined {
  return SEMILLA.find((p) => slugDe(p) === slug);
}

export function getProductosPorCategoria(categoria: Categoria): Producto[] {
  return SEMILLA.filter((p) => p.categoria === categoria);
}

export function getProductosRelacionados(slug: string, limite = 4): Producto[] {
  const actual = getProductoLocal(slug);
  if (!actual) return SEMILLA.slice(0, limite);
  return SEMILLA.filter((p) => slugDe(p) !== slug && p.categoria === actual.categoria).slice(
    0,
    limite,
  );
}
