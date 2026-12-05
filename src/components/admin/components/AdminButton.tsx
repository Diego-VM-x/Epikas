import { type ButtonHTMLAttributes, forwardRef } from "react";

/**
 * Botón primario del panel (acento azul profundo).
 * Usa fondo blanco con borde y texto del acento para mantener la paleta blanca.
 */
export const AdminButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className = "", disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled}
      type="button"
      className={[
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-solid border-current",
        "bg-white text-current px-5 py-2.5 text-sm font-semibold uppercase tracking-[0.12em]",
        "transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        "focus-visible:ring-offset-white disabled:opacity-50 disabled:cursor-not-allowed",
        "motion-reduce:transition-none",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  ),
);

AdminButton.displayName = "AdminButton";

/** Botón secundario (fondo gris muy claro, borde sutil). */
export function AdminButtonSecundario({
  className = "",
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      disabled={disabled}
      type="button"
      className={[
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-e2e8f0",
        "bg-white text-slate-600 px-5 py-2.5 text-sm font-semibold uppercase tracking-[0.12em]",
        "transition-all duration-200 hover:bg-slate-50 hover:border-slate-300",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        "focus-visible:ring-blue-900 disabled:opacity-50 disabled:cursor-not-allowed",
        "motion-reduce:transition-none",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}

/** Botón de peligro/eliminar (texto rojo suave, fondo transparente). */
export function AdminButtonPeligro({
  className = "",
  disabled,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      disabled={disabled}
      type="button"
      className={[
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-100",
        "bg-white text-red-700 px-5 py-2.5 text-sm font-semibold uppercase tracking-[0.12em]",
        "transition-all duration-200 hover:bg-red-50 hover:border-red-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        "focus-visible:ring-red-700 disabled:opacity-50 disabled:cursor-not-allowed",
        "motion-reduce:transition-none",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
