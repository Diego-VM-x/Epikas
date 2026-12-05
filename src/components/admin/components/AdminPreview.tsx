import { type HTMLAttributes, forwardRef } from "react";

interface AdminPreviewProps extends HTMLAttributes<HTMLDivElement> {
  etiqueta?: string;
}

/**
 * Tarjeta de preview: muestra cómo se verá el cambio en la web pública.
 */
export const AdminPreview = forwardRef<HTMLDivElement, AdminPreviewProps>(
  ({ className = "", etiqueta = "Vista previa", children, ...props }, ref) => (
    <div
      ref={ref}
      className={[
        "flex flex-col gap-3 rounded-xl border border-solid border-e2e8f0 bg-white shadow-sm",
        "motion-reduce:transition-none",
        className,
      ].join(" ")}
      {...props}
    >
      <div className="flex items-center gap-2 px-4 py-2 border-b border-e2e8f0 bg-slate-50 rounded-t-xl">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
          {etiqueta}
        </span>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  ),
);

AdminPreview.displayName = "AdminPreview";
