import type { Categoria } from "../types";
import { SEMILLA } from "../data/seed";
import { urlImagen } from "../lib/galeria";

interface ColeccionesProps {
  onCategoria: (c: Categoria) => void;
  irA: (id: string) => void;
  config_data?: Record<string, unknown>;
}

const COLECCIONES: { id: Categoria; nombre: string; subtitulo: string; imagen: string }[] = [
  {
    id: "rosarios",
    nombre: "Rosarios de Gala",
    subtitulo: "Cristal Checo & Oro",
    imagen: SEMILLA[0].imagen,
  },
  {
    id: "medallas",
    nombre: "Medallas Sacras",
    subtitulo: "Milagrosa y San Benito",
    imagen: SEMILLA[1].imagen,
  },
  {
    id: "anillos",
    nombre: "Plata .925 Fina",
    subtitulo: "Anillos y Cruces",
    imagen: SEMILLA[2].imagen,
  },
  {
    id: "pulseras",
    nombre: "Perlas de Río",
    subtitulo: "Nazaret & Comunión",
    imagen: SEMILLA[3].imagen,
  },
  {
    id: "collares",
    nombre: "Collares de Fe",
    subtitulo: "Sagrado Corazón",
    imagen: SEMILLA[4].imagen,
  },
];

export default function Colecciones({ onCategoria, irA, config_data }: ColeccionesProps) {
  const eyebrow =
    typeof config_data?.eyebrow === "string" ? config_data.eyebrow : "Explora por Devoción y Tipo";
  const title =
    typeof config_data?.title === "string"
      ? config_data.title
      : "Colecciones Destacadas del Atelier";

  return (
    <section className="border-b border-oro-500/25 bg-gradient-to-b from-vino-950 to-vino-900 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:max-w-[1600px] 2xl:max-w-[1920px]">
        <div className="mb-6 text-center">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.3em] text-oro-400">
            {eyebrow}
          </span>
          <h3 className="mt-1 font-display text-xl tracking-wide text-white">{title}</h3>
        </div>

        {/* Circle Grid */}
        <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-3 sm:gap-6 lg:grid-cols-5 xl:gap-8">
          {COLECCIONES.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                onCategoria(c.id);
                irA("catalogo");
              }}
              className="group flex flex-col items-center rounded-lg border border-oro-500/15 bg-vino-900/40 p-2.5 text-center transition hover:border-oro-400/60 hover:bg-vino-900/80"
            >
              <div className="h-20 w-full overflow-hidden rounded-lg border border-oro-500/40 bg-vino-950 p-1 shadow-lg transition duration-300 group-hover:border-oro-400 sm:h-24">
                <img
                  src={urlImagen(c.imagen)}
                  alt={c.nombre}
                  className="h-full w-full rounded-md object-cover"
                  loading="lazy"
                />
              </div>
              <span className="mt-2.5 font-display text-xs font-semibold tracking-wide text-marfil-100 group-hover:text-oro-300">
                {c.nombre}
              </span>
              <span className="font-serif text-[10px] italic text-stone-400">{c.subtitulo}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
