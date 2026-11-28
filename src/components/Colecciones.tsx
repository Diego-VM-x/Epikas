import { nombreCategoria, type Categoria } from "../types";
import { urlImagen } from "../lib/galeria";
import { leerColecciones } from "../lib/colecciones";
import ImagenSegura from "./ImagenSegura";
import Reveal from "./Reveal";

interface ColeccionesProps {
  onCategoria: (c: Categoria) => void;
  irA: (id: string) => void;
  config_data?: Record<string, unknown>;
}

export default function Colecciones({ onCategoria, irA, config_data }: ColeccionesProps) {
  const eyebrow =
    typeof config_data?.eyebrow === "string" ? config_data.eyebrow : "Explora por Devoción y Tipo";
  const title =
    typeof config_data?.title === "string"
      ? config_data.title
      : "Colecciones Destacadas del Atelier";
  const colecciones = leerColecciones(config_data);

  return (
    <section className="border-b border-oro-500/25 bg-gradient-to-b from-vino-950 to-vino-900 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:max-w-[1600px] 2xl:max-w-[1920px]">
        <Reveal>
          <div className="mb-6 text-center">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.3em] text-oro-400">
              {eyebrow}
            </span>
            <h3 className="mt-1 font-display text-xl tracking-wide text-white">{title}</h3>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-3 sm:gap-6 lg:grid-cols-5 xl:gap-8">
          {colecciones.map((c, i) => (
            <Reveal key={c.id} delay={i * 80}>
              <button
                onClick={() => {
                  onCategoria(c.tipo_prenda);
                  irA("catalogo");
                }}
                className="group flex h-full w-full flex-col items-center rounded-lg border border-oro-500/15 bg-vino-900/40 p-2.5 text-center transition-all duration-300 hover:-translate-y-1 hover:border-oro-400/60 hover:bg-vino-900/80 hover:shadow-xl hover:shadow-oro-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/60 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <div className="h-20 w-full overflow-hidden rounded-lg border border-oro-500/40 bg-vino-950 p-1 shadow-lg transition-colors duration-300 group-hover:border-oro-400 motion-reduce:transition-none sm:h-24">
                  <ImagenSegura
                    src={urlImagen(c.imagen)}
                    alt={c.nombre}
                    className="h-full w-full rounded-md object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                    loading="lazy"
                  />
                </div>
                <span className="mt-2.5 font-display text-xs font-semibold tracking-wide text-marfil-100 transition-colors duration-300 group-hover:text-oro-300 motion-reduce:transition-none">
                  {c.nombre}
                </span>
                <span className="font-serif text-[10px] italic text-stone-400">{c.subtitulo}</span>
                <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-oro-300/80">
                  {nombreCategoria(c.tipo_prenda)}
                </span>
                <span className="mt-1.5 line-clamp-2 font-serif text-[10px] leading-relaxed text-stone-400/90">
                  {c.descripcion}
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
