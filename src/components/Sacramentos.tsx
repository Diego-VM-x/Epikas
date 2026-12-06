import { useState } from "react";
import { usePageSections } from "../hooks/usePageSections";
import Reveal from "./Reveal";
import TextoEditable from "./TextoEditable";
import { IconoCheck, IconoEnviar, IconoWhatsApp } from "./icons";
import { enlaceWhatsApp } from "../types";
import { mensajeAsesor, mensajeSacramento } from "../lib/whatsappMensajes";
import { trackEvent } from "../lib/analytics";

const CATEGORIAS = [
  { id: "fiesta", label: "Fiesta religiosa" },
  { id: "liturgico", label: "Tiempo litúrgico" },
  { id: "sacramento", label: "Sacramento" },
  { id: "otro", label: "Otro · nuevo" },
];

const OPCIONES: Record<string, string[]> = {
  fiesta: ["Navidad", "Pascua", "Día de la Virgen", "Fiesta patronal", "Otra fiesta"],
  liturgico: ["Adviento", "Navidad", "Cuaresma", "Semana Santa", "Tiempo Ordinario"],
  sacramento: [
    "Bautizo",
    "Primera Comunión",
    "Confirmación",
    "Matrimonio",
    "Aniversario",
    "Despedida",
  ],
  otro: ["Encargo libre"],
};

const PRENDAS = ["Rosario", "Medalla", "Collar", "Anillo", "Pulsera", "Crucifijo", "Otra prenda"];

const CANTIDADES = [
  "1 pieza",
  "De 2 a 5 piezas",
  "De 6 a 11 piezas (padrinos)",
  "De 12 a 30 piezas (evento)",
  "Más de 30 piezas",
];

const CHECKLIST = [
  "Diseñamos a partir de tu motivo, colores y materiales",
  "Grabado conmemorativo opcional",
  "Tarjeta con oración y empaque listo para regalar",
];

interface SacramentosProps {
  config_data?: Record<string, unknown>;
}

