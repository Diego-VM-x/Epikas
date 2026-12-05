import { useEffect, useState } from "react";
import { alternarAnimaciones, animacionesActivas } from "../lib/animaciones";

const EXPLICACION = "Activa/desactiva animaciones incluso si el sistema pide reducir movimiento";

interface ControlAnimacionesProps {
  /** La cabecera usa un nombre propio para no duplicar el del control del pie. */
  nombreAccesible?: string;
  /** Variante compacta (solo icono) para la barra de acciones de la cabecera. */
  compacto?: boolean;
  /** Clases extra: la cabecera le inyecta su pastilla compartida. */
  className?: string;
}

/** Opt-in explícito: permite animaciones aunque el sistema pida movimiento reducido. */
export default function ControlAnimaciones({
  nombreAccesible,
  compacto = false,
  className = "",
}: ControlAnimacionesProps = {}) {
  const [activo, setActivo] = useState(animacionesActivas);
  const etiqueta = activo ? "Animaciones activadas" : "Animaciones desactivadas";

  // Varias instancias (cabecera, pie, menú móvil) deben reflejar el mismo estado.
  useEffect(() => {
    const alCambiar = () => setActivo(animacionesActivas());
    if (typeof window === "undefined") return;
    window.addEventListener("epikas:animaciones", alCambiar);
    return () => window.removeEventListener("epikas:animaciones", alCambiar);
  }, []);

  function alternar() {
    setActivo(alternarAnimaciones());
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={nombreAccesible ?? etiqueta}
      aria-pressed={activo}
      title={`${EXPLICACION}. Estado actual: ${etiqueta.toLowerCase()}.`}
      className={`inline-flex min-h-11 items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400 focus-visible:ring-offset-2 focus-visible:ring-offset-vino-950 ${
        compacto
          ? `h-11 w-11 shrink-0 rounded-full p-2.5 ${className}`
          : `gap-2 rounded-lg border-oro-500/30 bg-vino-900/90 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-oro-400 hover:bg-oro-500 hover:text-vino-950 ${className}`
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 shrink-0"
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
      {!compacto && <span>{activo ? "Activadas" : "Desactivadas"}</span>}
    </button>
  );
}
