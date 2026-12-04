import { MATERIAL_GRUPOS, OCASIONES } from "../types";
import type { MaterialGrupo, Ocasion, Producto } from "../types";

/** Normaliza el texto libre de `material` a uno de los grupos del filtro. */
export function normalizarMaterialGrupo(material: string): MaterialGrupo | null {
  const texto = material.toLowerCase();
  // Materiales reales del taller: acero, cuentas y tela.
  if (texto.includes("acero") || texto.includes("inoxidable")) return "acero";
  if (texto.includes("cuenta") || texto.includes("mostacilla") || texto.includes("abalorio")) {
    return "cuentas";
  }
  if (
    texto.includes("tela") ||
    texto.includes("lino") ||
    texto.includes("algodón") ||
    texto.includes("algodon")
  ) {
    return "tela";
  }
  return null;
}

/** Infiere la ocasión a partir de la descripción; por defecto, devoción. */
export function inferirOcasion(descripcion: string): Ocasion[] {
  const texto = descripcion.toLowerCase();
  if (/bautiz/.test(texto)) return ["bautizo"];
  if (/comuni[oó]n/.test(texto)) return ["comunion"];
  if (/confirmaci[oó]n/.test(texto)) return ["confirmacion"];
  if (/bodas?|matrimonio|aniversario/.test(texto)) return ["boda"];
  return ["devocion"];
}

export interface FiltrosCatalogo {
  materialGrupo: MaterialGrupo | "todos";
  ocasion: Ocasion | "todos";
}

export function coincideFiltros(p: Producto, filtros: FiltrosCatalogo): boolean {
  const grupo = p.materialGrupo ?? normalizarMaterialGrupo(p.material);
  const ocasiones = p.ocasion ?? inferirOcasion(p.descripcion);
  const material = MATERIAL_GRUPOS.some((m) => m.id === filtros.materialGrupo)
    ? filtros.materialGrupo
    : "todos";
  const ocasion = OCASIONES.some((o) => o.id === filtros.ocasion) ? filtros.ocasion : "todos";
  const porMaterial = material === "todos" || grupo === material;
  const porOcasion = ocasion === "todos" || ocasiones.includes(ocasion);
  return porMaterial && porOcasion;
}

export function estaDisponible(p: Producto): boolean {
  return p.stock > 0;
}

export function cantidadValida(cantidad: number, stock: number): number {
  return Math.max(1, Math.min(cantidad, Math.max(1, stock)));
}
