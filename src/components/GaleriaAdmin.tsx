import { useCallback, useEffect, useRef, useState } from "react";
import {
  borrarImagen,
  listarImagenes,
  subirImagenAGaleria,
  urlImagen,
  type ImagenGaleria,
} from "../lib/galeria";
import { IconoBorrar, IconoSubir } from "./icons";

export default function GaleriaAdmin() {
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
      setAviso("Imagen subida. Ya puedes copiar su URL.");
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
      setAviso("URL copiada");
    } catch {
      setError("No se pudo copiar la URL");
    }
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-xl text-vino-900">Imágenes del catálogo</h3>
          <p className="mt-1 text-sm text-stone-500">
            Sube, copia o elimina las fotos que se muestran en la web.
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-full bg-oro-400 px-5 py-3 text-xs font-bold uppercase tracking-wider text-vino-950 transition hover:bg-oro-300">
          <IconoSubir className="h-4 w-4" />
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
        <p className="py-12 text-center text-sm text-stone-500">Cargando galería…</p>
      ) : imagenes.length === 0 ? (
        <p className="py-12 text-center text-sm text-stone-500">
          Aún no hay imágenes. Sube la primera para usarla en el catálogo.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {imagenes.map((imagen) => (
            <div
              key={imagen.key}
              className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
            >
              <img
                src={urlImagen(imagen.url)}
                alt={imagen.key}
                className="aspect-square w-full object-cover"
                loading="lazy"
              />
              <div className="space-y-2 p-3">
                <p className="truncate text-[10px] text-stone-500" title={imagen.key}>
                  {imagen.key.split("/").pop()}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void copiar(imagen.url)}
                    className="flex-1 rounded-full border border-vino-900/20 px-2 py-1.5 text-[10px] font-semibold text-vino-800 hover:border-oro-500"
                  >
                    Copiar URL
                  </button>
                  <button
                    type="button"
                    onClick={() => void eliminar(imagen)}
                    aria-label={`Eliminar ${imagen.key}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <IconoBorrar className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