export default function Sacramentos({ config_data }: SacramentosProps) {
  const { sections, updateSectionConfig } = usePageSections();
  const seccion = sections.find((s) => s.component_name === "Sacramentos");
  const guardarCampo = async (clave: string, valor: string) => {
    if (!seccion) return;
    await updateSectionConfig(seccion.id, { ...(seccion.config_data ?? {}), [clave]: valor });
  };
  const texto = (clave: string, valor: string) =>
    typeof config_data?.[clave] === "string" ? (config_data[clave] as string) : valor;

  const eyebrow = texto("eyebrow", "— SERVICIO DE ATELIER A MEDIDA");
  const title = texto("title", "ENCARGOS");
  const titleHighlight = texto("title_highlight", "personalizados");
  const description = texto(
    "description",
    "¿Una fiesta religiosa, un tiempo litúrgico, un sacramento o algo completamente nuevo? Cuéntanos qué prenda quieres, los colores y materiales que te inspiran, y lo creamos para ti.",
  );

  const [categoria, setCategoria] = useState("fiesta");
  const [motivo, setMotivo] = useState(OPCIONES.fiesta[0]);
  const [prenda, setPrenda] = useState(PRENDAS[0]);
  const [colores, setColores] = useState("");
  const [materiales, setMateriales] = useState("");
  const [detalle, setDetalle] = useState("");
  const [cantidad, setCantidad] = useState(CANTIDADES[0]);
  const [whatsapp, setWhatsapp] = useState("");

  const cambiarCategoria = (id: string) => {
    setCategoria(id);
    setMotivo(OPCIONES[id][0]);
  };

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    trackEvent("Solicitud de encargo", { categoria, motivo, prenda, cantidad });
    const mensaje = mensajeSacramento({
      categoria: CATEGORIAS.find((c) => c.id === categoria)?.label ?? categoria,
      motivo,
      tipoPrenda: prenda,
      colores,
      materiales,
      descripcion: detalle,
      cantidad,
      whatsapp,
    });
    window.open(enlaceWhatsApp(mensaje), "_blank");
  }

  const campo =
    "mt-2 w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-oro-500 focus:ring-2 focus:ring-oro-400/20";
  const etiqueta = "block text-[11px] font-bold uppercase tracking-[0.18em] text-stone-600";

  return (
    <section id="sacramentos" className="border-y border-stone-200/80 bg-marfil-50 py-14 sm:py-20">
      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className="block text-[10px] font-bold uppercase tracking-[0.3em] text-oro-700">
            <TextoEditable valor={eyebrow} onGuardar={(v) => guardarCampo("eyebrow", v)} />
          </span>
          <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3.25rem)] leading-tight text-stone-900">
            <TextoEditable valor={title} onGuardar={(v) => guardarCampo("title", v)} />{" "}
            <span className="italic-gold font-serif lowercase text-oro-600">
              <TextoEditable
                valor={titleHighlight}
                onGuardar={(v) => guardarCampo("title_highlight", v)}
              />
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base">
            <TextoEditable
              valor={description}
              multiline
              onGuardar={(v) => guardarCampo("description", v)}
            />
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-4">
            <div className="rounded-2xl border border-oro-500/25 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="font-display text-xl text-vino-900">
                <TextoEditable
                  valor={texto("card_title", "Cuéntanos tu idea")}
                  onGuardar={(v) => guardarCampo("card_title", v)}
                />
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                <TextoEditable
                  valor={texto(
                    "card_description",
                    "No necesitas tenerlo todo claro. Elige un motivo y dinos cómo lo imaginas; nosotros te respondemos por WhatsApp con propuestas.",
                  )}
                  multiline
                  onGuardar={(v) => guardarCampo("card_description", v)}
                />
              </p>
              <div className="mt-6 space-y-3 text-sm text-stone-700">
                {CHECKLIST.map((item, idx) => (
                  <div key={item} className="flex items-start gap-3">
                    <IconoCheck className="mt-0.5 h-4 w-4 shrink-0 text-oro-600" />
                    <TextoEditable
                      valor={texto(`checklist_${idx}`, item)}
                      onGuardar={(v) => guardarCampo(`checklist_${idx}`, v)}
                    />
                  </div>
                ))}
              </div>
              <a
                href={enlaceWhatsApp(mensajeAsesor())}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Hablar con un diseñador"
                title="Hablar con un diseñador"
                className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 text-xs font-semibold uppercase tracking-wider text-white shadow-lg transition hover:bg-emerald-800"
              >
                <IconoWhatsApp className="h-5 w-5 shrink-0" />
                <span>Hablar con un diseñador</span>
              </a>
            </div>
          </Reveal>

          <Reveal delay={120} className="lg:col-span-8">
            <form
              onSubmit={enviar}
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xl sm:p-8"
            >
              <div>
                <span className={etiqueta}>1. ¿Qué motivo tiene tu encargo?</span>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CATEGORIAS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => cambiarCategoria(c.id)}
                      className={`min-h-11 rounded-xl border px-3 py-3 text-center text-xs font-semibold transition ${
                        categoria === c.id
                          ? "border-oro-500 bg-oro-400 text-vino-950"
                          : "border-stone-200 text-stone-600 hover:border-oro-400"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <span className={etiqueta}>2. Elige la ocasión</span>
                <div className="mt-3 flex flex-wrap gap-2">
                  {OPCIONES[categoria].map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setMotivo(op)}
                      className={`min-h-11 rounded-full border px-4 py-2 text-xs font-medium transition ${
                        motivo === op
                          ? "border-vino-900 bg-vino-900 text-oro-200"
                          : "border-stone-200 text-stone-600 hover:border-oro-400"
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={etiqueta} htmlFor="encargo-prenda">
                    Tipo de prenda
                  </label>
                  <select
                    id="encargo-prenda"
                    value={prenda}
                    onChange={(e) => setPrenda(e.target.value)}
                    className={campo}
                  >
                    {PRENDAS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={etiqueta} htmlFor="encargo-cantidad">
                    Cantidad
                  </label>
                  <select
                    id="encargo-cantidad"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    className={campo}
                  >
                    {CANTIDADES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={etiqueta} htmlFor="encargo-colores">
                    Colores deseados
                  </label>
                  <input
                    id="encargo-colores"
                    value={colores}
                    onChange={(e) => setColores(e.target.value)}
                    placeholder="Vino, dorado, marfil…"
                    className={campo}
                  />
                </div>
                <div>
                  <label className={etiqueta} htmlFor="encargo-materiales">
                    Materiales
                  </label>
                  <input
                    id="encargo-materiales"
                    value={materiales}
                    onChange={(e) => setMateriales(e.target.value)}
                    placeholder="Acero, mostacilla, lino…"
                    className={campo}
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className={etiqueta} htmlFor="encargo-descripcion">
                  Cuéntanos la idea
                </label>
                <textarea
                  id="encargo-descripcion"
                  value={detalle}
                  onChange={(e) => setDetalle(e.target.value)}
                  rows={3}
                  placeholder="Nombres, fechas, símbolos, estilo…"
                  className={`${campo} resize-y`}
                />
              </div>

              <div className="mt-4">
                <label className={etiqueta} htmlFor="encargo-whatsapp">
                  Tu WhatsApp
                </label>
                <input
                  id="encargo-whatsapp"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+58 424…"
                  className={campo}
                  required
                />
              </div>

              <button
                type="submit"
                aria-label="Enviar solicitud por WhatsApp"
                title="Enviar solicitud por WhatsApp"
                className="mt-6 flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-emerald-700 px-5 text-sm font-semibold uppercase tracking-wider text-white shadow-lg transition hover:bg-emerald-800"
              >
                <IconoEnviar className="h-5 w-5 shrink-0" />
                <span>Enviar solicitud</span>
                <IconoWhatsApp className="h-5 w-5 shrink-0" />
              </button>
              <p className="mt-3 text-center text-[11px] text-stone-500">
                Respondemos en menos de 2 horas con propuestas y presupuesto sin compromiso.
              </p>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
