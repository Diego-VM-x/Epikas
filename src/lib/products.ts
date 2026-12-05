import type { Categoria, Ocasion, Producto } from "../types";

/** Slug público de una pieza (compatibilidad con documentos sin `slug`). */
export function slugDe(producto: Producto): string {
  return producto.slug || producto.id;
}

/** Todas las piezas del catálogo (viene de Firestore; vacío hasta que se publiquen). */
export function getAllProducts(): Producto[] {
  return [];
}

/** Busca por slug público (admite también el id como respaldo). */
export function getProductBySlug(slug: string): Producto | undefined {
  return undefined;
}

/** Piezas destacadas para la home. */
export function getFeaturedProducts(limit = 4): Producto[] {
  return [];
}

/**
 * Piezas de una categoría u ocasión. Devuelve vacío cuando no hay productos
 * publicados en Firestore.
 */
export function getProductsByCategory(cat: Categoria | Ocasion | "todos"): Producto[] {
  return [];
}

/**
 * Piezas relacionadas de la misma categoría. Sin relleno: si no hay otras
 * piezas de esa categoría, devuelve vacío.
 */
export function getRelatedProducts(slug: string, limit = 4): Producto[] {
  return [];
}

/** Slugs públicos de todas las piezas (para sitemap y generateStaticParams). */
export function getAllSlugs(): string[] {
  return [];
}

/** Indica si el slug pertenece a una pieza de ejemplo borrable. */
export function esProductoDeEjemplo(slug: string): boolean {
  return false;
}
