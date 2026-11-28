import { useState } from "react";
import { SEMILLA } from "../data/seed";
import { enlaceWhatsApp, formatearPrecio, type Producto } from "../types";

import { trackEvent } from "../lib/analytics";
import PrecioDual from "./PrecioDual";
import { usePortadaConfig } from "../hooks/usePortadaConfig";
import { mensajeEncargo, mensajePiezaDestacada } from "../lib/whatsappMensajes";
import { urlImagen } from "../lib/galeria";
import {
  IconoBendicion,
  IconoCamion,
  IconoCheck,
  IconoDestello,
  IconoEnlace,
  IconoExplorar,
  IconoGema,
  IconoWhatsApp,
} from "./icons";

interface PortadaProps {
  onExplorar: () => void;
  esAdmin?: boolean;
  productos?: Producto[];
}

/** Franja de conversión: ocupa el hueco central del hero en escritorio. */
const BENEFICIOS = [
  {
    texto: "Bendecida en el taller",
    detalle: "Cada pieza, consagrada en oración",
    Icono: IconoBendicion,
  },
  {
    texto: "Plata .925 y oro 18k",
    detalle: "Materiales nobles, sin excepciones",
    Icono: IconoGema,
  },
  {
    texto: "Envío a todo Venezuela",
    detalle: "Rastreable, hasta tu puerta",
    Icono: IconoCamion,
  },
] as const;

function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="ml-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-oro-500/30 bg-vino-900/80 text-oro-400 opacity-0 shadow-sm transition group-hover:opacity-100 hover:border-oro-400 hover:text-oro-300"
      title="Editar"
    >
      <svg
        className="h-3 w-3"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
        />
      </svg>
    </button>
  );
}

