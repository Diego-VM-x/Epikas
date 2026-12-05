import { type HTMLAttributes, forwardRef } from "react";

/**
 * Sección del admin: agrupa un título de dominio, una descripción y el contenido.
 * Se usa dentro de AdminCard para dar jerarquía visual.
 */
export const AdminSection = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className = "", children, ...props }, ref) => (
    <div ref={ref} className={["space-y-4 sm:space-y-6", className].join(" ")} {...props}>
      {children}
    </div>
  ),
);

AdminSection.displayName = "AdminSection";

/** Etiqueta de dominio (Landing, Catálogo, etc.) */
export function AdminDominioEtiqueta({ dominio }: { dominio: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-800">
      {dominio}
    </span>
  );
}

/** Título de sección con acción opcional a la derecha. */
export function AdminSeccionTitulo({
  titulo,
  descripcion,
  accion,
}: {
  titulo: string;
  descripcion?: string;
  accion?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 sm:text-base">{titulo}</h3>
        {descripcion && <p className="mt-1 text-[12px] text-slate-500">{descripcion}</p>}
      </div>
      {accion && <div className="flex gap-2">{accion}</div>}
    </div>
  );
}
