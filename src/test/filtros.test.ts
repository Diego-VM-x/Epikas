import { describe, expect, it } from "vitest";
import {
  cantidadValida,
  coincideFiltros,
  inferirOcasion,
  normalizarMaterialGrupo,
} from "../lib/filtros";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Baño de oro 18k · cuentas de cristal",
  descripcion: "Ideal para primera comunión.",
  imagen: "https://example.com/rosario.webp",
  stock: 6,
};

describe("filtros del catálogo", () => {
  it("normaliza el material a un grupo conocido", () => {
    expect(normalizarMaterialGrupo("Plata .925 bañada en oro")).toBe("plata-925");
    expect(normalizarMaterialGrupo("Bronce bañado en oro · acabado antiguo")).toBe("oro-18k");
    expect(normalizarMaterialGrupo("Madera de olivo")).toBe("olivo");
    expect(normalizarMaterialGrupo("Perlas de río")).toBe("perlas");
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
