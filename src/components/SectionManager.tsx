import React, { useEffect, useRef, useState, type ComponentType } from "react";
import type { PageSection, Producto, SectionComponentName } from "../types";
import { SECTION_LABELS } from "../types";
import {
  IconoBendicion,
  IconoCaja,
  IconoCerrar,
  IconoCorazon,
  IconoDestello,
  IconoEditar,
  IconoFlecha,
  IconoGema,
  IconoMas,
  IconoMenos,
  IconoRombo,
  IconoSubir,
  IconoWhatsApp,
} from "./icons";
import { subirImagenAGaleria, urlImagen } from "../lib/galeria";
import { guardarConfig, leerConfig } from "../lib/firestore/config";
import { EVENTO_CONFIG_PORTADA } from "../hooks/usePortadaConfig";

interface SectionManagerProps {
  sections: PageSection[];
  productos: Producto[];
  onToggle: (id: string) => void;
  onReorder: (sections: PageSection[]) => void;
  onUpdateConfig: (id: string, config_data: Record<string, unknown>) => void;
  onClose?: () => void;
}

type IconoComponente = ComponentType<{ className?: string }>;

const ALL_COMPONENTS: SectionComponentName[] = [
  "Portada",
  "Cinta",
  "Colecciones",
  "Catalogo",
  "Sacramentos",
  "Nosotros",
];

const ICONOS_SECCION: Record<SectionComponentName, IconoComponente> = {
  Portada: IconoDestello,
  Cinta: IconoFlecha,
  Colecciones: IconoGema,
  Catalogo: IconoCaja,
  Sacramentos: IconoBendicion,
  Nosotros: IconoCorazon,
};

const CONFIG_FIELDS: Record<
  SectionComponentName,
  {
    key: string;
    label: string;
    type: "text" | "textarea" | "number" | "productos";
    placeholder?: string;
    help?: string;
  }[]
