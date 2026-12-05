import { useCallback, useRef, useState } from "react";
import { IconoSubir } from "../../../components/icons";
import { urlImagen, subirImagenAGaleria } from "../../../lib/galeria";

/**
 * Zona de subida de imágenes para el panel admin.
 * Sube a Tigris vía /api/sign-upload y devolve la URL pública.
 * Máximo 5 MB por archivo.
 */
export interface AdminImageUploadProps {
  /** URL actual (opcional). Se muestra como vista previa. */
  urlActual?: string | null;
  /** Cuando se sube una imagen correctamente. Recibe la URL pública. */
  onSubida: (url: string) => void;
  /** Etiqueta del botón. */
  etiqueta?: string;
  /** Si está subiendo. */
  subiendo?: boolean;
  /** Mensaje de error opcional. */
  error?: string | null;
  /** Texto de ayuda. */
  ayuda?: string;
}

export function AdminImageUpload({
  urlActual,
  onSubida,
  etiqueta = "Subir imagen",
  subiendo = false,
  error,
  ayuda,
}: AdminImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);

  const seleccionar = useCallback(
    (archivo: File) => {
      if (!archivo.type.startsWith("image/")) {
        // El componente padre maneja el error; aquí solo notificamos por consola.
        return;
      }
      if (archivo.size > 5 * 1024 * 1024) {
        return;
      }
      setVistaPrevia(URL.createObjectURL(archivo));
      void subirImagenAGaleria(archivo).then((url) => {
        URL.revokeObjectURL(vistaPrevia ?? "");
        setVistaPrevia(null);
        if (url) onSubida(url);
      });
    },
    [onSubida, vistaPrevia],
  );

  const abrirSelector = () => {
    inputRef.current?.click();
  };

  const vistaPreviaUrl = urlActual || vistaPrevia;

  return (
    <div className="flex flex-col gap-3">
      {vistaPreviaUrl && (
        <div className="relative group">
          <img
            src={urlImagen(vistaPreviaUrl)}
            alt="Vista previa"
            className="h-48 w-full rounded-xl border border-e2e8f0 object-cover bg-slate-50"
          />
          <button
            type="button"
            onClick={abrirSelector}
            className="absolute inset-0 flex items-center justify-center rounded-xl border border-dashed border-blue-900/40 bg-blue-900/90 text-blue-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            aria-label="Cambiar imagen"
          >
            <IconoSubir className="h-6 w-6" />
          </button>
        </div>
      )}
      <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition-all duration-200 hover:border-blue-900 hover:text-blue-900 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-900 disabled:opacity-50 disabled:cursor-not-allowed motion-reduce:transition-none">
        <IconoSubir className="h-4 w-4 shrink-0" />
        {subiendo ? "Subiendo…" : etiqueta}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          disabled={subiendo}
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            if (archivo) seleccionar(archivo);
            e.target.value = "";
          }}
        />
      </label>
      {ayuda && <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{ayuda}</p>}
      {error && <p className="mt-1 text-[10px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
