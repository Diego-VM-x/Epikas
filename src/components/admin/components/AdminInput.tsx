import {
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  forwardRef,
} from "react";

interface AdminFieldProps {
  label?: string;
  ayuda?: string;
  error?: string;
}

function cls(...clases: (string | undefined | null)[]): string {
  return clases.filter(Boolean).join(" ");
}

/** Input de texto con etiqueta, ayuda y error. */
export const AdminInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & AdminFieldProps
>(({ className = "", label, ayuda, error, ...props }, ref) => {
  const inputClass = cls(
    "min-h-10 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400",
    "transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0",
    error
      ? "border-red-300 text-red-800 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-200 focus:border-blue-900 focus:ring-blue-900/20",
    "motion-reduce:transition-none",
    className,
  );

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600"
          htmlFor={props.id}
        >
          {label}
        </label>
      )}
      <input ref={ref} className={inputClass} {...props} />
      {ayuda && <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{ayuda}</p>}
      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
});
AdminInput.displayName = "AdminInput";

/** Textarea con etiqueta, ayuda y error. */
export const AdminTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & AdminFieldProps & { filas?: number }
>(({ className = "", label, ayuda, error, filas = 4, ...props }, ref) => {
  const textareaClass = cls(
    "min-h-[100px] w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400",
    "transition-colors duration-200 resize-y focus:outline-none focus:ring-2 focus:ring-offset-0",
    error
      ? "border-red-300 text-red-800 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-200 focus:border-blue-900 focus:ring-blue-900/20",
    "motion-reduce:transition-none",
    className,
  );

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600"
          htmlFor={props.id}
        >
          {label}
        </label>
      )}
      <textarea ref={ref} rows={filas} className={textareaClass} {...props} />
      {ayuda && <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{ayuda}</p>}
      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
});
AdminTextarea.displayName = "AdminTextarea";

/** Select con etiqueta, ayuda y error. */
export const AdminSelect = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & AdminFieldProps
>(({ className = "", label, ayuda, error, ...props }, ref) => {
  const selectClass = cls(
    "min-h-10 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 bg-white",
    "placeholder:text-slate-400 transition-colors duration-200 appearance-none",
    "focus:outline-none focus:ring-2 focus:ring-offset-0",
    error
      ? "border-red-300 text-red-800 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-200 focus:border-blue-900 focus:ring-blue-900/20",
    "motion-reduce:transition-none",
    className,
  );

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600"
          htmlFor={props.id}
        >
          {label}
        </label>
      )}
      <select ref={ref} className={selectClass} {...props} />
      {ayuda && <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{ayuda}</p>}
      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
});
AdminSelect.displayName = "AdminSelect";

/** Toggle activo/inactivo. */
export function AdminToggle({
  checked,
  onChange,
  etiquetaActivo = "Visible",
  etiquetaInactivo = "Oculta",
  className = "",
}: {
  checked: boolean;
  onChange: (valor: boolean) => void;
  etiquetaActivo?: string;
  etiquetaInactivo?: string;
  className?: string;
}) {
  const toggleClass = cls(
    "relative inline-flex h-8 w-14 shrink-0 rounded-full transition-all duration-200",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
    "focus-visible:ring-blue-900 motion-reduce:transition-none",
    checked ? "bg-blue-900" : "bg-slate-200",
    className,
  );

  const circleClass = cls(
    "absolute top-1 left-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200",
    "motion-reduce:transition-none",
    checked ? "translate-x-6" : "translate-x-0",
  );

  const labelClass = cls(
    "absolute inset-0 flex items-center px-3 text-[10px] font-bold uppercase tracking-wider",
    "pointer-events-none select-none",
    checked ? "text-blue-50 left-14" : "text-slate-500 left-1",
  );

  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={toggleClass}
      aria-checked={checked}
      role="switch"
    >
      <span className={circleClass} aria-hidden="true" />
      <span className={labelClass}>{checked ? etiquetaActivo : etiquetaInactivo}</span>
    </button>
  );
}
