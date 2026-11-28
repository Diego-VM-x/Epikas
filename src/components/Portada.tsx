import { useState } from "react";
import { SEMILLA } from "../data/seed";
import { enlaceWhatsApp, type Producto } from "../types";

import { trackEvent } from "../lib/analytics";
import PrecioDual from "./PrecioDual";
import { usePortadaConfig } from "../hooks/usePortadaConfig";
import { mensajeEncargo, mensajePiezaDestacada } from "../lib/whatsappMensajes";
import { urlImagen } from "../lib/galeria";
import {
  IconoBendicion,
  IconoCamion,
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

/** Señales de confianza: franja compacta bajo el texto descriptivo. */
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
    <form onSubmit={handleSubmit} className="mx-auto mt-2 max-w-xl space-y-2 text-left">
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

/**
 * Portada en una sola columna centrada, sobre el banner configurable.
 *
 * Orden (idéntico en móvil y escritorio):
 * 1. frase principal · 2. logo + wordmark · 3. texto descriptivo ·
 * 4. los dos CTA · 5. hasta cinco piezas elegidas en `destacados_ids`.
 *
 * No hay vitrina de arco de catedral: el fondo es únicamente el banner.
 */
export default function Portada({ onExplorar, esAdmin, productos = [] }: PortadaProps) {
  const { config, updateField } = usePortadaConfig();
  const [editing, setEditing] = useState<string | null>(null);

  // El administrador elige las piezas; si algún id ya no existe se completa con el catálogo.
  // Nunca se muestran más de cinco, incluso si el panel guardó más ids.
  const elegidas = config.destacados_ids?.length
    ? config.destacados_ids
        .map((id) => productos.find((p) => p.id === id) ?? SEMILLA.find((p) => p.id === id))
        .filter((p): p is Producto => Boolean(p))
        .slice(0, 5)
    : [];
  const destacados: Producto[] = (elegidas.length ? elegidas : productos.slice(0, 5)).slice(0, 5);

  function handleSave(field: string, value: string) {
    updateField(field as keyof import("../hooks/usePortadaConfig").PortadaConfig, value);
    setEditing(null);
  }

  return (
    <section
      id="inicio"
      aria-label="Portada de Epikas"
      className="relative flex min-h-svh flex-col justify-center overflow-hidden border-b border-oro-500/20 px-4 pb-10 pt-24 text-white sm:px-6 sm:pt-28 lg:pb-12 lg:pt-32"
      style={{
        backgroundImage: `url('${config.banner_url || "/hero-banner.png"}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Velo de lectura: garantiza contraste sobre cualquier banner elegido */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-vino-950/90 via-vino-950/75 to-vino-950/95" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center gap-8 text-center sm:gap-10 lg:max-w-7xl">
        {/* Fila superior: frase principal (izquierda) y marca (derecha). En móvil se apilan. */}
        <div className="grid w-full grid-cols-1 items-center gap-8 sm:grid-cols-2 sm:gap-10">
          {/* 1 · Frase principal */}
          <div data-testid="hero-copia" className="flex flex-col items-center gap-4 text-center">
            {/* Insignias */}
            <div className="group relative flex flex-wrap items-center justify-center gap-2.5">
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
            <div className="group relative w-full">
              <h1 className="text-center font-display text-[clamp(2.75rem,6vw,5.5rem)] font-semibold leading-[1.12] tracking-wide text-white">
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
                <div className="mx-auto mt-3 max-w-xl space-y-2 text-left">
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
          </div>

          {/* 2 · Logo + nombre de la marca */}
          <div data-testid="hero-marca" className="flex flex-col items-center gap-3 text-center">
            <div className="group relative inline-flex flex-col items-center gap-2">
              <img
                data-testid="hero-logo"
                src="/logo-nuevo.png"
                alt="Epikas"
                className="h-14 w-auto sm:h-16"
              />
              <span className="font-display text-xl font-medium tracking-[0.3em] text-oro-200 sm:text-2xl">
                EPIKAS
              </span>
              <span className="font-quote text-xs italic text-marfil-200/85 sm:text-sm">
                Tu fe, hecha joya · Atelier sacro
              </span>
            </div>
          </div>
        </div>

        {/* 3 · Texto descriptivo, a ancho completo y centrado */}
        <div
          data-testid="hero-descripcion"
          className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 text-center"
        >
          <div className="group relative">
            <p className="text-center text-[clamp(1rem,1.4vw,1.2rem)] font-light leading-relaxed text-marfil-100">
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

          <div className="group relative">
            <p className="font-quote text-center text-sm italic leading-relaxed text-stone-200 sm:text-base">
              {config.escritura}
            </p>
            <span className="mt-0.5 block font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-oro-400">
              {config.referencia}
            </span>
            {esAdmin && (
              <EditButton
                onClick={() => setEditing(editing === "escritura" ? null : "escritura")}
              />
            )}
            {editing === "escritura" && (
              <div className="mx-auto mt-2 max-w-xl space-y-2 text-left">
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

          {/* Confianza */}
          <div className="group relative flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-stone-300">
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

          {/* Tres beneficios en fila compacta: sin huecos en móvil */}
          <div
            data-testid="hero-beneficios"
            aria-label="Por qué elegir Epikas"
            className="mt-1 grid w-full grid-cols-3 gap-2 sm:gap-3"
          >
            {BENEFICIOS.map(({ texto, detalle, Icono }) => (
              <div
                key={texto}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-oro-500/25 bg-vino-900/55 px-2 py-2.5 text-center backdrop-blur-sm transition hover:border-oro-400/60 hover:bg-vino-800/70 sm:py-3"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-oro-400/30 bg-oro-400/10 text-oro-300 sm:h-8 sm:w-8">
                  <Icono className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[10px] font-semibold leading-snug tracking-wide text-marfil-50 sm:text-[11px]">
                    {texto}
                  </span>
                  <span className="mt-0.5 hidden font-sans text-[10px] leading-relaxed text-marfil-100/65 lg:block">
                    {detalle}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4 · Dos CTA centrados */}
        <div
          data-testid="hero-cta"
          className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:items-center"
        >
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

        {/* 5 · Piezas que destacan: hasta cinco, elegidas por el administrador */}
        {productos.length > 0 && (
          <div data-testid="hero-destacado" className="w-full border-t border-oro-500/25 pt-6">
            <p
              data-testid="piezas-que-enamoran"
              className="text-center text-[11px] font-bold uppercase tracking-[0.26em] text-oro-300"
            >
              Piezas que enamoran hoy
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {destacados.map((p) => (
                <a
                  key={p.id}
                  href={enlaceWhatsApp(mensajePiezaDestacada(p.nombre))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col items-center gap-2 rounded-xl border border-oro-500/20 bg-vino-900/70 p-2.5 text-center transition hover:border-oro-400 hover:bg-vino-800"
                >
                  <img
                    src={urlImagen(p.imagen)}
                    alt={p.nombre}
                    className="h-24 w-full rounded-lg object-cover sm:h-28"
                    loading="lazy"
                  />
                  <span className="block w-full truncate font-display text-[11px] font-semibold text-white">
                    {p.nombre}
                  </span>
                  <PrecioDual precioUSD={p.precio} className="items-center text-xs text-oro-300" />
                  <span className="mt-0.5 inline-flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-oro-400 group-hover:text-white">
                    <IconoEnlace className="h-3.5 w-3.5" />
                    <span className="sr-only">Ver pieza</span>
                    <span aria-hidden="true">Ver pieza</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
