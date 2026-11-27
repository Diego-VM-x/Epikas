import type { MaterialGrupo, Ocasion, Producto } from "../types";

/** Normaliza el texto libre de `material` a uno de los grupos del filtro. */
export function normalizarMaterialGrupo(material: string): MaterialGrupo | null {
  const texto = material.toLowerCase();
  if (texto.includes("plata")) return "plata-925";
  if (texto.includes("olivo")) return "olivo";
  if (texto.includes("perla")) return "perlas";
  if (texto.includes("oro")) return "oro-18k";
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
  const porMaterial = filtros.materialGrupo === "todos" || grupo === filtros.materialGrupo;
  const porOcasion = filtros.ocasion === "todos" || ocasiones.includes(filtros.ocasion);
  return porMaterial && porOcasion;
}

export function estaDisponible(p: Producto): boolean {
  return p.stock > 0;
}
