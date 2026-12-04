import type { Categoria, Producto } from "../types";
import {
  getAllProducts,
  getProductBySlug,
  getProductsByCategory,
  getRelatedProducts,
} from "./products";

export { slugDe } from "./products";

/** Catálogo local de ejemplo, usado mientras Firestore no tenga piezas publicadas. */
export function getProductosLocales(): Producto[] {
  return getAllProducts();
}

export function getProductoLocal(slug: string): Producto | undefined {
  return getProductBySlug(slug);
}

export function getProductosPorCategoria(categoria: Categoria): Producto[] {
  return getProductsByCategory(categoria);
}

export function getProductosRelacionados(slug: string, limite = 4): Producto[] {
  return getRelatedProducts(slug, limite);
}
