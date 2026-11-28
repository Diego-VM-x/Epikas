import React, { useEffect, useState } from "react";
import type { PageSection, Producto, SectionComponentName } from "../types";
import { SECTION_LABELS } from "../types";
import { IconoCerrar, IconoEditar, IconoMas, IconoSubir } from "./icons";
import { subirImagenAGaleria, urlImagen } from "../lib/galeria";

interface SectionManagerProps {
  sections: PageSection[];
  productos: Producto[];
  onToggle: (id: string) => void;
  onReorder: (sections: PageSection[]) => void;
  onUpdateConfig: (id: string, config_data: Record<string, unknown>) => void;
  onClose?: () => void;
}

const ALL_COMPONENTS: SectionComponentName[] = [
  "Portada",
  "Cinta",
  "Colecciones",
  "Catalogo",
  "Sacramentos",
  "Nosotros",
];

const ICONOS_SECCION: Record<string, string> = {
  Portada: "✦",
  Cinta: "✧",
  Colecciones: "◈",
  Catalogo: "▦",
  Sacramentos: "✍",
  Nosotros: "♡",
};

const CONFIG_FIELDS: Record<
  SectionComponentName,
  {
    key: string;
    label: string;
    type: "text" | "textarea" | "number" | "productos";
    placeholder?: string;
  }[]
