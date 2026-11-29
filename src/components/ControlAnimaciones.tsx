import { useState } from "react";
import { activarAnimaciones, animacionesActivas } from "../lib/animaciones";

/** Opt-in explícito: permite animaciones aunque el sistema pida movimiento reducido. */
export default function ControlAnimaciones() {
  const [activo, setActivo] = useState(animacionesActivas);
  const etiqueta = activo ? "Animaciones activadas" : "Animaciones desactivadas";

  function alternar() {
    const siguiente = !activo;
    activarAnimaciones(siguiente);
    setActivo(siguiente);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("epikas:animaciones"));
    }
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={etiqueta}
      aria-pressed={activo}
      title={etiqueta}
      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-oro-500/30 bg-vino-900/90 px-3 text-oro-400 transition-colors hover:bg-oro-500 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400 focus-visible:ring-offset-2 focus-visible:ring-offset-vino-950"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M4 12a8 8 0 0 1 13.6-5.7" />
        <path d="M20 12a8 8 0 0 1-13.6 5.7" />
        <path d="M17.6 3.4v2.9h2.9" />
        <path d="M6.4 20.6v-2.9H3.5" />
        <circle cx="12" cy="12" r="2.2" />
      </svg>
    </button>
  );
}
