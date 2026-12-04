import { useState, type ComponentType } from "react";
import type { Categoria, Producto } from "../types";
import { CATEGORIAS, nombreCategoria } from "../types";
import type { ColeccionConfig } from "../lib/colecciones";
import { MAX_PRODUCTOS_HISTORIA } from "../lib/colecciones";
import { subirImagenAGaleria, urlImagen } from "../lib/galeria";
import {
  IconoAnillo,
  IconoBorrar,
  IconoBuscar,
  IconoCheck,
  IconoCollar,
  IconoGema,
  IconoMedalla,
  IconoPulsera,
  IconoRegalo,
  IconoRosario,
  IconoSubir,
} from "./icons";

interface ColeccionesEditorProps {
  colecciones: ColeccionConfig[];
  productos: Producto[];
  onChange: (lista: ColeccionConfig[]) => void;
}

type IconoComponente = ComponentType<{ className?: string }>;

const ICONOS_COLECCION: Record<Categoria, IconoComponente> = {
  rosarios: IconoRosario,
  medallas: IconoMedalla,
  anillos: IconoAnillo,
  pulseras: IconoPulsera,
  collares: IconoCollar,
  detalles: IconoRegalo,
};

const CLASE_CAMPO =
  "mt-1.5 min-h-11 w-full rounded-lg border border-stone-600 bg-stone-800 px-3 py-2.5 text-sm text-marfil-50 outline-none transition-all duration-200 placeholder:text-stone-500 focus:border-oro-400 focus:ring-2 focus:ring-oro-400/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none";
const CLASE_ETIQUETA =
  "block text-[10px] font-semibold uppercase tracking-[0.18em] text-oro-300/80";

export default function ColeccionesEditor({
  colecciones,
  productos,
  onChange,
}: ColeccionesEditorProps) {
  const [subiendo, setSubiendo] = useState<Categoria | null>(null);
  const [errores, setErrores] = useState<Partial<Record<Categoria, string>>>({});
  const [busquedas, setBusquedas] = useState<Partial<Record<Categoria, string>>>({});
  const [erroresProductos, setErroresProductos] = useState<Partial<Record<Categoria, string>>>({});

  function actualizar(id: Categoria, campo: keyof ColeccionConfig, valor: string) {
    onChange(colecciones.map((c) => (c.id === id ? { ...c, [campo]: valor } : c)));
  }

  function setError(id: Categoria, mensaje: string | null) {
    setErrores((prev) => ({ ...prev, [id]: mensaje ?? undefined }));
  }

  function actualizarProductos(id: Categoria, ids: string[]) {
    setErroresProductos((prev) => ({ ...prev, [id]: undefined }));
    onChange(colecciones.map((c) => (c.id === id ? { ...c, producto_ids: ids } : c)));
  }

  function alternarProducto(coleccion: ColeccionConfig, producto: Producto) {
    const seleccionados = Array.isArray(coleccion.producto_ids) ? coleccion.producto_ids : [];
    if (seleccionados.includes(producto.id)) {
      actualizarProductos(
        coleccion.id,
        seleccionados.filter((id) => id !== producto.id),
      );
      return;
    }
    if (seleccionados.length >= MAX_PRODUCTOS_HISTORIA) {
      setErroresProductos((prev) => ({
        ...prev,
        [coleccion.id]: `Máximo ${MAX_PRODUCTOS_HISTORIA} productos por historia.`,
      }));
      return;
    }
    actualizarProductos(coleccion.id, [...seleccionados, producto.id]);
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
        const nombreColeccion = c.nombre || nombreCategoria(c.tipo_prenda);
        const seleccionados = Array.isArray(c.producto_ids) ? c.producto_ids : [];
        const busqueda = (busquedas[c.id] ?? "").trim().toLocaleLowerCase("es");
        const productosVisibles = productos.filter((producto) => {
          if (!busqueda) return true;
          return `${producto.nombre} ${producto.categoria}`
            .toLocaleLowerCase("es")
            .includes(busqueda);
        });
        const conteo = `${seleccionados.length} seleccionado${
          seleccionados.length === 1 ? "" : "s"
        }`;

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

            <div data-testid={`productos-${c.id}`} className="mt-4 border-t border-oro-400/15 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-oro-300/80">
                  <IconoGema className="h-3.5 w-3.5 shrink-0" />
                  Productos de la historia
                </p>
                <span className="rounded-full bg-oro-400/15 px-2.5 py-1 text-[10px] font-semibold text-oro-300">
                  {conteo}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-marfil-100/45">
                Elige hasta {MAX_PRODUCTOS_HISTORIA} productos para el carrusel de esta historia.
              </p>

              <div className="relative mt-3">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-oro-300/60">
                  <IconoBuscar className="h-4 w-4" />
                </span>
                <input
                  type="search"
                  aria-label={`Buscar productos para ${nombreColeccion}`}
                  value={busquedas[c.id] ?? ""}
                  onChange={(e) => setBusquedas((prev) => ({ ...prev, [c.id]: e.target.value }))}
                  placeholder="Buscar producto…"
                  className={`${CLASE_CAMPO} pl-9`}
                />
              </div>

              <div className="mt-3 max-h-48 overflow-y-auto rounded-lg border border-oro-400/20 bg-vino-950/50 p-1.5">
                {productosVisibles.length === 0 ? (
                  <p className="px-2 py-3 text-center text-[11px] text-marfil-100/45">
                    No hay productos que coincidan con la búsqueda.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {productosVisibles.map((producto) => {
                      const marcado = seleccionados.includes(producto.id);
                      return (
                        <li key={producto.id}>
                          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors duration-200 hover:bg-oro-400/10 motion-reduce:transition-none">
                            <input
                              type="checkbox"
                              aria-label={`Producto ${producto.nombre} para ${nombreColeccion}`}
                              checked={marcado}
                              onChange={() => alternarProducto(c, producto)}
                              className="h-4 w-4 shrink-0 accent-oro-400"
                            />
                            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-md border border-oro-400/25 bg-vino-900">
                              {producto.imagen && (
                                <img
                                  src={urlImagen(producto.imagen)}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-medium text-marfil-50">
                                {producto.nombre}
                              </span>
                              <span className="block truncate text-[10px] uppercase tracking-wider text-marfil-100/40">
                                {nombreCategoria(producto.categoria)}
                              </span>
                            </span>
                            {marcado && (
                              <IconoCheck className="h-3.5 w-3.5 shrink-0 text-oro-300" />
                            )}
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => actualizarProductos(c.id, [])}
                  disabled={seleccionados.length === 0}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-stone-600 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-marfil-100/70 transition-all duration-200 hover:border-stone-400 hover:bg-vino-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-stone-500/30 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <IconoBorrar className="h-3.5 w-3.5" />
                  Quitar todos
                </button>
                {erroresProductos[c.id] && (
                  <p role="alert" className="text-xs text-red-400">
                    {erroresProductos[c.id]}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
