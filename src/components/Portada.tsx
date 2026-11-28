import { useState } from "react";
import { SEMILLA } from "../data/seed";
import { enlaceWhatsApp, type Producto } from "../types";

import { trackEvent } from "../lib/analytics";
import PrecioDual from "./PrecioDual";
import { usePortadaConfig } from "../hooks/usePortadaConfig";
import { mensajeEncargo, mensajePiezaDestacada } from "../lib/whatsappMensajes";
import { urlImagen } from "../lib/galeria";
import { IconoDestello, IconoEnlace, IconoExplorar, IconoWhatsApp } from "./icons";

interface PortadaProps {
  onExplorar: () => void;
  esAdmin?: boolean;
  productos?: Producto[];
}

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
      className="relative flex min-h-svh flex-col justify-center overflow-hidden border-b border-oro-500/20 pb-10 pt-24 text-white sm:pt-28 lg:pb-12 lg:pt-32"
      style={{
        backgroundImage: `url('${config.banner_url || "/hero-banner.png"}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Velo de lectura: garantiza contraste sobre cualquier banner elegido */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-vino-950/90 via-vino-950/75 to-vino-950/95" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center gap-8 px-4 text-center sm:gap-10 sm:px-6 lg:max-w-7xl lg:px-8">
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
                <IconoDestello className="h-3.5 w-3.5 text-oro-300" />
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
      </div>

      {/* 5 · Piezas que destacan: bloque a borde de pantalla, hermano del contenedor centrado */}
      {productos.length > 0 && (
        <div
          data-testid="hero-destacado"
          className="relative z-10 w-full border-t border-oro-500/25 bg-vino-950/45 py-6"
        >
          <p
            data-testid="piezas-que-enamoran"
            className="text-center text-[11px] font-bold uppercase tracking-[0.26em] text-oro-300"
          >
            Piezas que enamoran hoy
          </p>
          <div className="mt-4 grid grid-cols-1 gap-px border-y border-oro-500/15 bg-oro-500/15 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {destacados.map((p) => (
              <a
                key={p.id}
                href={enlaceWhatsApp(mensajePiezaDestacada(p.nombre))}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid grid-cols-[1.05fr_1fr] items-center gap-3 bg-vino-900/85 p-2.5 text-left transition hover:bg-vino-800 sm:p-3"
              >
                {/* Izquierda: la foto, centrada en un recuadro suave */}
                <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg bg-vino-950/80 sm:h-32">
                  <img
                    src={urlImagen(p.imagenes?.[0] ?? p.imagen)}
                    alt={p.nombre}
                    className="h-full w-full rounded-lg object-contain"
                    loading="lazy"
                  />
                </div>
                {/* Derecha: solo nombre, precio y acceso directo */}
                <div className="flex min-w-0 flex-col items-start gap-1.5">
                  <span className="block w-full truncate font-display text-xs font-semibold text-white sm:text-sm">
                    {p.nombre}
                  </span>
                  <PrecioDual precioUSD={p.precio} className="items-start text-xs text-oro-300" />
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-oro-400 group-hover:text-white">
                    <IconoEnlace className="h-3.5 w-3.5" />
                    <span className="sr-only">Ver pieza</span>
                    <span aria-hidden="true">Ver pieza</span>
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
