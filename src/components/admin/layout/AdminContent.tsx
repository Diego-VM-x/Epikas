import { type HTMLAttributes, forwardRef } from "react";

/**
 * Contenedor de contenido de una vista del admin.
 * Aplica márgenes estándar y título de página.
 */
export const AdminContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className = "", children, ...props }, ref) => (
    <div ref={ref} className={["w-full space-y-6 sm:space-y-8", className].join(" ")} {...props}>
      {children}
    </div>
  ),
);

AdminContent.displayName = "AdminContent";

/** Encabezado de una vista: título + descripción + acciones a la derecha. */
export function AdminVistaEncabezado({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string;
  descripcion?: string;
  acciones?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
          {titulo}
        </h2>
        {descripcion && (
          <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{descripcion}</p>
        )}
      </div>
      {acciones && <div className="flex gap-2">{acciones}</div>}
    </div>
  );
}
