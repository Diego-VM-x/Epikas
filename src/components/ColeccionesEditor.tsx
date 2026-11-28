import { useState, type ComponentType } from "react";
import type { Categoria } from "../types";
import { CATEGORIAS, nombreCategoria } from "../types";
import type { ColeccionConfig } from "../lib/colecciones";
import { subirImagenAGaleria, urlImagen } from "../lib/galeria";
import {
  IconoAnillo,
  IconoCollar,
  IconoMedalla,
  IconoPulsera,
  IconoRosario,
  IconoSubir,
} from "./icons";

interface ColeccionesEditorProps {
  colecciones: ColeccionConfig[];
  onChange: (lista: ColeccionConfig[]) => void;
}

type IconoComponente = ComponentType<{ className?: string }>;

const ICONOS_COLECCION: Record<Categoria, IconoComponente> = {
  rosarios: IconoRosario,
  medallas: IconoMedalla,
  anillos: IconoAnillo,
  pulseras: IconoPulsera,
  collares: IconoCollar,
};

const CLASE_CAMPO =
  "mt-1.5 min-h-11 w-full rounded-lg border border-stone-600 bg-stone-800 px-3 py-2.5 text-sm text-marfil-50 outline-none transition-all duration-200 placeholder:text-stone-500 focus:border-oro-400 focus:ring-2 focus:ring-oro-400/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none";
const CLASE_ETIQUETA =
  "block text-[10px] font-semibold uppercase tracking-[0.18em] text-oro-300/80";

export default function ColeccionesEditor({ colecciones, onChange }: ColeccionesEditorProps) {
  const [subiendo, setSubiendo] = useState<Categoria | null>(null);
  const [errores, setErrores] = useState<Partial<Record<Categoria, string>>>({});

  function actualizar(id: Categoria, campo: keyof ColeccionConfig, valor: string) {
    onChange(colecciones.map((c) => (c.id === id ? { ...c, [campo]: valor } : c)));
  }

  function setError(id: Categoria, mensaje: string | null) {
    setErrores((prev) => ({ ...prev, [id]: mensaje ?? undefined }));
  }

  async function subirImagen(id: Categoria, archivo: File) {
    if (!archivo.type.startsWith("image/")) {
      setError(id, "Solo se aceptan imágenes");
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      setError(id, "La imagen debe ser menor a 5 MB");
      return;
    }
    setError(id, null);
    setSubiendo(id);
    try {
      const url = await subirImagenAGaleria(archivo);
      if (!url) throw new Error("No se pudo subir la imagen");
      actualizar(id, "imagen", url);
    } catch (e) {
      setError(id, e instanceof Error ? e.message : "No se pudo subir la imagen");
    } finally {
      setSubiendo(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-[11px] leading-relaxed text-marfil-100/50">
        Edita el nombre, subtítulo, descripción, tipo de prenda e imagen de cada colección. Los
        cambios se publican al guardar la sección.
      </p>

      {colecciones.map((c) => {
        const Icono = ICONOS_COLECCION[c.id];
        const cargando = subiendo === c.id;
        const error = errores[c.id];
        const idBase = `coleccion-${c.id}`;
        const inputArchivoId = `${idBase}-archivo`;

        return (
          <div
            key={c.id}
            className="rounded-lg border border-oro-400/25 bg-vino-950/40 p-4 transition-colors duration-200 hover:border-oro-400/40 motion-reduce:transition-none"
          >
            <div className="flex items-center gap-2.5 border-b border-oro-400/15 pb-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-oro-400/15 text-oro-300">
                <Icono className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-marfil-50">
                  {c.nombre || nombreCategoria(c.tipo_prenda)}
                </p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-marfil-100/40">
                  {nombreCategoria(c.tipo_prenda)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${idBase}-nombre`} className={CLASE_ETIQUETA}>
                  Nombre
                </label>
                <input
                  id={`${idBase}-nombre`}
                  type="text"
                  value={c.nombre}
                  onChange={(e) => actualizar(c.id, "nombre", e.target.value)}
                  placeholder="Rosarios de Gala"
                  className={CLASE_CAMPO}
                />
              </div>

              <div>
                <label htmlFor={`${idBase}-subtitulo`} className={CLASE_ETIQUETA}>
                  Subtítulo
                </label>
                <input
                  id={`${idBase}-subtitulo`}
                  type="text"
                  value={c.subtitulo}
                  onChange={(e) => actualizar(c.id, "subtitulo", e.target.value)}
                  placeholder="Cristal Checo & Oro"
                  className={CLASE_CAMPO}
                />
              </div>

              <div>
                <label htmlFor={`${idBase}-tipo`} className={CLASE_ETIQUETA}>
                  Tipo de prenda
                </label>
                <select
                  id={`${idBase}-tipo`}
                  value={c.tipo_prenda}
                  onChange={(e) => actualizar(c.id, "tipo_prenda", e.target.value)}
                  className={CLASE_CAMPO}
                >
                  {CATEGORIAS.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {nombreCategoria(categoria.id)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`${idBase}-descripcion`} className={CLASE_ETIQUETA}>
                  Descripción
                </label>
                <textarea
                  id={`${idBase}-descripcion`}
                  value={c.descripcion}
                  onChange={(e) => actualizar(c.id, "descripcion", e.target.value)}
                  placeholder="Describe la colección en una frase breve."
                  className={`${CLASE_CAMPO} min-h-[80px] resize-y`}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`${idBase}-imagen`} className={CLASE_ETIQUETA}>
                  Imagen (URL)
                </label>
                <input
                  id={`${idBase}-imagen`}
                  type="text"
                  value={c.imagen}
                  onChange={(e) => actualizar(c.id, "imagen", e.target.value)}
                  placeholder="/imagen.jpg o https://..."
                  className={CLASE_CAMPO}
                />

                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg border border-oro-400/25 bg-vino-900 p-1 sm:w-32">
                    {c.imagen ? (
                      <img
                        src={urlImagen(c.imagen)}
                        alt={`Vista previa de ${c.nombre || nombreCategoria(c.id)}`}
                        className="h-full w-full rounded-md object-cover"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-[10px] text-marfil-100/40">
                        Sin imagen
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={inputArchivoId}
                      className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-oro-400/50 bg-vino-950/60 px-4 py-3 text-center text-xs font-semibold text-oro-300 transition-all duration-200 hover:bg-oro-400/10 focus-within:ring-4 focus-within:ring-oro-400/20 motion-reduce:transition-none"
                    >
                      <IconoSubir className="h-4 w-4" />
                      {cargando ? "Subiendo…" : "Subir imagen"}
                      <input
                        id={inputArchivoId}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={cargando}
                        onChange={(e) => {
                          const archivo = e.target.files?.[0];
                          if (archivo) void subirImagen(c.id, archivo);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <p className="mt-1.5 text-[11px] text-marfil-100/40">
                      JPG, PNG o WebP · máximo 5 MB.
                    </p>
                    {error && (
                      <p role="alert" className="mt-1.5 text-xs text-red-400">
                        {error}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
