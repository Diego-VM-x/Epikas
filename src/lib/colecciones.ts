import type { Categoria } from "../types";
import { SEMILLA } from "../data/seed";

export interface ColeccionConfig {
  id: Categoria;
  tipo_prenda: Categoria;
  nombre: string;
  subtitulo: string;
  descripcion: string;
  imagen: string;
  /** Productos del carrusel de la historia de esta colección (máximo 12). */
  producto_ids: string[];
}

/** Tope de productos que el administrador puede elegir por historia. */
export const MAX_PRODUCTOS_HISTORIA = 12;
const MAX_PRODUCTOS_DEFAULT = 6;

/** Copy heredado que no debe volver a mostrarse (metales, lujo, bendiciones). */
const COPY_PROHIBIDO =
  /\b(lujo|alta joyería|joyería fina|joya|piedras preciosas|metales preciosos|inversión)\b|\b(oro|plata)(\s|\.)|\bbendecid|\bbendición|18\s*quilates|baño de oro/i;

function textoHonesto(valor: unknown, porDefecto: string): string {
  if (typeof valor !== "string") return porDefecto;
  const limpio = valor.replace(/\s+/g, " ").trim();
  if (!limpio || COPY_PROHIBIDO.test(limpio)) return porDefecto;
  return limpio;
}

/** Hasta seis ids de la categoría; si no hay ninguna, los tres primeros de SEMILLA. */
function idsPorDefecto(tipo: Categoria): string[] {
  const porCategoria = SEMILLA.filter((producto) => producto.categoria === tipo)
    .slice(0, MAX_PRODUCTOS_DEFAULT)
    .map((producto) => producto.id);
  return porCategoria.length > 0 ? porCategoria : SEMILLA.slice(0, 3).map((p) => p.id);
}

/** Orden en el que se muestran las colecciones en la portada. */
export const CATEGORIAS_COLECCION: Categoria[] = [
  "rosarios",
  "medallas",
  "anillos",
  "pulseras",
  "collares",
];

export const COLECCIONES_DEFAULT: ColeccionConfig[] = [
  {
    id: "rosarios",
    tipo_prenda: "rosarios",
    nombre: "Rosarios de Gala",
    subtitulo: "Piedras naturales y acero",
    descripcion:
      "Rosarios de cinco misterios ensartados a mano con piedras naturales y detalles de acero inoxidable, pensados para la oración diaria.",
    imagen: SEMILLA[0].imagen,
    producto_ids: idsPorDefecto("rosarios"),
  },
  {
    id: "medallas",
    tipo_prenda: "medallas",
    nombre: "Medallas de fe",
    subtitulo: "Devociones clásicas",
    descripcion:
      "Medallas devocionales en acero inoxidable, terminadas a mano para llevar cerca del corazón o regalar en un sacramento.",
    imagen: SEMILLA[1].imagen,
    producto_ids: idsPorDefecto("medallas"),
  },
  {
    id: "anillos",
    tipo_prenda: "anillos",
    nombre: "Anillos y cruces",
    subtitulo: "Acero inoxidable",
    descripcion:
      "Anillos y cruces de acero inoxidable con acabados hechos a mano, discretos y resistentes para todos los días.",
    imagen: SEMILLA[2].imagen,
    producto_ids: idsPorDefecto("anillos"),
  },
  {
    id: "pulseras",
    tipo_prenda: "pulseras",
    nombre: "Pulseras artesanales",
    subtitulo: "Piedras naturales",
    descripcion:
      "Pulseras de piedras naturales ensartadas a mano que acompañan bautizos, comuniones y momentos de fe.",
    imagen: SEMILLA[3].imagen,
    producto_ids: idsPorDefecto("pulseras"),
  },
  {
    id: "collares",
    tipo_prenda: "collares",
    nombre: "Collares de fe",
    subtitulo: "Sagrado Corazón",
    descripcion:
      "Collares con crucifijos y advocaciones clásicas, armados a mano con piedras naturales y acero inoxidable para el día a día.",
    imagen: SEMILLA[4].imagen,
    producto_ids: idsPorDefecto("collares"),
  },
];

