import { describe, expect, it } from "vitest";
import {
  getAllProducts,
  getAllSlugs,
  getFeaturedProducts,
  getProductBySlug,
  getProductsByCategory,
  getRelatedProducts,
  esProductoDeEjemplo,
} from "../lib/products";

describe("capa de productos (src/lib/products.ts)", () => {
  it("getAllProducts devuelve vacío mientras no haya productos en Firestore", () => {
    const productos = getAllProducts();
    expect(productos).toHaveLength(0);
  });

  it("getProductBySlug devuelve undefined sin productos publicados", () => {
    expect(getProductBySlug("rosario-cuentas-acero")).toBeUndefined();
  });

  it("getProductsByCategory devuelve vacío sin productos publicados", () => {
    expect(getProductsByCategory("rosarios")).toHaveLength(0);
    expect(getProductsByCategory("boda")).toHaveLength(0);
    expect(getProductsByCategory("todos")).toHaveLength(0);
  });

  it("getFeaturedProducts devuelve vacío sin productos publicados", () => {
    const destacadas = getFeaturedProducts(3);
    expect(destacadas).toHaveLength(0);
  });

  it("getRelatedProducts devuelve vacío sin productos publicados", () => {
    const relacionados = getRelatedProducts("rosario-cuentas-acero", 4);
    expect(relacionados).toHaveLength(0);
  });

  it("getAllSlugs devuelve vacío sin productos publicados", () => {
    expect(getAllSlugs()).toHaveLength(0);
  });

  it("esProductoDeEjemplo devuelve false sin ejemplos precargados", () => {
    expect(esProductoDeEjemplo("rosario-cuentas-acero")).toBe(false);
  });
});