> = {
  Portada: [
    { key: "titulo_linea1", label: "Título Línea 1", type: "text", placeholder: "TU FE," },
    { key: "titulo_linea2", label: "Título Línea 2", type: "text", placeholder: "HECHA" },
    { key: "titulo_joya", label: "Palabra destacada", type: "text", placeholder: "joya" },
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
    { key: "referencia", label: "Referencia", type: "text", placeholder: "— San Juan 8, 12" },
    { key: "badge1", label: "Badge 1", type: "text", placeholder: "Colección Sacra 2026" },
    { key: "badge2", label: "Badge 2", type: "text", placeholder: "Bendecida en el Taller" },
    {
      key: "banner_url",
      label: "Imagen de fondo del inicio",
      type: "text",
      placeholder: "/hero-banner.png o https://...",
    },
    {
      key: "destacados_ids",
      label: "Piezas que destacan hoy (elige las que quieras)",
      type: "productos",
    },
  ],
  Cinta: [
    {
      key: "frases",
      label: "Frases del marquesino (una por línea)",
      type: "textarea",
      placeholder: "Rosarios artesanales\nMedallas milagrosas\nCollares de fe",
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
      label: "Placeholder búsqueda",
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
    setEditingId(id);
    const defaults = SECTION_DEFAULTS[componentName] ?? {};
    setEditForm({ ...defaults, ...config });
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

  function handleSaveConfig() {
    if (editingId) {
      onUpdateConfig(editingId, editForm);
      setList((prev) =>
        prev.map((s) => (s.id === editingId ? { ...s, config_data: editForm } : s)),
      );
      setEditingId(null);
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
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-xl font-bold text-marfil-50 sm:text-2xl">
            Administrador de Secciones
          </h3>
          <p className="mt-1 text-xs text-marfil-100/50 sm:text-sm">
            Reordena y activa/desactiva las secciones de la landing
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950 sm:h-10 sm:w-10"
          >
            <IconoCerrar className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        )}
      </div>

      <p className="text-[10px] text-marfil-100/40 sm:text-xs">
        Arrastra las tarjetas para reordenar o usa las flechas.
      </p>

      <div className="space-y-2 sm:space-y-3">
        {list.map((section, idx) => (
          <React.Fragment key={section.id}>
            <div
              draggable
              onDragStart={() => handleDragStart(idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDragEnd={handleDragEnd}
              className={`flex items-center gap-2 rounded-xl border p-3 transition sm:gap-4 sm:p-4 ${
                dragIdx === idx
                  ? "border-oro-400 bg-oro-400/10 opacity-80"
                  : "border-oro-400/20 bg-vino-900/30 hover:border-oro-400/40"
              }`}
            >
              {/* Drag handle */}
              <div className="flex flex-col items-center gap-1">
                <svg
                  className="h-5 w-5 cursor-grab text-oro-400/60 active:cursor-grabbing"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                </svg>
              </div>

              {/* Order number */}
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-oro-400/20 text-xs font-bold text-oro-300">
                {idx + 1}
              </div>

              {/* Section info */}
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-oro-400/15 text-base text-oro-300">
                  {ICONOS_SECCION[section.component_name] ?? "•"}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-marfil-50">
                    {SECTION_LABELS[section.component_name] ?? section.component_name}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <p className="truncate text-xs text-marfil-100/40">{section.component_name}</p>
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

              {/* Visibility toggle */}
              <button
                onClick={() => handleToggle(section.id)}
                className={`relative h-7 w-12 rounded-full transition ${
                  section.is_active ? "bg-oro-400" : "bg-stone-600"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    section.is_active ? "translate-x-5" : "translate-x-0.5"
                  }`}
                />
              </button>

              {/* Move buttons */}
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => moveUp(idx)}
                  disabled={idx === 0}
                  className="flex h-6 w-6 items-center justify-center rounded bg-stone-700 text-xs text-marfil-100 transition hover:bg-oro-400 hover:text-vino-950 disabled:opacity-30"
                >
                  ▲
                </button>
                <button
                  onClick={() => moveDown(idx)}
                  disabled={idx === list.length - 1}
                  className="flex h-6 w-6 items-center justify-center rounded bg-stone-700 text-xs text-marfil-100 transition hover:bg-oro-400 hover:text-vino-950 disabled:opacity-30"
                >
                  ▼
                </button>
              </div>

              {/* Edit config button */}
              <button
                onClick={() => openEdit(section.id, section.component_name, section.config_data)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950"
                title="Configurar"
              >
                <IconoEditar className="h-4 w-4" />
              </button>
            </div>

            {editingId === section.id && (
              <div className="mt-2 rounded-xl border border-oro-400/30 bg-vino-900/50 p-3 space-y-3 sm:p-4">
                <h4 className="text-xs font-semibold text-oro-300 sm:text-sm">
                  Configurar {SECTION_LABELS[section.component_name]}
                </h4>
                {CONFIG_FIELDS[section.component_name]?.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-marfil-100/50">
                      {field.label}
                    </label>
                    {field.type === "productos" ? (
                      <div>
                        <p className="mt-1 text-[11px] text-marfil-100/50">
                          Marca las piezas que aparecerán en «Piezas que enamoran hoy».Si no eliges
                          ninguna, se muestran las tres primeras del catálogo.
                        </p>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {productos.map((p) => {
                            const seleccionados = Array.isArray(editForm[field.key])
                              ? (editForm[field.key] as string[])
                              : [];
                            const activo = seleccionados.includes(p.id);
                            return (
                              <label
                                key={p.id}
                                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-xs transition ${
                                  activo
                                    ? "border-oro-400 bg-oro-400/15 text-marfil-50"
                                    : "border-oro-400/20 text-marfil-100/60 hover:border-oro-400/50"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={activo}
                                  onChange={(e) =>
                                    setEditForm((prev) => {
                                      const actuales = Array.isArray(prev[field.key])
                                        ? (prev[field.key] as string[])
                                        : [];
                                      return {
                                        ...prev,
                                        [field.key]: e.target.checked
                                          ? [...actuales, p.id]
                                          : actuales.filter((id) => id !== p.id),
                                      };
                                    })
                                  }
                                  className="h-4 w-4 accent-[#D4AF37]"
                                />
                                <img
                                  src={urlImagen(p.imagen)}
                                  alt=""
                                  className="h-9 w-9 rounded object-cover"
                                />
                                <span className="truncate">{p.nombre}</span>
                              </label>
                            );
                          })}
                          {productos.length === 0 && (
                            <p className="text-xs text-marfil-100/50">Aún no hay productos.</p>
                          )}
                        </div>
                      </div>
                    ) : field.key === "banner_url" ? (
                      <div>
                        {String(editForm[field.key] ?? "") && (
                          <img
                            src={urlImagen(String(editForm[field.key]))}
                            alt="Vista previa del banner"
                            className="mt-2 h-28 w-full rounded-lg object-cover"
                          />
                        )}
                        <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-oro-400/50 bg-vino-950/60 px-4 py-3 text-xs font-semibold text-oro-300 transition hover:bg-oro-400/10">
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
                        {errorBanner && <p className="mt-2 text-xs text-red-400">{errorBanner}</p>}
                        <input
                          type="text"
                          value={String(editForm[field.key] ?? "")}
                          onChange={(e) =>
                            setEditForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                          }
                          placeholder={field.placeholder}
                          className="mt-2 w-full rounded-lg border border-stone-600 bg-stone-800 px-3 py-2 text-sm text-marfil-50 outline-none transition placeholder:text-stone-500 focus:border-oro-400 focus:ring-2 focus:ring-oro-400/20"
                        />
                      </div>
                    ) : field.type === "textarea" ? (
                      <textarea
                        value={String(editForm[field.key] ?? "")}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-stone-600 bg-stone-800 px-3 py-2 text-sm text-marfil-50 outline-none transition placeholder:text-stone-500 focus:border-oro-400 focus:ring-2 focus:ring-oro-400/20 min-h-[60px] resize-y"
                      />
                    ) : field.type === "number" ? (
                      <input
                        type="number"
                        value={String(editForm[field.key] ?? "")}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
                        }
                        className="mt-1 w-full rounded-lg border border-stone-600 bg-stone-800 px-3 py-2 text-sm text-marfil-50 outline-none transition placeholder:text-stone-500 focus:border-oro-400 focus:ring-2 focus:ring-oro-400/20"
                      />
                    ) : (
                      <input
                        type="text"
                        value={String(editForm[field.key] ?? "")}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-stone-600 bg-stone-800 px-3 py-2 text-sm text-marfil-50 outline-none transition placeholder:text-stone-500 focus:border-oro-400 focus:ring-2 focus:ring-oro-400/20"
                      />
                    )}
                  </div>
                ))}
                <div className="flex gap-2 pt-2 sm:gap-3">
                  <button
                    onClick={handleSaveConfig}
                    className="rounded-full bg-oro-400 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-vino-950 transition hover:bg-oro-300 sm:px-6 sm:text-xs sm:tracking-[0.16em]"
                  >
                    Guardar
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="rounded-full border border-stone-600 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-marfil-100/60 transition hover:border-stone-400 sm:px-6 sm:text-xs sm:tracking-[0.16em]"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="relative">
        <button
          onClick={() => setShowAddMenu(!showAddMenu)}
          className="flex items-center gap-2 rounded-full border border-oro-400/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-oro-300 transition hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950"
        >
          <IconoMas className="h-4 w-4" />
          Agregar Sección
        </button>
        {showAddMenu && (
          <div className="absolute left-0 top-full z-10 mt-2 w-64 rounded-xl border border-oro-400/30 bg-vino-900 shadow-xl">
            {ALL_COMPONENTS.filter((c) => !list.some((s) => s.component_name === c)).map((name) => (
              <button
                key={name}
                onClick={() => addSection(name)}
                className="block w-full px-4 py-3 text-left text-sm text-marfil-50 transition hover:bg-oro-400/20 first:rounded-t-xl last:rounded-b-xl"
              >
                {SECTION_LABELS[name]}
              </button>
            ))}
            {ALL_COMPONENTS.filter((c) => !list.some((s) => s.component_name === c)).length ===
              0 && (
              <p className="px-4 py-3 text-sm text-marfil-100/40">
                Todas las secciones ya están agregadas
              </p>
            )}
          </div>
        )}
      </div>

      {dirty && (
        <div className="sticky bottom-0 flex items-center justify-between rounded-xl border border-oro-400/30 bg-vino-950/95 p-4 backdrop-blur-sm">
          <span className="text-xs text-oro-300">Hay cambios sin guardar</span>
          <button
            onClick={handleSave}
            className="rounded-full bg-oro-400 px-8 py-3 text-sm font-semibold uppercase tracking-[0.16em] text-vino-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-oro-300"
          >
            Guardar Orden
          </button>
        </div>
      )}
    </div>
  );
}