> = {
  Portada: [
    { key: "titulo_linea1", label: "Título · línea 1", type: "text", placeholder: "TU FE," },
    { key: "titulo_linea2", label: "Título · línea 2", type: "text", placeholder: "HECHA" },
    {
      key: "titulo_joya",
      label: "Palabra destacada",
      type: "text",
      placeholder: "joya",
      help: "Se muestra en cursiva dorada junto al título.",
    },
    {
      key: "subtitulo",
      label: "Subtítulo",
      type: "textarea",
      placeholder: "Piezas de orfebrería...",
    },
    {
      key: "escritura",
      label: "Escritura sagrada",
      type: "textarea",
      placeholder: "«Yo soy la luz del mundo...»",
    },
    {
      key: "referencia",
      label: "Referencia bíblica",
      type: "text",
      placeholder: "— San Juan 8, 12",
    },
    {
      key: "badge1",
      label: "Etiqueta superior",
      type: "text",
      placeholder: "Colección Sacra 2026",
    },
    {
      key: "badge2",
      label: "Etiqueta secundaria",
      type: "text",
      placeholder: "Bendecida en el Taller",
    },
    {
      key: "banner_url",
      label: "Imagen de fondo del inicio",
      type: "text",
      placeholder: "/hero-banner.png o https://...",
      help: "Se aplica a la portada pública y se guarda junto al resto de su configuración.",
    },
    {
      key: "destacados_ids",
      label: "Piezas que enamoran hoy",
      type: "productos",
      help: "Marca las piezas que aparecerán en el inicio. Si no eliges ninguna, se muestran las tres primeras del catálogo.",
    },
  ],
  Cinta: [
    {
      key: "frases",
      label: "Frases del marquesino",
      type: "textarea",
      placeholder: "Rosarios artesanales\nMedallas milagrosas\nCollares de fe",
      help: "Escribe una frase por línea.",
    },
  ],
  Colecciones: [
    {
      key: "eyebrow",
      label: "Texto superior",
      type: "text",
      placeholder: "Explora por Devoción y Tipo",
    },
    {
      key: "title",
      label: "Título",
      type: "text",
      placeholder: "Colecciones Destacadas del Atelier",
    },
  ],
  Catalogo: [
    { key: "eyebrow", label: "Texto superior", type: "text", placeholder: "— ATELIER CATALOGUE" },
    { key: "title", label: "Título", type: "text", placeholder: "PIEZAS CON" },
    { key: "title_highlight", label: "Palabra destacada", type: "text", placeholder: "alma" },
    {
      key: "description",
      label: "Descripción",
      type: "textarea",
      placeholder: "Cada creación se prepara...",
    },
    {
      key: "search_placeholder",
      label: "Texto del buscador",
      type: "text",
      placeholder: "Buscar por advocación, metal o pieza...",
    },
  ],
  Nosotros: [
    { key: "eyebrow", label: "Texto superior", type: "text", placeholder: "Nuestra promesa" },
    { key: "title_line1", label: "Título", type: "text", placeholder: "Cada pieza," },
    { key: "title_highlight", label: "Palabra destacada", type: "text", placeholder: "oración" },
    {
      key: "description",
      label: "Descripción",
      type: "textarea",
      placeholder: "Epikas nació en una mesa familiar...",
    },
    {
      key: "quote",
      label: "Cita bíblica",
      type: "textarea",
      placeholder: "«Todo lo que hagan, háganlo con amor.»",
    },
    {
      key: "quote_reference",
      label: "Referencia",
      type: "text",
      placeholder: "— 1 Corintios 16, 14",
    },
  ],
  Sacramentos: [
    {
      key: "eyebrow",
      label: "Texto superior",
      type: "text",
      placeholder: "— SERVICIO DE ATELIER A MEDIDA",
    },
    { key: "title", label: "Título", type: "text", placeholder: "ENCARGOS SACRAMENTALES" },
    {
      key: "title_highlight",
      label: "Palabra destacada",
      type: "text",
      placeholder: "personalizados",
    },
    {
      key: "description",
      label: "Descripción",
      type: "textarea",
      placeholder: "Diseñamos piezas únicas...",
    },
  ],
};

const SECTION_DEFAULTS: Record<SectionComponentName, Record<string, unknown>> = {
  Portada: {
    titulo_linea1: "TU FE,",
    titulo_linea2: "HECHA",
    titulo_joya: "joya",
    subtitulo:
      "Piezas de orfebrería devocional forjadas a mano en plata .925 y oro de 18 quilates.",
    escritura: "«Yo soy la luz del mundo; quien me sigue no caminará en tinieblas.»",
    referencia: "— San Juan 8, 12",
    badge1: "Colección Sacra 2026",
    badge2: "Bendecida en el Taller",
    banner_url: "/hero-banner.png",
    destacados_ids: [],
  },
  Cinta: {
    frases:
      "Rosarios artesanales\nMedallas milagrosas\nCollares de fe\nAnillos de promesa\nPulseras bendecidas\nBendición incluida\nHecho a mano\nEnvío a todo Venezuela",
  },
  Colecciones: {
    eyebrow: "Explora por Devoción y Tipo",
    title: "Colecciones Destacadas del Atelier",
  },
  Catalogo: {
    eyebrow: "— ATELIER CATALOGUE",
    title: "PIEZAS CON",
    title_highlight: "alma",
    description:
      "Cada creación se prepara en pequeñas series artesanales, lista para bendición personal y entrega de lujo.",
    search_placeholder: "Buscar por advocación, metal o pieza...",
  },
  Nosotros: {
    eyebrow: "Nuestra promesa",
    title_line1: "Cada pieza,",
    title_highlight: "oración",
    description:
      "Epikas nació en una mesa familiar, ensartando cuentas para la kermés de la parroquia. Hoy seguimos igual: pocas piezas, hechas despacio.",
    quote: "«Todo lo que hagan, háganlo con amor.»",
    quote_reference: "— 1 Corintios 16, 14",
  },
  Sacramentos: {
    eyebrow: "— SERVICIO DE ATELIER A MEDIDA",
    title: "ENCARGOS",
    title_highlight: "personalizados",
    description:
      "Diseñamos una pieza única para tu celebración: fiesta religiosa, tiempo litúrgico, sacramento o un motivo completamente nuevo. Tú eliges colores, materiales y tipo de prenda.",
  },
};

