import { describe, expect, it } from "vitest";
import {
  cantidadValida,
  coincideFiltros,
  inferirOcasion,
  normalizarMaterialGrupo,
} from "../lib/filtros";
import { MATERIAL_GRUPOS } from "../types";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Acero inoxidable · cuentas de piedra natural",
  descripcion: "Ideal para primera comunión.",
  imagen: "https://example.com/rosario.webp",
  stock: 6,
};

describe("filtros del catálogo", () => {
  it("usa grupos de material honestos, sin metales preciosos", () => {
    expect(MATERIAL_GRUPOS.map((m) => m.id)).toEqual([
      "acero-inoxidable",
      "piedras-naturales",
      "otro",
    ]);
    for (const grupo of MATERIAL_GRUPOS) {
      expect(grupo.label).not.toMatch(/oro|plata|perla|precioso/i);
    }
  });

  it("normaliza el material a un grupo conocido", () => {
    expect(normalizarMaterialGrupo("Acero inoxidable")).toBe("acero-inoxidable");
    expect(normalizarMaterialGrupo("cuentas de piedras naturales")).toBe("piedras-naturales");
  });

  it("devuelve null para un material desconocido sin ocultar la pieza", () => {
    expect(normalizarMaterialGrupo("material inventado")).toBeNull();
    expect(coincideFiltros(producto, { materialGrupo: "todos", ocasion: "todos" })).toBe(true);
  });

  it("un valor de filtro desconocido se trata como todos", () => {
    expect(
      coincideFiltros(producto, {
        materialGrupo: "inventado" as never,
        ocasion: "inventada" as never,
      }),
    ).toBe(true);
  });

  it("limita la cantidad al stock disponible", () => {
    expect(cantidadValida(10, 2)).toBe(2);
    expect(cantidadValida(3, 6)).toBe(3);
  });

  it("infiere la ocasión desde la descripción", () => {
    expect(inferirOcasion("ideal para primera comunión")).toContain("comunion");
    expect(inferirOcasion("un recordatorio diario")).toContain("devocion");
  });
});
