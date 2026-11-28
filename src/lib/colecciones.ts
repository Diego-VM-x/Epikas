import type { Categoria } from "../types";
import { SEMILLA } from "../data/seed";

export interface ColeccionConfig {
  id: Categoria;
  tipo_prenda: Categoria;
  nombre: string;
  subtitulo: string;
  descripcion: string;
  imagen: string;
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
    subtitulo: "Cristal Checo & Oro",
    descripcion:
      "Rosarios de cinco misterios con cuentas de cristal facetado y acabados dorados, pensados para la oración diaria.",
    imagen: SEMILLA[0].imagen,
  },
  {
    id: "medallas",
    tipo_prenda: "medallas",
    nombre: "Medallas Sacras",
    subtitulo: "Milagrosa y San Benito",
    descripcion:
      "Medallas devocionales en relieve fino, listas para llevar cerca del corazón o regalar en un sacramento.",
    imagen: SEMILLA[1].imagen,
  },
  {
    id: "anillos",
    tipo_prenda: "anillos",
    nombre: "Plata .925 Fina",
    subtitulo: "Anillos y Cruces",
    descripcion:
      "Anillos y cruces en plata .925 con grabados hechos a mano, discretos y elegantes para todos los días.",
    imagen: SEMILLA[2].imagen,
  },
  {
    id: "pulseras",
    tipo_prenda: "pulseras",
    nombre: "Perlas de Río",
    subtitulo: "Nazaret & Comunión",
    descripcion:
      "Pulseras de perlas de río y detalles dorados que acompañan bautizos, comuniones y momentos de fe.",
    imagen: SEMILLA[3].imagen,
  },
  {
    id: "collares",
    tipo_prenda: "collares",
    nombre: "Collares de Fe",
    subtitulo: "Sagrado Corazón",
    descripcion:
      "Collares con crucifijos y advocaciones clásicas, creados para llevar la fe como una joya cotidiana.",
    imagen: SEMILLA[4].imagen,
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
    if (!guardada) return { ...defecto };
    return {
      id: defecto.id,
      tipo_prenda: categoriaValida(guardada.tipo_prenda) ? guardada.tipo_prenda : defecto.id,
      nombre: texto(guardada.nombre, defecto.nombre),
      subtitulo: texto(guardada.subtitulo, defecto.subtitulo),
      descripcion: texto(guardada.descripcion, defecto.descripcion),
      imagen: texto(guardada.imagen, defecto.imagen),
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
      nombre: texto(actual?.nombre, defecto.nombre),
      subtitulo: texto(actual?.subtitulo, defecto.subtitulo),
      descripcion: texto(actual?.descripcion, defecto.descripcion),
      imagen: texto(actual?.imagen, defecto.imagen),
    };
  });
}