const IDS_VALIDOS = new Set<string>(CATEGORIAS_COLECCION);

function categoriaValida(valor: unknown): valor is Categoria {
  return typeof valor === "string" && IDS_VALIDOS.has(valor);
}

function texto(valor: unknown, porDefecto: string): string {
  if (typeof valor !== "string") return porDefecto;
  const limpio = valor.replace(/\s+/g, " ").trim();
  return limpio.length > 0 ? limpio : porDefecto;
}

/**
 * Normaliza los ids de productos de una historia. Un arreglo guardado
 * explícitamente (incluso vacío) se respeta; si el campo falta o no es un
 * arreglo se conservan los ids por defecto.
 */
function idsProductos(valor: unknown, porDefecto: string[]): string[] {
  if (!Array.isArray(valor)) return [...porDefecto];

  const vistos = new Set<string>();
  const ids: string[] = [];
  for (const entrada of valor) {
    if (typeof entrada !== "string") continue;
    const id = entrada.trim();
    if (!id || vistos.has(id)) continue;
    vistos.add(id);
    ids.push(id);
    if (ids.length >= MAX_PRODUCTOS_HISTORIA) break;
  }
  return ids;
}

function esColeccionGuardada(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Mezcla las colecciones guardadas en `config_data.colecciones` sobre los valores
 * por defecto, por `id`. Ignora ids inválidos y conserva el valor por defecto
 * cuando un campo falta o queda vacío.
 */
export function leerColecciones(config_data?: Record<string, unknown>): ColeccionConfig[] {
  const guardadas = Array.isArray(config_data?.colecciones) ? config_data.colecciones : [];
  const porId = new Map<Categoria, Partial<Record<string, unknown>>>();

  for (const entrada of guardadas) {
    if (!esColeccionGuardada(entrada)) continue;
    const id = entrada.id;
    if (typeof id !== "string" || !IDS_VALIDOS.has(id)) continue;
    porId.set(id as Categoria, entrada);
  }

  return COLECCIONES_DEFAULT.map((defecto) => {
    const guardada = porId.get(defecto.id);
    if (!guardada) return { ...defecto, producto_ids: [...defecto.producto_ids] };
    return {
      id: defecto.id,
      tipo_prenda: categoriaValida(guardada.tipo_prenda) ? guardada.tipo_prenda : defecto.id,
      nombre: textoHonesto(guardada.nombre, defecto.nombre),
      subtitulo: textoHonesto(guardada.subtitulo, defecto.subtitulo),
      descripcion: textoHonesto(guardada.descripcion, defecto.descripcion),
      imagen: texto(guardada.imagen, defecto.imagen),
      producto_ids: idsProductos(guardada.producto_ids, defecto.producto_ids),
    };
  });
}

/** Versión lista para guardar en `config_data.colecciones`. */
export function serializarColecciones(lista: ColeccionConfig[]): ColeccionConfig[] {
  return CATEGORIAS_COLECCION.map((id) => {
    const defecto = COLECCIONES_DEFAULT.find((c) => c.id === id)!;
    const actual = lista.find((c) => c.id === id);
    const tipo = actual?.tipo_prenda;
    return {
      id,
      tipo_prenda: categoriaValida(tipo) ? tipo : id,
      nombre: textoHonesto(actual?.nombre, defecto.nombre),
      subtitulo: textoHonesto(actual?.subtitulo, defecto.subtitulo),
      descripcion: textoHonesto(actual?.descripcion, defecto.descripcion),
      imagen: texto(actual?.imagen, defecto.imagen),
      producto_ids: idsProductos(actual?.producto_ids, defecto.producto_ids),
    };
  });
}
