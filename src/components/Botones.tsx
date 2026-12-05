import type { ReactNode } from "react";

/**
 * Sistema unificado de botones de Epikas.
 *
 * Un solo diseño para todas las llamadas a la acción de la tienda, siempre en
 * este orden dentro de una fila:
 *
 *   1. BotonPrincipal  → acción principal (dorado sólido, el color de la marca)
 *   2. BotonWhatsApp   → pedidos y contacto por WhatsApp (verde sólido)
 *   3. BotonSecundario → acción de apoyo (pastilla con contorno)
 *
 * Todas las variantes comparten: forma de pastilla, altura táctil mínima de
 * 44 px, mayúsculas con el mismo tracking y las utilidades de foco y
 * transición de la marca. Los tamaños solo cambian en el hero.
 */

const BASE =
  "control-suave foco-oro inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-[0.15em] transition duration-300 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-none";

const HERO = "min-h-14 px-7 text-sm tracking-[0.12em] sm:min-h-16";

interface PropsBoton {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  title?: string;
  disabled?: boolean;
}

interface PropsEnlace extends Omit<PropsBoton, "onClick" | "disabled"> {
  href: string;
  onClick?: () => void;
  tamano?: "md" | "hero";
}

function clases(tamano: "md" | "hero", extra?: string): string {
  return `${BASE} ${tamano === "hero" ? HERO : ""} ${extra ?? ""}`;
}

/** Acción principal: dorado sólido. */
export function BotonPrincipal({
  children,
  className = "",
  tamano = "md",
  ...resto
}: PropsBoton & { tamano?: "md" | "hero" }) {
  return (
    <button
      type="button"
      {...resto}
      className={clases(
        tamano,
        "bg-oro-400 text-vino-950 shadow-lg shadow-oro-400/25 hover:bg-oro-300 hover:shadow-oro-300/30",
      )}
    >
      {children}
    </button>
  );
}

/** Pedidos y contacto por WhatsApp: verde sólido (nunca emerald-600). */
export function BotonWhatsApp({
  children,
  className = "",
  tamano = "md",
  ...resto
}: PropsBoton & { tamano?: "md" | "hero" }) {
  return (
    <button
      type="button"
      {...resto}
      className={clases(
        tamano,
        "bg-emerald-700 text-white shadow-lg shadow-emerald-700/30 hover:bg-emerald-800 hover:shadow-emerald-800/40",
      )}
    >
      {children}
    </button>
  );
}

/** Acción de apoyo: pastilla con contorno. Tono claro para fondos claros. */
export function BotonSecundario({
  children,
  className = "",
  tono = "claro",
  ...resto
}: PropsBoton & { tono?: "claro" | "oscuro" }) {
  const colores =
    tono === "oscuro"
      ? "border border-oro-400/50 text-oro-300 hover:bg-oro-400 hover:text-vino-950"
      : "border border-stone-300 bg-white text-stone-700 hover:border-oro-400 hover:text-vino-900";
  return (
    <button type="button" {...resto} className={clases("md", colores + " " + className)}>
      {children}
    </button>
  );
}

/** Enlace externo o interno con el mismo diseño que BotonWhatsApp. */
export function EnlaceWhatsApp({
  children,
  className = "",
  tamano = "md",
  href,
  onClick,
  ariaLabel,
  title,
}: PropsEnlace) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
      className={clases(
        tamano,
        "bg-emerald-700 text-white shadow-lg shadow-emerald-700/30 hover:bg-emerald-800 hover:shadow-emerald-800/40 " +
          className,
      )}
    >
      {children}
    </a>
  );
}

/** Enlace interno o externo con el mismo diseño que BotonPrincipal. */
export function EnlacePrincipal({
  children,
  className = "",
  href,
  onClick,
  ariaLabel,
  title,
}: PropsEnlace) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
      className={clases(
        "md",
        "bg-oro-400 text-vino-950 shadow-lg shadow-oro-400/25 hover:bg-oro-300 hover:shadow-oro-300/30 " +
          className,
      )}
    >
      {children}
    </a>
  );
}
