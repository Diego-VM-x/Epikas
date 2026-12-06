import { type HTMLAttributes, forwardRef } from "react";

/**
 * Contenedor de contenido de una vista del admin.
 * Fondo blanco con bordes suaves, padding generoso y espaciado entre secciones.
 */
export const AdminContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className = "", children, ...props }, ref) => (
    <div ref={ref} className={["p-6 sm:p-8 lg:p-10 space-y-8", className].join(" ")} {...props}>
      {children}
    </div>
  ),
);

AdminContent.displayName = "AdminContent";

/**
 * Encabezado de una vista: título + descripción + acciones a la derecha.
 * Incluye una línea divisoria suave al final.
 */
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
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 pb-6 border-b border-[#E8DFD1]">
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

/**
 * Sección de contenido con borde suave y fondo blanco para agrupar campos relacionados.
 */
export function AdminSeccion({
  titulo,
  descripcion,
  children,
}: {
  titulo?: string;
  descripcion?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-[#E8DFD1] rounded-xl bg-white p-6 sm:p-8">
      {titulo && (
        <div className="mb-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 mb-2">
            {titulo}
          </h3>
          {descripcion && <p className="text-[12px] text-slate-500">{descripcion}</p>}
        </div>
      )}
      <div className="space-y-4">{children}</div>
    </div>
  );
}

/**
 * Etiqueta de dominio (Landing, Catálogo, etc.) - versión mejorada con línea suave.
 */
export function AdminDominioEtiqueta({ dominio }: { dominio: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-800">
      {dominio}
    </span>
  );
}

/**
 * Título de sección con acción opcional a la derecha - versión mejorada.
 */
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
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mb-6">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
          {titulo}
        </h3>
        {descripcion && (
          <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{descripcion}</p>
        )}
      </div>
      {accion && <div className="flex gap-2">{accion}</div>}
    </div>
  );
}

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

/**
 * Fila divisoria con línea de color suave (oro o vino).
 */
export function Separador({ color = "oro" }: { color?: "oro" | "vino" | "slate" }) {
  const colorClase =
    color === "oro" ? "border-oro-200" : color === "vino" ? "border-vino-200" : "border-slate-100";
  return <div className={`h-px ${colorClase} my-6`} />;
}
