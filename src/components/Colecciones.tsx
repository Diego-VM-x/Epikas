import { useState } from "react";
import { usePageSections } from "../hooks/usePageSections";
import { enlaceWhatsApp, nombreCategoria, type Categoria, type Producto } from "../types";
import { mensajeEncargo } from "../lib/whatsappMensajes";
import { IconoWhatsApp } from "./icons";
import { EnlaceWhatsApp } from "./Botones";
import { urlImagen } from "../lib/galeria";
import { leerColecciones, type ColeccionConfig } from "../lib/colecciones";
import ImagenSegura from "./ImagenSegura";
import Reveal from "./Reveal";
import TextoEditable from "./TextoEditable";
import ColeccionesHistorias from "./ColeccionesHistorias";

interface ColeccionesProps {
  onCategoria?: (c: Categoria) => void;
  irA?: (id: string) => void;
  /** Catálogo completo: el administrador elige qué piezas aparecen en cada historia. */
  productos: Producto[];
  onVerProducto?: (p: Producto) => void;
  config_data?: Record<string, unknown>;
}

export default function Colecciones({
  productos = [],
  onVerProducto,
  config_data,
}: ColeccionesProps) {
  const { sections, updateSectionConfig } = usePageSections();
  const seccion = sections.find((s) => s.component_name === "Colecciones");
  const guardarCampo = async (clave: string, valor: string) => {
    if (!seccion) return;
    await updateSectionConfig(seccion.id, { ...(seccion.config_data ?? {}), [clave]: valor });
  };
  const texto = (clave: string, defecto: string) =>
    typeof config_data?.[clave] === "string" ? (config_data[clave] as string) : defecto;
  const [historia, setHistoria] = useState<ColeccionConfig | null>(null);
  const eyebrow = texto("eyebrow", "Explora por Devoción y Tipo");
  const title = texto("title", "Colecciones Destacadas del Atelier");
  const bannerEyebrow = texto("banner_eyebrow", "Encargos a medida");
  const bannerTitle = texto("banner_title", "¿Buscas algo distinto? Lo hacemos contigo.");
  const bannerSubtitle = texto(
    "banner_subtitle",
    "Cuéntanos la idea y te decimos qué se puede hacer.",
  );
  const colecciones = leerColecciones(config_data);

  return (
    <section
      id="colecciones"
      className="border-b border-oro-500/25 bg-gradient-to-b from-vino-950 to-vino-900 py-10 sm:py-12"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <div className="mb-6 text-center">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.3em] text-oro-400">
              <TextoEditable valor={eyebrow} onGuardar={(v) => guardarCampo("eyebrow", v)} />
            </span>
            <h2 className="mt-1 font-display text-xl tracking-wide text-white">
              <TextoEditable valor={title} onGuardar={(v) => guardarCampo("title", v)} />
            </h2>
          </div>
        </Reveal>

        {/* En móvil, una fila de destacadas deslizables; en escritorio, la rejilla de cinco columnas. */}
        <div
          data-testid="colecciones-grid"
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 text-center lg:grid lg:grid-cols-5 lg:gap-6 lg:overflow-visible lg:pb-0 xl:gap-8"
        >
          {colecciones.map((c, i) => {
            const sinPiezas = !productos.some((p) => p.categoria === c.tipo_prenda);
            return (
              <Reveal key={c.id} delay={i * 80} className="w-32 shrink-0 snap-start lg:w-auto">
                <button
                  onClick={() => setHistoria(c)}
                  className="group flex h-full w-full flex-col items-center rounded-lg border border-oro-500/15 bg-vino-900/40 p-2.5 text-center transition-all duration-300 hover:-translate-y-1 hover:border-oro-400/60 hover:bg-vino-900/80 hover:shadow-xl hover:shadow-oro-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/60 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none"
                >
                  <div className="relative h-20 w-full overflow-hidden rounded-lg border border-oro-400/55 bg-vino-950 p-1 shadow-lg ring-1 ring-oro-400/35 transition-colors duration-300 group-hover:border-oro-400 group-hover:ring-oro-400/60 motion-reduce:transition-none sm:h-24">
                    <ImagenSegura
                      src={urlImagen(c.imagen)}
                      alt={c.nombre}
                      className="h-full w-full rounded-md object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                      loading="lazy"
                    />
                    <span className="absolute bottom-1 left-1 flex items-center gap-1 rounded-sm border border-oro-400/40 bg-vino-950/85 px-1 py-0.5 text-[7px] font-semibold uppercase tracking-[0.1em] text-oro-200">
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 fill-current"
                      >
                        <path d="M8 5.5 18 12 8 18.5Z" />
                      </svg>
                      Ver colección
                    </span>
                  </div>
                  <span className="mt-2.5 font-display text-xs font-semibold tracking-wide text-marfil-100 transition-colors duration-300 group-hover:text-oro-300 motion-reduce:transition-none">
                    {c.nombre}
                  </span>
                  <span className="font-serif text-[10px] italic text-stone-400">
                    {c.subtitulo}
                  </span>
                  <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-oro-300/80">
                    {sinPiezas ? "Bajo encargo" : nombreCategoria(c.tipo_prenda)}
                  </span>
                  <span className="mt-1.5 line-clamp-2 font-serif text-[10px] leading-relaxed text-stone-400/90">
                    {c.descripcion}
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-8">
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-oro-400/30 bg-vino-950/70 px-6 py-6 text-center sm:flex-row sm:text-left">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-oro-400">
                <TextoEditable
                  valor={bannerEyebrow}
                  onGuardar={(v) => guardarCampo("banner_eyebrow", v)}
                />
              </p>
              <p className="mt-1 font-display text-lg text-white sm:text-xl">
                <TextoEditable
                  valor={bannerTitle}
                  onGuardar={(v) => guardarCampo("banner_title", v)}
                />
              </p>
              <p className="mt-1 text-xs text-stone-300">
                <TextoEditable
                  valor={bannerSubtitle}
                  onGuardar={(v) => guardarCampo("banner_subtitle", v)}
                />
              </p>
            </div>
            <EnlaceWhatsApp href={enlaceWhatsApp(mensajeEncargo())} className="shrink-0 px-5">
              <IconoWhatsApp className="h-4 w-4" />
              Escribir por WhatsApp
            </EnlaceWhatsApp>
          </div>
        </Reveal>
      </div>

      {historia && (
        <ColeccionesHistorias
          coleccion={historia}
          productos={productos}
          onClose={() => setHistoria(null)}
          onVerProducto={(p) => {
            setHistoria(null);
            onVerProducto?.(p);
          }}
        />
      )}
    </section>
  );
}