function idsSeleccionados(valor: unknown): string[] {
  return Array.isArray(valor) ? valor.filter((id): id is string => typeof id === "string") : [];
}

/** La portada espera un arreglo de IDs y una URL: nunca guardamos null por accidente. */
function conValoresSeguros(
  componentName: SectionComponentName | undefined,
  datos: Record<string, unknown>,
): Record<string, unknown> {
  if (componentName !== "Portada") return datos;
  return {
    ...datos,
    banner_url: typeof datos.banner_url === "string" ? datos.banner_url : "",
    destacados_ids: idsSeleccionados(datos.destacados_ids),
  };
}

const CLASE_CAMPO =
  "mt-1.5 min-h-11 w-full rounded-lg border border-stone-600 bg-stone-800 px-3 py-2.5 text-sm text-marfil-50 outline-none transition-all duration-200 placeholder:text-stone-500 focus:border-oro-400 focus:ring-2 focus:ring-oro-400/20 motion-reduce:transition-none";
const CLASE_ETIQUETA =
  "block text-[10px] font-semibold uppercase tracking-[0.18em] text-oro-300/80";
const CLASE_AYUDA = "mt-1.5 text-[11px] leading-relaxed text-marfil-100/45";

const BOTON_PRIMARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-oro-400 px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-vino-950 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-oro-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 active:translate-y-0 motion-reduce:transition-none sm:text-xs";
const BOTON_SECUNDARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-stone-600 px-6 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-marfil-100/70 transition-all duration-200 hover:border-stone-400 hover:bg-vino-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-stone-500/30 motion-reduce:transition-none sm:text-xs";