function InlineEdit({
  value,
  onSave,
  onCancel,
  multiline = false,
}: {
  value: string;
  onSave: (v: string) => void;
  onCancel: () => void;
  multiline?: boolean;
}) {
  const [draft, setDraft] = useState(value);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (draft.trim()) onSave(draft.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 space-y-2">
      {multiline ? (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          autoFocus
          className="w-full rounded-lg border border-oro-500/40 bg-vino-950/90 px-3 py-2 text-sm text-white placeholder-stone-400 outline-none focus:border-oro-400 focus:ring-1 focus:ring-oro-400/50"
        />
      ) : (
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoFocus
          className="w-full rounded-lg border border-oro-500/40 bg-vino-950/90 px-3 py-2 text-sm text-white placeholder-stone-400 outline-none focus:border-oro-400 focus:ring-1 focus:ring-oro-400/50"
        />
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          className="rounded-md bg-oro-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-vino-950 hover:bg-oro-400"
        >
          Guardar
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-stone-600 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-stone-300 hover:border-stone-400 hover:text-white"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default function Portada({ onExplorar, esAdmin, productos = [] }: PortadaProps) {
  const { config, updateField } = usePortadaConfig();
  const [editing, setEditing] = useState<string | null>(null);

  const pieza = config.producto_destacado_id
    ? productos.find((p) => p.id === config.producto_destacado_id) || SEMILLA[0]
    : SEMILLA[0];

  // El administrador elige las piezas; si algún id ya no existe se completa con el catálogo.
  const elegidas = config.destacados_ids?.length
    ? config.destacados_ids
        .map((id) => productos.find((p) => p.id === id) ?? SEMILLA.find((p) => p.id === id))
        .filter((p): p is Producto => Boolean(p))
    : [];
  const destacados: Producto[] = elegidas.length ? elegidas : productos.slice(0, 3);

  function handleSave(field: string, value: string) {
    updateField(field as keyof import("../hooks/usePortadaConfig").PortadaConfig, value);
    setEditing(null);
  }

  return (
    <section
      id="inicio"
      className="relative flex min-h-svh flex-col justify-center overflow-hidden border-b border-oro-500/20 pb-10 pt-24 text-white sm:pt-28 lg:pb-12 lg:pt-32"
      style={{
        backgroundImage: `url('${config.banner_url || "/hero-banner.png"}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Velo de lectura: garantiza contraste sobre cualquier banner elegido */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-vino-950/90 via-vino-950/70 to-vino-950/95" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(212,175,55,0.10),transparent_60%)]" />

      {/* Ambient glows */}
      <div className="pointer-events-none absolute -top-24 left-1/4 h-[420px] w-[420px] rounded-full bg-oro-600/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-10 h-80 w-80 rounded-full bg-vino-700/25 blur-3xl" />

      {/*
        Grid de tres zonas en escritorio: copia/CTA (6 col) · franja de valor (2 col) ·
        vitrina (4 col). En móvil todo se apila en orden: copia → beneficios → firma → vitrina.
      */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-start gap-6 px-4 sm:gap-8 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-x-10 lg:gap-y-8 lg:px-8 xl:max-w-[1600px] 2xl:max-w-[1920px]">
        {/* 1 · Izquierda, fila 1: insignias, titular, propuesta y CTA principal */}
        <div
          data-testid="hero-copia"
          className="flex flex-col gap-4 text-center lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:items-start lg:text-left"
        >
          {/* Insignias */}
          <div className="group relative flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
            <span className="inline-flex items-center space-x-2 rounded-full border border-oro-500/50 bg-vino-800/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-oro-300 shadow-sm">
              <IconoDestello className="h-3 w-3 text-oro-400" />
              <span>{config.badge1}</span>
              {esAdmin && (
                <EditButton onClick={() => setEditing(editing === "badge1" ? null : "badge1")} />
              )}
            </span>
            {editing === "badge1" && (
              <InlineEdit
                value={config.badge1}
                onSave={(v) => handleSave("badge1", v)}
                onCancel={() => setEditing(null)}
              />
            )}
            <span className="inline-flex items-center space-x-2 rounded-full border border-oro-500/30 bg-oro-500/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-oro-200">
              <IconoBendicion className="h-3.5 w-3.5 text-oro-300" />
              <span>{config.badge2}</span>
              {esAdmin && (
                <EditButton onClick={() => setEditing(editing === "badge2" ? null : "badge2")} />
              )}
            </span>
            {editing === "badge2" && (
              <InlineEdit
                value={config.badge2}
                onSave={(v) => handleSave("badge2", v)}
                onCancel={() => setEditing(null)}
              />
            )}
          </div>

          {/* Titular */}
          <div className="group relative">
            <h1 className="font-display text-[clamp(2.75rem,6vw,5.5rem)] font-semibold leading-[1.12] tracking-wide text-white">
              {config.titulo_linea1}
              <br />
              {config.titulo_linea2}{" "}
              <span className="italic-gold font-serif lowercase tracking-normal text-oro-400">
                {config.titulo_joya}
              </span>
            </h1>
            {esAdmin && (
              <EditButton onClick={() => setEditing(editing === "titulo" ? null : "titulo")} />
            )}
            {editing === "titulo" && (
              <div className="mt-3 space-y-2">
                <InlineEdit
                  value={config.titulo_linea1}
                  onSave={(v) => handleSave("titulo_linea1", v)}
                  onCancel={() => setEditing(null)}
                />
                <input
                  type="text"
                  value={config.titulo_linea2}
                  onChange={(e) => updateField("titulo_linea2", e.target.value)}
                  placeholder="Línea 2"
                  className="w-full rounded-lg border border-oro-500/40 bg-vino-950/90 px-3 py-2 text-sm text-white placeholder-stone-400 outline-none focus:border-oro-400 focus:ring-1 focus:ring-oro-400/50"
                />
                <input
                  type="text"
                  value={config.titulo_joya}
                  onChange={(e) => updateField("titulo_joya", e.target.value)}
                  placeholder="Palabra destacada"
                  className="w-full rounded-lg border border-oro-500/40 bg-vino-950/90 px-3 py-2 text-sm text-white placeholder-stone-400 outline-none focus:border-oro-400 focus:ring-1 focus:ring-oro-400/50"
                />
                <button
                  onClick={() => setEditing(null)}
                  className="rounded-md bg-oro-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-vino-950 hover:bg-oro-400"
                >
                  Listo
                </button>
              </div>
            )}
          </div>

          {/* Subtítulo y Escritura */}
          <div className="space-y-3">
            <div className="group relative mx-auto max-w-xl lg:mx-0">
              <p className="text-[clamp(1rem,1.4vw,1.2rem)] font-light leading-relaxed text-marfil-100">
                {config.subtitulo}
              </p>
              {esAdmin && (
                <EditButton
                  onClick={() => setEditing(editing === "subtitulo" ? null : "subtitulo")}
                />
              )}
              {editing === "subtitulo" && (
                <InlineEdit
                  value={config.subtitulo}
                  onSave={(v) => handleSave("subtitulo", v)}
                  onCancel={() => setEditing(null)}
                  multiline
                />
              )}
            </div>
            <div className="group relative mx-auto max-w-lg border-l-2 border-oro-500/50 py-0.5 pl-3 lg:mx-0">
              <p className="font-serif text-sm italic leading-relaxed text-stone-200">
                {config.escritura}
              </p>
              <span className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-oro-400">
                {config.referencia}
              </span>
              {esAdmin && (
                <EditButton
                  onClick={() => setEditing(editing === "escritura" ? null : "escritura")}
                />
              )}
              {editing === "escritura" && (
                <div className="mt-2 space-y-2">
                  <InlineEdit
                    value={config.escritura}
                    onSave={(v) => handleSave("escritura", v)}
                    onCancel={() => setEditing(null)}
                  />
                  <input
                    type="text"
                    value={config.referencia}
                    onChange={(e) => updateField("referencia", e.target.value)}
                    placeholder="Referencia"
                    className="w-full rounded-lg border border-oro-500/40 bg-vino-950/90 px-3 py-2 text-sm text-white placeholder-stone-400 outline-none focus:border-oro-400 focus:ring-1 focus:ring-oro-400/50"
                  />
                  <button
                    onClick={() => setEditing(null)}
                    className="rounded-md bg-oro-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-vino-950 hover:bg-oro-400"
                  >
                    Listo
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* CTA: uno principal (oro) y uno secundario (WhatsApp) */}
          <div className="flex flex-col items-stretch justify-center gap-3 pt-1 sm:flex-row sm:items-center lg:justify-start">
            <button
              onClick={() => {
                trackEvent("Explorar Catálogo");
                onExplorar();
              }}
              title="Explorar catálogo sacro"
              className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-oro-500 via-oro-400 to-oro-500 px-7 text-sm font-bold uppercase tracking-[0.12em] text-vino-950 shadow-lg shadow-oro-500/25 transition hover:brightness-110 sm:min-h-16"
            >
              <IconoExplorar className="h-5 w-5" />
              <span>Explorar catálogo</span>
            </button>
            <a
              href={enlaceWhatsApp(mensajeEncargo())}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-full border border-oro-500/50 bg-vino-900/70 px-7 text-sm font-semibold uppercase tracking-[0.12em] text-marfil-100 shadow-lg transition hover:border-oro-400 hover:bg-vino-800 sm:min-h-16"
            >
              <IconoWhatsApp className="h-5 w-5 text-emerald-400" />
              <span>Encargo personalizado</span>
            </a>
          </div>

          {/* Confianza */}
          <div className="group relative flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs text-stone-300 lg:justify-start">
            <div className="inline-flex items-center space-x-2 rounded-lg border border-oro-500/20 bg-vino-950/70 px-3 py-1.5">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span className="text-[11px] font-medium text-marfil-200">{config.taller_texto}</span>
              {esAdmin && (
                <EditButton
                  onClick={() => setEditing(editing === "taller_texto" ? null : "taller_texto")}
                />
              )}
            </div>
            {editing === "taller_texto" && (
              <InlineEdit
                value={config.taller_texto}
                onSave={(v) => handleSave("taller_texto", v)}
                onCancel={() => setEditing(null)}
              />
            )}
            <span className="font-serif text-[11px] italic text-oro-300">
              Artesanía Mexicana de Fe
            </span>
          </div>
        </div>

        {/*
          2 · Franja de valor: en móvil aparece justo bajo el CTA (3 tiles en fila);
          en lg+ se convierte en una columna vertical que ocupa el hueco central.
        */}
        <div
          data-testid="hero-beneficios"
          aria-label="Por qué elegir Epikas"
          className="grid grid-cols-3 gap-2 sm:gap-3 lg:col-span-2 lg:col-start-7 lg:row-span-2 lg:grid-cols-1 lg:gap-3"
        >
          {BENEFICIOS.map(({ texto, detalle, Icono }) => (
            <div
              key={texto}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-oro-500/25 bg-vino-900/55 px-2 py-2.5 text-center backdrop-blur-sm transition hover:border-oro-400/60 hover:bg-vino-800/70 sm:py-3 lg:gap-2 lg:px-2.5 lg:py-3.5"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-oro-400/30 bg-oro-400/10 text-oro-300 sm:h-8 sm:w-8">
                <Icono className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-[10px] font-semibold leading-snug tracking-wide text-marfil-50 sm:text-[11px] lg:text-xs">
                  {texto}
                </span>
                <span className="mt-0.5 hidden font-sans text-[10px] leading-relaxed text-marfil-100/65 lg:block">
                  {detalle}
                </span>
              </span>
            </div>
          ))}
        </div>

        {/* 3 · Izquierda, fila 2: firma de marca y miniaturas reales */}
        <div className="flex flex-col gap-4 lg:col-span-6 lg:col-start-1 lg:row-start-2">
          {/* Firma de marca dentro del hero: logo, wordmark y tagline (no repetición del header) */}
          <div className="group relative mx-auto flex w-full max-w-md flex-col items-center gap-1.5 border-t border-oro-500/25 pt-4 lg:mx-0 lg:items-start">
            <div className="flex items-center gap-3">
              <img
                data-testid="hero-logo"
                src="/logo-nuevo.png"
                alt="Epikas"
                className="h-10 w-auto opacity-95 drop-shadow-[0_4px_14px_rgba(212,175,55,0.45)] sm:h-12"
              />
              <span className="h-9 w-px bg-oro-400/40" aria-hidden="true" />
              <span className="flex flex-col">
                <span className="font-display text-lg font-medium tracking-[0.3em] text-oro-200 sm:text-xl">
                  EPIKAS
                </span>
                <span className="font-quote text-xs italic text-marfil-200/85 sm:text-sm">
                  Tu fe, hecha joya · Atelier sacro
                </span>
              </span>
            </div>
          </div>

          {/* Miniaturas reales: la persona ve una pieza y su precio en el primer minuto */}
          {productos.length > 0 && (
            <div
              data-testid="hero-destacado"
              className="mx-auto w-full max-w-3xl rounded-2xl border border-oro-500/25 bg-vino-950/60 p-4 backdrop-blur-sm lg:mx-0"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-oro-300">
                Piezas que enamoran hoy
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {destacados.map((p) => (
                  <a
                    key={p.id}
                    href={enlaceWhatsApp(mensajePiezaDestacada(p.nombre))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-xl border border-oro-500/20 bg-vino-900/70 p-2.5 text-left transition hover:border-oro-400 hover:bg-vino-800"
                  >
                    <img
                      src={urlImagen(p.imagen)}
                      alt={p.nombre}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover"
                      loading="lazy"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-[11px] font-semibold text-white">
                        {p.nombre}
                      </span>
                      <PrecioDual precioUSD={p.precio} className="text-xs text-oro-300" />
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-oro-400 group-hover:text-white">
                        <IconoEnlace className="h-3.5 w-3.5" />
                        <span className="sr-only">Ver pieza</span>
                        <span aria-hidden="true">Ver pieza</span>
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 4 · Derecha: vitrina de arco de catedral (ocupa las dos filas en escritorio) */}
        <div
          data-testid="hero-vitrina"
          className="relative flex justify-center lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1 lg:justify-end"
        >
          {esAdmin && (
            <div className="absolute right-0 top-0 z-20">
              <button
                onClick={() =>
                  setEditing(editing === "producto_destacado" ? null : "producto_destacado")
                }
                className="inline-flex h-7 items-center gap-1.5 rounded-full border border-oro-500/30 bg-vino-900/90 px-3 text-[10px] font-semibold text-oro-300 shadow-md transition hover:border-oro-400 hover:text-oro-200"
              >
                <svg
                  className="h-3 w-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                  />
                </svg>
                Cambiar pieza
              </button>
              {editing === "producto_destacado" && (
                <div className="mt-2 w-64 rounded-lg border border-oro-500/30 bg-vino-950/95 p-3 shadow-xl backdrop-blur-sm">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-oro-400">
                    Pieza destacada
                  </p>
                  <select
                    value={config.producto_destacado_id || ""}
                    onChange={(e) => {
                      updateField("producto_destacado_id", e.target.value || null);
                      setEditing(null);
                    }}
                    className="w-full rounded-lg border border-oro-500/40 bg-vino-900/80 px-2.5 py-2 text-xs text-white outline-none focus:border-oro-400 focus:ring-1 focus:ring-oro-400/50"
                  >
                    <option value="">Por defecto (SEMILLA)</option>
                    {productos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} — {formatearPrecio(p.precio)}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => setEditing(null)}
                    className="mt-2 w-full rounded-md border border-stone-600 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-300 hover:border-stone-400 hover:text-white"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="relative w-full max-w-sm lg:max-w-md">
            {/* Outer halo */}
            <div
              className="pointer-events-none absolute -inset-2 rounded-b-3xl border border-gold-400/30 blur-[1px]"
              style={{ borderRadius: "16rem 16rem 0.75rem 0.75rem" }}
            />
            {/* Frame */}
            <div
              className="group relative border-2 border-oro-500/50 p-2.5 shadow-2xl"
              style={{
                borderRadius: "15.5rem 15.5rem 0.5rem 0.5rem",
                background:
                  "linear-gradient(to bottom, rgba(212,175,55,0.2), rgba(51,16,29,0.6) 50%, #14050b)",
              }}
            >
              <div
                className="relative overflow-hidden bg-stone-950 aspect-[3/4]"
                style={{ borderRadius: "14.8rem 14.8rem 0.5rem 0.5rem" }}
              >
                <img
                  src={urlImagen(pieza.imagen)}
                  alt={pieza.nombre}
                  className="h-full w-full object-cover object-center transition duration-700 ease-out group-hover:scale-105"
                  loading="eager"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14050B]/90 via-transparent to-black/30" />
              </div>

              {/* Tarjeta inferior */}
              <div className="absolute bottom-6 inset-x-6 z-10 rounded-xl border border-oro-500/40 bg-vino-950/85 p-3 text-left backdrop-blur-md">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-[9px] font-bold uppercase tracking-[0.22em] text-oro-400">
                      Pieza Maestra del Mes
                    </span>
                    <h4 className="font-display mt-0.5 truncate text-sm font-semibold tracking-wide text-white">
                      {pieza.nombre} · {pieza.material}
                    </h4>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-stone-300">
                      {pieza.descripcion}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <PrecioDual
                      precioUSD={pieza.precio}
                      className="text-right text-oro-300"
                      classNamePequeno="text-stone-400"
                    />
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-oro-500/20 pt-2 text-[10px]">
                  <span className="flex items-center space-x-1 text-stone-300">
                    <IconoCheck className="h-3.5 w-3.5 text-oro-400" />
                    <span>Garantía de por vida</span>
                  </span>
                  <a
                    href={enlaceWhatsApp(mensajePiezaDestacada(pieza.nombre))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 font-bold uppercase tracking-wider text-emerald-300 transition hover:text-emerald-200"
                  >
                    <IconoWhatsApp className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Pedir por WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
