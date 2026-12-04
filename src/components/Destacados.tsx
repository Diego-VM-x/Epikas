import { Link } from "react-router-dom";
import { enlaceWhatsApp, type Producto } from "../types";
import { mensajeEncargo } from "../lib/whatsappMensajes";
import { urlImagen } from "../lib/galeria";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";
import Reveal from "./Reveal";
import { IconoWhatsApp } from "./icons";

interface DestacadosProps {
  productos: Producto[];
  onVerCatalogo: () => void;
}

const VALORES = [
  { titulo: "Hecho a mano", texto: "Pocas piezas, terminadas una a una en el taller." },
  { titulo: "Materiales honestos", texto: "Acero inoxidable, cuentas y tela." },
  { titulo: "Entrega coordinada", texto: "Lo acordamos contigo por WhatsApp." },
];

function slug(p: Producto): string {
  return p.slug || p.id;
}

/** Escaparate de la home: valor de marca + 4 piezas destacadas + CTA al catálogo. */
export default function Destacados({ productos, onVerCatalogo }: DestacadosProps) {
  const destacadas = [...productos]
    .sort(
      (a, b) =>
        Number(Boolean(b.destacado || b.favorito)) - Number(Boolean(a.destacado || a.favorito)),
    )
    .slice(0, 4);

  return (
    <section id="catalogo" className="border-b border-stone-200/80 bg-marfil-50 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <Reveal>
          <ul className="mb-10 grid gap-3 border-b border-stone-200 pb-8 text-center sm:grid-cols-3 sm:text-left">
            {VALORES.map((v) => (
              <li
                key={v.titulo}
                className="rounded-xl border border-stone-200/80 bg-white/70 px-4 py-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-oro-700">
                  {v.titulo}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{v.texto}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-oro-700">
            — Piezas destacadas
          </span>
          <h2 className="font-display text-3xl font-medium tracking-tight text-stone-900 sm:text-4xl">
            Para regalar y <span className="italic-gold font-serif">acompañar</span>
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-stone-600">
            Una selección para regalar o acompañar el día a día. Si buscas algo distinto, lo hacemos
            contigo.
          </p>
        </Reveal>

        {destacadas.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {destacadas.map((p, i) => (
              <Reveal key={p.id} delay={i * 70}>
                <Link
                  to={`/catalogo/${slug(p)}`}
                  className="group flex h-full flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-oro-400/60 hover:shadow-lg motion-reduce:transform-none"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-marfil-100">
                    <ImagenSegura
                      src={urlImagen(p.imagenes?.[0] ?? p.imagen)}
                      alt={p.nombre}
                      loading="lazy"
                      decoding="async"
                      width={600}
                      height={750}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1 px-3 py-3">
                    <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-stone-900">
                      {p.nombre}
                    </h3>
                    <PrecioDual
                      precioUSD={p.precio}
                      className="mt-auto pt-1 text-base font-semibold text-vino-900"
                    />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onVerCatalogo}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-vino-900 px-7 text-xs font-bold uppercase tracking-[0.15em] text-marfil-50 transition hover:bg-vino-800"
          >
            Ver todo el catálogo
          </button>
          <a
            href={enlaceWhatsApp(mensajeEncargo())}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-emerald-700/40 px-6 text-xs font-bold uppercase tracking-[0.15em] text-emerald-800 transition hover:bg-emerald-50"
          >
            <IconoWhatsApp className="h-4 w-4" />
            Encargo personalizado
          </a>
        </div>
      </div>
    </section>
  );
}