export default function SectionManager({
  sections,
  productos,
  onToggle,
  onReorder,
  onUpdateConfig,
  onClose,
}: SectionManagerProps) {
  const [list, setList] = useState<PageSection[]>(() =>
    [...sections].sort((a, b) => a.order_index - b.order_index),
  );
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Record<string, unknown>>({});
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [subiendoBanner, setSubiendoBanner] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [errorConfig, setErrorConfig] = useState<string | null>(null);
  const [guardandoConfig, setGuardandoConfig] = useState(false);
  const editingRef = useRef<string | null>(null);

  useEffect(() => {
    setList([...sections].sort((a, b) => a.order_index - b.order_index));
  }, [sections]);

  function moveUp(idx: number) {
    if (idx === 0) return;
    const next = [...list];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    next.forEach((s, i) => (s.order_index = i));
    setList(next);
    setDirty(true);
  }

  function moveDown(idx: number) {
    if (idx === list.length - 1) return;
    const next = [...list];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    next.forEach((s, i) => (s.order_index = i));
    setList(next);
    setDirty(true);
  }

  function handleDragStart(idx: number) {
    setDragIdx(idx);
  }

  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    const next = [...list];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(idx, 0, moved);
    next.forEach((s, i) => (s.order_index = i));
    setList(next);
    setDragIdx(idx);
    setDirty(true);
  }

  function handleDragEnd() {
    setDragIdx(null);
  }

  function handleToggle(id: string) {
    setList((prev) => prev.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s)));
    onToggle(id);
  }

  function openEdit(
    id: string,
    componentName: SectionComponentName,
    config: Record<string, unknown>,
  ) {
    editingRef.current = id;
    setEditingId(id);
    setErrorBanner(null);
    setErrorConfig(null);
    const defaults = SECTION_DEFAULTS[componentName] ?? {};
    setEditForm(conValoresSeguros(componentName, { ...defaults, ...config }));

    // Portada se sirve desde `portada_config/main`, no desde `config_data`.
    // Cargamos esa colección para que el panel muestre lo que el visitante ve.
    if (componentName === "Portada") {
      void (async () => {
        try {
          const remoto = await leerConfig<Record<string, unknown>>("portada_config");
          if (!remoto || editingRef.current !== id) return;
          setEditForm((prev) => conValoresSeguros(componentName, { ...prev, ...remoto }));
        } catch {
          // Firebase es opcional: seguimos con los valores de la sección.
        }
      })();
    }
  }

  function cancelarConfig() {
    editingRef.current = null;
    setEditingId(null);
    setErrorConfig(null);
    setErrorBanner(null);
  }

  async function subirBanner(archivo: File) {
    if (!archivo.type.startsWith("image/")) {
      setErrorBanner("Solo se aceptan imágenes");
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      setErrorBanner("La imagen debe ser menor a 5 MB");
      return;
    }
    setErrorBanner(null);
    setSubiendoBanner(true);
    try {
      const url = await subirImagenAGaleria(archivo);
      if (!url) throw new Error("No se pudo subir la imagen");
      setEditForm((prev) => ({ ...prev, banner_url: url }));
    } catch (e) {
      setErrorBanner(e instanceof Error ? e.message : "No se pudo subir");
    } finally {
      setSubiendoBanner(false);
    }
  }

  async function handleSaveConfig() {
    if (!editingId) return;
    const seccion = list.find((s) => s.id === editingId);
    const datos = conValoresSeguros(seccion?.component_name, editForm);
    setGuardandoConfig(true);
    setErrorConfig(null);
    try {
      if (seccion?.component_name === "Portada") {
        // Guardamos en la colección que realmente consume Portada, conservando
        // los campos que se hubieran editado desde el propio inicio.
        const remoto = await leerConfig<Record<string, unknown>>("portada_config").catch(
          () => null,
        );
        await guardarConfig("portada_config", { ...(remoto ?? {}), ...datos });
        window.dispatchEvent(new Event(EVENTO_CONFIG_PORTADA));
      }
      onUpdateConfig(editingId, datos);
      setList((prev) => prev.map((s) => (s.id === editingId ? { ...s, config_data: datos } : s)));
      editingRef.current = null;
      setEditingId(null);
    } catch (e) {
      setErrorConfig(
        e instanceof Error ? e.message : "No se pudo guardar la configuración de la sección",
      );
    } finally {
      setGuardandoConfig(false);
    }
  }

  function addSection(name: SectionComponentName) {
    const newSection: PageSection = {
      id: `sec-${name.toLowerCase()}-${Date.now()}`,
      component_name: name,
      is_active: true,
      order_index: list.length,
      config_data: {},
    };
    setList((prev) => [...prev, newSection]);
    setDirty(true);
    setShowAddMenu(false);
  }

  function handleSave() {
    onReorder(list);
    setDirty(false);
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-bold text-marfil-50 sm:text-2xl">
            Administrador de Secciones
          </h3>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-marfil-100/50 sm:text-sm">
            Activa, configura y ordena las secciones de la portada. Los cambios se publican al
            instante.
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition-all duration-200 hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none sm:h-11 sm:w-11"
          >
            <IconoCerrar className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}
      </div>

      <p className="flex items-center gap-2 text-[11px] text-marfil-100/40 sm:text-xs">
        <IconoFlecha className="h-3.5 w-3.5 shrink-0 rotate-90 text-oro-400/60" />
        Arrastra las tarjetas para reordenar o usa las flechas de cada fila.
      </p>

      <div className="space-y-2 sm:space-y-3">
        {list.map((section, idx) => {
          const IconoSeccion = ICONOS_SECCION[section.component_name] ?? IconoRombo;
          return (
            <React.Fragment key={section.id}>
              <div
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-2 rounded-xl border p-3 transition-all duration-200 sm:gap-3 sm:p-4 motion-reduce:transition-none ${
                  dragIdx === idx
                    ? "border-oro-400 bg-oro-400/10 opacity-80"
                    : "border-oro-400/20 bg-vino-900/30 hover:border-oro-400/40"
                }`}
              >
                {/* Tirador de arrastre */}
                <div className="flex h-9 w-9 shrink-0 items-center justify-center text-oro-400/60">
                  <svg
                    className="h-5 w-5 cursor-grab active:cursor-grabbing"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                  </svg>
                </div>

                {/* Orden */}
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-oro-400/20 text-xs font-bold text-oro-300">
                  {idx + 1}
                </div>

                {/* Información */}
                <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-oro-400/15 text-oro-300">
                    <IconoSeccion className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-marfil-50">
                      {SECTION_LABELS[section.component_name] ?? section.component_name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="truncate text-[11px] text-marfil-100/40">
                        {section.component_name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          section.is_active
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-stone-600/30 text-marfil-100/50"
                        }`}
                      >
                        {section.is_active ? "Visible" : "Oculta"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visibilidad */}
                <button
                  onClick={() => handleToggle(section.id)}
                  aria-label={`${section.is_active ? "Ocultar" : "Mostrar"} ${
                    SECTION_LABELS[section.component_name] ?? section.component_name
                  }`}
                  aria-pressed={section.is_active}
                  className={`relative h-8 w-14 shrink-0 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none ${
                    section.is_active ? "bg-oro-400" : "bg-stone-600"
                  }`}
                >
                  <span
                    className={`absolute left-0.5 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none ${
                      section.is_active ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>

                {/* Reordenar */}
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    onClick={() => moveUp(idx)}
                    disabled={idx === 0}
                    aria-label={`Subir ${
                      SECTION_LABELS[section.component_name] ?? section.component_name
                    }`}
                    title="Subir sección"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-700 text-marfil-100 transition-all duration-200 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/50 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 15l6-6 6 6" />
                    </svg>
                  </button>
                  <button
                    onClick={() => moveDown(idx)}
                    disabled={idx === list.length - 1}
                    aria-label={`Bajar ${
                      SECTION_LABELS[section.component_name] ?? section.component_name
                    }`}
                    title="Bajar sección"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-700 text-marfil-100 transition-all duration-200 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/50 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                </div>

                {/* Configurar */}
                <button
                  onClick={() =>
                    void openEdit(section.id, section.component_name, section.config_data)
                  }
                  aria-label={`Configurar ${
                    SECTION_LABELS[section.component_name] ?? section.component_name
                  }`}
                  title="Configurar"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition-all duration-200 hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
                >
                  <IconoEditar className="h-4 w-4" />
                </button>
              </div>

              {editingId === section.id && (
                <div className="mt-3 rounded-xl border border-oro-400/30 bg-vino-900/60 p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-oro-400/15 pb-4">
                    <div>
                      <h4 className="text-sm font-semibold text-oro-300 sm:text-base">
                        Configurar {SECTION_LABELS[section.component_name]}
                      </h4>
                      <p className="mt-1 text-[11px] text-marfil-100/50">
                        Completa los campos y pulsa Guardar para publicar los cambios.
                      </p>
                    </div>
                    <button
                      onClick={cancelarConfig}
                      aria-label="Cerrar configuración"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-oro-400/25 text-oro-300 transition-all duration-200 hover:border-oro-400 hover:bg-oro-400/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
                    >
                      <IconoCerrar className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
                    {CONFIG_FIELDS[section.component_name]?.map((field) => {
                      const ancho =
                        field.type === "textarea" ||
                        field.type === "productos" ||
                        field.key === "banner_url"
                          ? "sm:col-span-2"
                          : "";
                      const inputId = `config-${section.id}-${field.key}`;
                      const valor = editForm[field.key];
                      const etiqueta = (
                        <>
                          {field.label}
                          {field.help && <span className="sr-only">. {field.help}</span>}
                        </>
                      );
                      return (
                        <div key={field.key} className={ancho}>
                          {field.type === "productos" ? (
                            <span className={CLASE_ETIQUETA}>{etiqueta}</span>
                          ) : (
                            <label htmlFor={inputId} className={CLASE_ETIQUETA}>
                              {etiqueta}
                            </label>
                          )}
                          {field.type === "productos" ? (
                            <div className="mt-3">
                              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="rounded-full bg-oro-400/10 px-3 py-1 text-[11px] font-semibold text-oro-300">
                                  {idsSeleccionados(valor).length} seleccionada(s)
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditForm((prev) => ({ ...prev, [field.key]: [] }))
                                  }
                                  disabled={idsSeleccionados(valor).length === 0}
                                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-oro-400/30 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition-all duration-200 hover:border-oro-400 hover:bg-oro-400/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <IconoMenos className="h-3.5 w-3.5" />
                                  Quitar todos
                                </button>
                              </div>
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {productos.map((p) => {
                                  const seleccionados = idsSeleccionados(valor);
                                  const activo = seleccionados.includes(p.id);
                                  const idProducto = `config-${section.id}-producto-${p.id}`;
                                  return (
                                    <label
                                      key={p.id}
                                      htmlFor={idProducto}
                                      className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-all duration-200 motion-reduce:transition-none ${
                                        activo
                                          ? "border-oro-400 bg-oro-400/15 text-marfil-50"
                                          : "border-oro-400/20 text-marfil-100/60 hover:border-oro-400/50"
                                      }`}
                                    >
                                      <input
                                        id={idProducto}
                                        type="checkbox"
                                        checked={activo}
                                        onChange={(e) =>
                                          setEditForm((prev) => {
                                            const actuales = idsSeleccionados(prev[field.key]);
                                            return {
                                              ...prev,
                                              [field.key]: e.target.checked
                                                ? [...actuales, p.id]
                                                : actuales.filter((id) => id !== p.id),
                                            };
                                          })
                                        }
                                        className="h-4 w-4 shrink-0 accent-[#D4AF37]"
                                      />
                                      {p.imagen && (
                                        <img
                                          src={urlImagen(p.imagen)}
                                          alt=""
                                          className="h-10 w-10 shrink-0 rounded object-cover"
                                        />
                                      )}
                                      <span className="truncate">{p.nombre}</span>
                                    </label>
                                  );
                                })}
                                {productos.length === 0 && (
                                  <div className="col-span-full rounded-lg border border-dashed border-oro-400/25 px-4 py-8 text-center">
                                    <IconoCaja className="mx-auto h-7 w-7 text-oro-400/50" />
                                    <p className="mt-2 text-xs text-marfil-100/50">
                                      Aún no hay productos en el catálogo.
                                    </p>
                                  </div>
                                )}
                              </div>
                              <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-[11px] font-medium text-emerald-300">
                                <IconoWhatsApp className="h-4 w-4 shrink-0 text-emerald-300" />
                                Estas piezas se ofrecen por WhatsApp desde el inicio.
                              </div>
                            </div>
                          ) : field.key === "banner_url" ? (
                            <div>
                              {typeof valor === "string" && valor && (
                                <img
                                  src={urlImagen(valor)}
                                  alt="Vista previa del banner"
                                  className="mt-2 h-32 w-full rounded-lg border border-oro-400/20 object-cover sm:h-36"
                                />
                              )}
                              <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-oro-400/50 bg-vino-950/60 px-4 py-3 text-center text-xs font-semibold text-oro-300 transition-all duration-200 hover:bg-oro-400/10 focus-within:ring-4 focus-within:ring-oro-400/20 motion-reduce:transition-none">
                                <IconoSubir className="h-4 w-4" />
                                {subiendoBanner ? "Subiendo…" : "Subir imagen desde el equipo"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={subiendoBanner}
                                  onChange={(e) => {
                                    const archivo = e.target.files?.[0];
                                    if (archivo) void subirBanner(archivo);
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                              {errorBanner && (
                                <p role="alert" className="mt-2 text-xs text-red-400">
                                  {errorBanner}
                                </p>
                              )}
                              <input
                                id={inputId}
                                type="text"
                                value={typeof valor === "string" ? valor : ""}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                placeholder={field.placeholder}
                                className={CLASE_CAMPO}
                              />
                            </div>
                          ) : field.type === "textarea" ? (
                            <textarea
                              id={inputId}
                              value={typeof valor === "string" ? valor : ""}
                              onChange={(e) =>
                                setEditForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              placeholder={field.placeholder}
                              className={`${CLASE_CAMPO} min-h-[72px] resize-y`}
                            />
                          ) : field.type === "number" ? (
                            <input
                              id={inputId}
                              type="number"
                              value={
                                typeof valor === "number" || typeof valor === "string" ? valor : ""
                              }
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  [field.key]: Number(e.target.value),
                                }))
                              }
                              placeholder={field.placeholder}
                              className={CLASE_CAMPO}
                            />
                          ) : (
                            <input
                              id={inputId}
                              type="text"
                              value={typeof valor === "string" ? valor : ""}
                              onChange={(e) =>
                                setEditForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              placeholder={field.placeholder}
                              className={CLASE_CAMPO}
                            />
                          )}
                          {field.help && <p className={CLASE_AYUDA}>{field.help}</p>}
                        </div>
                      );
                    })}
                  </div>

                  {errorConfig && (
                    <p role="alert" className="mt-4 text-xs text-red-400">
                      {errorConfig}
                    </p>
                  )}

                  <div className="mt-6 flex flex-col gap-3 border-t border-oro-400/15 pt-5 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() => void handleSaveConfig()}
                      disabled={guardandoConfig}
                      className={`${BOTON_PRIMARIO} w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto`}
                    >
                      {guardandoConfig ? "Guardando…" : "Guardar"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelarConfig}
                      className={`${BOTON_SECUNDARIO} w-full sm:w-auto`}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="relative">
        <button
          onClick={() => setShowAddMenu((prev) => !prev)}
          aria-expanded={showAddMenu}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-oro-400/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-oro-300 transition-all duration-200 hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
        >
          <IconoMas className="h-4 w-4" />
          Agregar sección
        </button>
        {showAddMenu && (
          <div className="absolute left-0 top-full z-20 mt-2 w-64 max-w-full rounded-xl border border-oro-400/30 bg-vino-900 p-1.5 shadow-xl">
            {ALL_COMPONENTS.filter((c) => !list.some((s) => s.component_name === c)).map((name) => {
              const IconoOpcion = ICONOS_SECCION[name];
              return (
                <button
                  key={name}
                  onClick={() => addSection(name)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-marfil-50 transition-all duration-200 hover:bg-oro-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/40 motion-reduce:transition-none"
                >
                  <IconoOpcion className="h-4 w-4 shrink-0 text-oro-300" />
                  {SECTION_LABELS[name]}
                </button>
              );
            })}
            {ALL_COMPONENTS.filter((c) => !list.some((s) => s.component_name === c)).length ===
              0 && (
              <p className="px-3 py-2.5 text-sm text-marfil-100/40">
                Todas las secciones ya están agregadas
              </p>
            )}
          </div>
        )}
      </div>

      {dirty && (
        <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-oro-400/30 bg-vino-950/95 p-4 backdrop-blur-sm">
          <span className="text-xs text-oro-300">Hay cambios sin guardar en el orden.</span>
          <button onClick={handleSave} className={BOTON_PRIMARIO}>
            Guardar Orden
          </button>
        </div>
      )}
    </div>
  );
}
