import type { ComponentType } from "react";
import { usePageSections } from "../hooks/usePageSections";
import Reveal from "./Reveal";
import TextoEditable from "./TextoEditable";
import { IconoBendicion, IconoCaja, IconoGema, IconoRombo, IconoRosario } from "./icons";

interface Valor {
  num: string;
  Icono: ComponentType<{ className?: string }>;
  titulo: string;
  texto: string;
}

const VALORES: Valor[] = [
  {
    num: "01",
    Icono: IconoGema,
    titulo: "Acero, cuentas y tela",
    texto:
      "Trabajamos con acero inoxidable, cuentas y tela: materiales sencillos, duraderos y fáciles de combinar en el día a día.",
  },
  {
    num: "02",
    Icono: IconoBendicion,
    titulo: "Hecho a mano",
    texto:
      "Ensartamos las cuentas, armamos cada pieza y revisamos el acabado antes de guardarla en su bolsita.",
  },
  {
    num: "03",
    Icono: IconoRosario,
    titulo: "Inspiración católica",
    texto:
      "Diseños sencillos pensados para la oración diaria y para regalar en bautizos, comuniones y bodas.",
  },
  {
    num: "04",
    Icono: IconoCaja,
    titulo: "Entrega coordinada",
    texto: "Cada pieza va en bolsita de tela. Acordamos contigo la entrega por WhatsApp.",
  },
];

interface NosotrosProps {
  config_data?: Record<string, unknown>;
}

export default function Nosotros({ config_data }: NosotrosProps) {
  const { sections, updateSectionConfig } = usePageSections();
  const seccion = sections.find((s) => s.component_name === "Nosotros");
  const guardarCampo = async (clave: string, valor: string) => {
    if (!seccion) return;
    await updateSectionConfig(seccion.id, { ...(seccion.config_data ?? {}), [clave]: valor });
  };
  const eyebrow =
    typeof config_data?.eyebrow === "string" ? config_data.eyebrow : "Nuestra promesa";
  const titleLine1 =
    typeof config_data?.title_line1 === "string" ? config_data.title_line1 : "Cada pieza,";
  const titleHighlight =
    typeof config_data?.title_highlight === "string" ? config_data.title_highlight : "oración";
  const description =
    typeof config_data?.description === "string"
      ? config_data.description
      : "Epikas nació en una mesa familiar, ensartando cuentas para la kermés de la parroquia. Hoy seguimos igual: pocas piezas, hechas a mano con acero, cuentas y tela, pensadas para acompañar bautizos, primeras comuniones, bodas y aniversarios.";
  const quote =
    typeof config_data?.quote === "string"
      ? config_data.quote
      : "«Todo lo que hagan, háganlo con amor.»";
  const quoteReference =
    typeof config_data?.quote_reference === "string"
      ? config_data.quote_reference
      : "— 1 Corintios 16, 14";
  return (
    <section
      id="promesa"
      className="patron-cruces relative overflow-hidden bg-vino-950 py-16 text-marfil-50 lg:py-20"
    >
      <div
        className="pointer-events-none absolute -left-40 top-1/3 h-[500px] w-[500px] rounded-full opacity-50"
        style={{ background: "radial-gradient(closest-side, rgba(212,175,55,0.10), transparent)" }}
      />

      <div className="relative mx-auto grid w-full max-w-[1240px] gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:px-10">
        <div>
          <Reveal>
            <div className="flex items-center gap-3">
              <IconoRombo className="h-2 w-2 text-oro-400" />
              <span className="h-px w-12 bg-oro-400/60" />
              <p className="text-[11px] font-medium uppercase tracking-[0.38em] text-oro-300">
                <TextoEditable valor={eyebrow} onGuardar={(v) => guardarCampo("eyebrow", v)} />
              </p>
            </div>

            <h2 className="mt-6 font-display text-4xl font-bold leading-tight sm:text-5xl">
              <TextoEditable valor={titleLine1} onGuardar={(v) => guardarCampo("title_line1", v)} />
              <br />
              una{" "}
              <span className="font-quote font-medium italic text-oro-300">
                <TextoEditable
                  valor={titleHighlight}
                  onGuardar={(v) => guardarCampo("title_highlight", v)}
                />
              </span>
            </h2>

            <p className="mt-6 max-w-lg leading-loose text-marfil-100/70">
              <TextoEditable
                valor={description}
                multiline
                onGuardar={(v) => guardarCampo("description", v)}
              />
            </p>

            <blockquote className="relative mt-10 border-l-2 border-oro-400 pl-6">
              <IconoRombo className="absolute -left-[7px] top-1 h-3 w-3 text-oro-400" />
              <p className="font-quote text-2xl italic leading-relaxed text-oro-200 sm:text-3xl">
                <TextoEditable valor={quote} onGuardar={(v) => guardarCampo("quote", v)} />
              </p>
              <footer className="mt-3 text-[11px] font-medium uppercase tracking-[0.3em] text-marfil-100/50">
                <TextoEditable
                  valor={quoteReference}
                  onGuardar={(v) => guardarCampo("quote_reference", v)}
                />
              </footer>
            </blockquote>
          </Reveal>
        </div>

        <div>
          {VALORES.map((v, i) => (
            <Reveal key={v.num} delay={i * 110}>
              <div className="group flex gap-5 border-b border-oro-400/15 py-6 first:pt-0 sm:gap-6">
                <span className="w-12 shrink-0 font-display text-2xl font-bold text-oro-400/45 transition-colors duration-500 group-hover:text-oro-300">
                  {v.num}
                </span>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-oro-400/30 text-oro-300 transition-all duration-500 group-hover:rotate-6 group-hover:border-oro-400 group-hover:bg-oro-400 group-hover:text-vino-950">
                  <v.Icono className="h-6 w-6" />
                </span>
                <span>
                  <h3 className="font-display text-xl font-semibold text-marfil-50">
                    <TextoEditable
                      valor={
                        typeof config_data?.[`valor_${i}_titulo`] === "string"
                          ? (config_data[`valor_${i}_titulo`] as string)
                          : v.titulo
                      }
                      onGuardar={(val) => guardarCampo(`valor_${i}_titulo`, val)}
                    />
                  </h3>
                  <p className="mt-2.5 leading-loose text-marfil-100/60">
                    <TextoEditable
                      valor={
                        typeof config_data?.[`valor_${i}_texto`] === "string"
                          ? (config_data[`valor_${i}_texto`] as string)
                          : v.texto
                      }
                      multiline
                      onGuardar={(val) => guardarCampo(`valor_${i}_texto`, val)}
                    />
                  </p>
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
