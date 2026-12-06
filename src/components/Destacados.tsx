import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { usePageSections } from "../hooks/usePageSections";
import { enlaceWhatsApp, type Producto } from "../types";
import { mensajeEncargo } from "../lib/whatsappMensajes";
import { urlImagenOptimizada, srcSetImagen } from "../lib/galeria";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";
import Reveal from "./Reveal";
import TextoEditable from "./TextoEditable";
import { IconoWhatsApp } from "./icons";
import { BotonPrincipal, EnlaceWhatsApp } from "./Botones";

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
  const { sections, updateSectionConfig } = usePageSections();
  const seccion = sections.find((s) => s.component_name === "Catalogo");
  const config = (seccion?.config_data ?? {}) as Record<string, unknown>;
  const texto = (clave: string, defecto: string) =>
    typeof config[clave] === "string" ? (config[clave] as string) : defecto;
  const guardarCampo = async (clave: string, valor: string) => {
    if (!seccion) return;
    await updateSectionConfig(seccion.id, { ...config, [clave]: valor });
  };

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
            {VALORES.map((v, idx) => (
              <li
                key={v.titulo}
                className="rounded-xl border border-stone-200/80 bg-white/70 px-4 py-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-oro-700">
                  <TextoEditable
                    valor={texto(`valor_${idx}_titulo`, v.titulo)}
                    onGuardar={(val) => guardarCampo(`valor_${idx}_titulo`, val)}
                  />
                </p>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  <TextoEditable
                    valor={texto(`valor_${idx}_texto`, v.texto)}
                    onGuardar={(val) => guardarCampo(`valor_${idx}_texto`, val)}
                  />
                </p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.3em] text-oro-700">
            <TextoEditable
              valor={texto("eyebrow", "— Piezas destacadas")}
              onGuardar={(val) => guardarCampo("eyebrow", val)}
            />
          </span>
          <h2 className="font-display text-3xl font-medium tracking-tight text-stone-900 sm:text-4xl">
            <TextoEditable
              valor={texto("title", "Para regalar y")}
              onGuardar={(val) => guardarCampo("title", val)}
            />{" "}
            <span className="italic-gold font-serif">
              <TextoEditable
                valor={texto("title_highlight", "acompañar")}
                onGuardar={(val) => guardarCampo("title_highlight", val)}
              />
            </span>
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-stone-600">
            <TextoEditable
              valor={texto(
                "description",
                "Una selección para regalar o acompañar el día a día. Si buscas algo distinto, lo hacemos contigo.",
              )}
              multiline
              onGuardar={(val) => guardarCampo("description", val)}
            />
          </p>
        </Reveal>

        {destacadas.length > 0 && (
          <div
            className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
            style={{ perspective: "1200px" }}
          >
            {destacadas.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 28, rotateX: 8 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: "easeOut" }}
                whileHover={{ y: -8, rotateX: 3, rotateY: -3, scale: 1.02 }}
                style={{ transformStyle: "preserve-3d" }}
                className="h-full"
              >
                <Link
                  to={`/catalogo/${slug(p)}`}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition-shadow duration-300 hover:border-oro-400/70 hover:shadow-xl motion-reduce:transform-none"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-marfil-100">
                    <ImagenSegura
                      src={urlImagenOptimizada(p.imagenes?.[0] ?? p.imagen, 600)}
                      srcSet={srcSetImagen(p.imagenes?.[0] ?? p.imagen)}
                      sizes="(max-width: 640px) 100vw, 25vw"
                      alt={p.nombre}
                      loading="lazy"
                      decoding="async"
                      width={600}
                      height={750}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 px-3.5 py-3.5">
                    <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-stone-900">
                      {p.nombre}
                    </h3>
                    {p.descripcion && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-stone-500">
                        {p.descripcion}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <PrecioDual
                        precioUSD={p.precio}
                        className="text-base font-semibold text-vino-900"
                      />
                      <span className="text-[11px] font-semibold text-oro-700 transition-transform duration-200 group-hover:translate-x-0.5">
                        Ver información completa →
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <BotonPrincipal onClick={onVerCatalogo}>Ver todo el catálogo</BotonPrincipal>
          <EnlaceWhatsApp href={enlaceWhatsApp(mensajeEncargo())}>
            <IconoWhatsApp className="h-4 w-4" />
            Encargo personalizado
          </EnlaceWhatsApp>
        </div>
      </div>
    </section>
  );
}
