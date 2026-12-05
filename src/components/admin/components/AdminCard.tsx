import { type HTMLAttributes, forwardRef } from "react";

/**
 * Tarjeta blanca con borde sutil. Unidad base de cada sección del admin.
 * Fondo #ffffff, borde #e2e8f0, radio 0.75rem.
 */
export const AdminCard = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className = "", children, ...props }, ref) => (
    <div
      ref={ref}
      className={[
        "rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm",
        "transition-all duration-200 hover:border-slate-300",
        "motion-reduce:transition-none",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </div>
  ),
);

AdminCard.displayName = "AdminCard";

/** Cabecera de una tarjeta: título + descripción opcional. */
export function AdminCardHeader({
  titulo,
  descripcion,
  className = "",
}: {
  titulo: string;
  descripcion?: string;
  className?: string;
}) {
  return (
    <div
      className={["flex flex-col gap-1 pb-4 border-b border-slate-100 sm:pb-5", className].join(
        " ",
      )}
    >
      <h3 className="text-sm font-semibold text-slate-900 sm:text-base">{titulo}</h3>
      {descripcion && <p className="text-[12px] leading-relaxed text-slate-500">{descripcion}</p>}
    </div>
  );
}

/** Cuerpo de una tarjeta con relleno estándar. */
export function AdminCardBody({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={["pt-5 sm:pt-6", className].join(" ")}>{children}</div>;
}

/** Pie de una tarjeta con acciones alineadas a la derecha. */
export function AdminCardFooter({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={[
        "mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-end",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}
