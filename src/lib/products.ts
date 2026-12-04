import type { Categoria, Ocasion, Producto } from "../types";
import rosarioCristal from "../data/products/rosario-cristal-swarovski.json";
import medallaComunion from "../data/products/medalla-comunion-plata.json";
import mantaBautizo from "../data/products/manta-bautizo-bordada.json";
import lazoSeda from "../data/products/lazo-ceremonial-seda.json";
import arrasPlata from "../data/products/arras-monedas-plata.json";
import cofreMadera from "../data/products/cofre-recuerdos-madera.json";

/**
 * Catálogo local de ejemplo. Es la fuente de verdad mientras Firestore no
 * tenga piezas publicadas. Todas las piezas llevan `esEjemplo: true` y se
 * pueden borrar sin tocar el código (ver docs/qa-final.md).
 */
/** Slug público de una pieza (compatibilidad con documentos sin `slug`). */
export function slugDe(producto: Producto): string {
  return producto.slug || producto.id;
}

const EJEMPLOS = [
  rosarioCristal,
  medallaComunion,
  mantaBautizo,
  lazoSeda,
  arrasPlata,
  cofreMadera,
] as unknown as Producto[];

/** Todas las piezas del catálogo local (6 ejemplos). */
export function getAllProducts(): Producto[] {
  return [...EJEMPLOS];
}

/** Busca por slug público (admite también el id como respaldo). */
export function getProductBySlug(slug: string): Producto | undefined {
  return EJEMPLOS.find((p) => slugDe(p) === slug || p.id === slug);
}

/**
 * Piezas destacadas para la home. Se ordenan por `destacado` y luego por
 * `favorito`, manteniendo el orden del catálogo como desempate.
 */
export function getFeaturedProducts(limit = 4): Producto[] {
  const destacadas = EJEMPLOS.filter((p) => p.destacado || p.favorito);
  return (destacadas.length ? destacadas : EJEMPLOS).slice(0, Math.max(0, limit));
}

/** Acepta tanto una categoría de producto como una ocasión (bautizo, boda...). */
export function getProductsByCategory(cat: Categoria | Ocasion | "todos"): Producto[] {
  if (cat === "todos") return getAllProducts();
  const porCategoria = EJEMPLOS.filter((p) => p.categoria === cat);
  if (porCategoria.length) return porCategoria;
  return EJEMPLOS.filter((p) => (p.ocasion ?? []).includes(cat as Ocasion));
}

/** Misma categoría primero, luego misma ocasión; completa con el resto. */
export function getRelatedProducts(slug: string, limit = 4): Producto[] {
  const actual = getProductBySlug(slug);
  const resto = EJEMPLOS.filter((p) => slugDe(p) !== slug && p.id !== slug);
  if (!actual) return resto.slice(0, Math.max(0, limit));
  const mismaCategoria = resto.filter((p) => p.categoria === actual.categoria);
  const mismaOcasion = resto.filter(
    (p) =>
      p.categoria !== actual.categoria &&
      (p.ocasion ?? []).some((o) => (actual.ocasion ?? []).includes(o)),
  );
  const usados = new Set([...mismaCategoria, ...mismaOcasion].map((p) => p.id));
  const relleno = resto.filter((p) => !usados.has(p.id));
  return [...mismaCategoria, ...mismaOcasion, ...relleno].slice(0, Math.max(0, limit));
}

/** Slugs públicos de todas las piezas (para sitemap y generateStaticParams). */
export function getAllSlugs(): string[] {
  return EJEMPLOS.map((p) => slugDe(p));
}

/** Indica si el slug pertenece a una pieza de ejemplo borrable. */
export function esProductoDeEjemplo(slug: string): boolean {
  return Boolean(getProductBySlug(slug)?.esEjemplo);
}
