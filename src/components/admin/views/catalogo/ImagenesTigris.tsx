import { useCallback, useEffect, useRef, useState } from "react";
import { IconoSubir } from "../../../../components/icons";
import {
  borrarImagen,
  listarImagenes,
  subirImagenAGaleria,
  urlImagen,
  type ImagenGaleria,
} from "../../../../lib/galeria";
import { AdminCard, AdminCardHeader, AdminCardBody } from "../../components/AdminCard";
import { AdminButton } from "../../components/AdminButton";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";
import { AdminEmpty } from "../../components/AdminEmpty";

/**
 * Galería de imágenes del catálogo (Tigris).
 * Permite subir, listar, borrar y copiar URLs de imágenes para usar en productos.
 */
export default function ImagenesTigris({ onAviso }: { onAviso: (texto: string) => void }) {
  const [imagenes, setImagenes] = useState<ImagenGaleria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setImagenes(await listarImagenes());
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la galería");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function subir(archivo: File) {
    if (!archivo.type.startsWith("image/")) {
      setError("Solo se aceptan imágenes");
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      setError("La imagen debe ser menor a 5 MB");
      return;
    }
    setSubiendo(true);
    setError(null);
    try {
      const url = await subirImagenAGaleria(archivo);
      if (!url) throw new Error("No se pudo subir la imagen");
      setAviso("Imagen subida. Copia su URL para usarla en productos.");
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir");
    } finally {
      setSubiendo(false);
    }
  }

  async function eliminar(imagen: ImagenGaleria) {
    if (!window.confirm("¿Eliminar esta imagen de la galería?")) return;
    try {
      await borrarImagen(imagen.key);
      setAviso("Imagen eliminada");
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar");
    }
  }

  async function copiar(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setAviso("URL copiada al portapapeles");
    } catch {
      setError("No se pudo copiar la URL");
    }
  }

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Galería de imágenes (Tigris)"
        descripcion="Sube, copia o elimina las fotos que se usan en el catálogo de productos."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Imágenes" />
        <AdminSeccionTitulo
          titulo="Galería de fotos"
          descripcion="Las imágenes se almacenan en Tigris y se sirven a través del proxy de imágenes de la web."
        />
      </AdminSection>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Subir imagen</h3>
          <p className="mt-1 text-[11px] text-slate-500">
            Máximo 5 MB por archivo. JPG, PNG o WebP.
          </p>
        </div>
        <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-blue-900/40 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900 transition-all duration-200 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed motion-reduce:transition-none">
          <IconoSubir className="h-4 w-4 shrink-0" />
          {subiendo ? "Subiendo…" : "Subir imagen"}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            disabled={subiendo}
            onChange={(e) => {
              const archivo = e.target.files?.[0];
              if (archivo) void subir(archivo);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {aviso && <p className="mt-4 text-sm text-emerald-700">{aviso}</p>}

      {cargando ? (
        <p className="py-12 text-center text-sm text-slate-500">Cargando galería…</p>
      ) : imagenes.length === 0 ? (
        <AdminEmpty mensaje="Aún no hay imágenes. Sube la primera para usarla en el catálogo." />
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {imagenes.map((imagen) => (
            <div
              key={imagen.key}
              className="overflow-hidden rounded-xl border border-e2e8f0 bg-slate-50"
            >
              <img
                src={urlImagen(imagen.url)}
                alt={imagen.key}
                className="aspect-square w-full object-cover"
                loading="lazy"
              />
              <div className="space-y-2 p-3">
                <p className="truncate text-[10px] text-slate-500" title={imagen.key}>
                  {imagen.key.split("/").pop()}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void copiar(imagen.url)}
                    className="flex-1 rounded-full border border-blue-100 px-2 py-1.5 text-[10px] font-semibold text-blue-800 hover:border-blue-900/50"
                  >
                    Copiar URL
                  </button>
                  <button
                    type="button"
                    onClick={() => void eliminar(imagen)}
                    aria-label={`Eliminar ${imagen.key}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-red-100 text-red-600 hover:bg-red-50"
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminContent>
  );
}
