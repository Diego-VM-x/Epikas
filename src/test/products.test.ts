import { describe, expect, it } from "vitest";
import {
  getAllProducts,
  getAllSlugs,
  getFeaturedProducts,
  getProductBySlug,
  getProductsByCategory,
  getRelatedProducts,
} from "../lib/products";

describe("capa de productos (src/lib/products.ts)", () => {
  it("getAllProducts devuelve los 6 ejemplos marcados como esEjemplo", () => {
    const productos = getAllProducts();
    expect(productos).toHaveLength(6);
    expect(productos.every((p) => p.esEjemplo === true)).toBe(true);
  });

  it("getProductBySlug encuentra el rosario de cuentas y acero", () => {
    const producto = getProductBySlug("rosario-cuentas-acero");
    expect(producto?.nombre).toMatch(/rosario de cuentas y acero/i);
    expect(producto?.imagenes).toHaveLength(3);
  });

  it("getProductsByCategory acepta categorías y ocasiones", () => {
    expect(getProductsByCategory("rosarios")).toHaveLength(1);
    expect(getProductsByCategory("boda").length).toBeGreaterThanOrEqual(2);
    expect(getProductsByCategory("todos")).toHaveLength(6);
  });

  it("getFeaturedProducts devuelve las piezas destacadas y respeta el límite", () => {
    const destacadas = getFeaturedProducts(3);
    expect(destacadas).toHaveLength(3);
    expect(destacadas.every((p) => p.destacado || p.favorito)).toBe(true);
  });

  it("getRelatedProducts excluye la pieza actual y no repite", () => {
    const relacionados = getRelatedProducts("rosario-cuentas-acero", 4);
    expect(relacionados).toHaveLength(4);
    expect(relacionados.some((p) => p.slug === "rosario-cuentas-acero")).toBe(false);
    expect(new Set(relacionados.map((p) => p.id)).size).toBe(4);
  });

  it("getAllSlugs devuelve los slugs públicos", () => {
    expect(getAllSlugs()).toContain("medalla-comunion-acero");
    expect(getAllSlugs()).toHaveLength(6);
  });
});
