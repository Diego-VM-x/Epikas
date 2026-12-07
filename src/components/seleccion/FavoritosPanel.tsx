import type { SavedItem } from "../../contexts/CartContext";
import type { Producto } from "../../types";
import { urlImagenOptimizada, srcSetImagen } from "../../lib/galeria";
import { IconoBolsa, IconoCorazonFill, IconoExplorar } from "../icons";
import ImagenSegura from "../ImagenSegura";
import PrecioDual from "../PrecioDual";

interface FavoritosPanelProps {
  favoritos: Producto[];
  guardados: SavedItem[];
  onToggleFavorito: (productoId: string) => void;
  onAgregarAlCarrito: (producto: Producto) => void;
  onMoverAlCarrito: (productoId: string) => void;
  onEliminarGuardado: (productoId: string) => void;
  onVerProducto: (producto: Producto) => void;
  onExplorar: () => void;
}

function estaDisponible(producto: Producto) {
  return Math.max(0, Number(producto.stock) || 0) > 0;
}

/** Favoritos + "guardados para después" en una sola pestaña. */
export default function FavoritosPanel({
  favoritos,
  guardados,
  onToggleFavorito,
  onAgregarAlCarrito,
  onMoverAlCarrito,
  onEliminarGuardado,
  onVerProducto,
  onExplorar,
}: FavoritosPanelProps) {
  if (favoritos.length === 0 && guardados.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center sm:py-20">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-oro-400/10">
          <IconoCorazonFill className="h-10 w-10 text-oro-400/60" />
        </div>
        <p className="font-display text-lg font-bold text-vino-900">Aún no tienes favoritos</p>
        <p className="mt-2 max-w-[300px] text-sm text-stone-500">
          Presiona el corazón en cualquier pieza para guardarla aquí.
        </p>
        <button
          type="button"
          onClick={onExplorar}
          className="control-suave foco-oro mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-vino-900 px-8 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-oro-200 hover:bg-vino-800"
        >
          <IconoExplorar className="h-4 w-4" />
          Explorar catálogo
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {favoritos.length > 0 && (
        <section aria-labelledby="titulo-favoritos">
          <h2
            id="titulo-favoritos"
            className="flex items-center gap-2 font-display text-lg font-bold text-vino-900"
          >
            <IconoCorazonFill className="h-5 w-5 text-oro-500" />
            Tus favoritos
            <span className="rounded-full bg-oro-400 px-2.5 py-0.5 text-[11px] font-bold text-vino-950">
              {favoritos.length}
            </span>
          </h2>

          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favoritos.map((p, i) => {
              const disponible = estaDisponible(p);
              return (
                <li
                  key={p.id}
                  className="animar-entrada flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:border-oro-400/40 hover:shadow-md"
                  style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}
                >
                  <button
                    type="button"
                    onClick={() => onVerProducto(p)}
                    className="foco-oro group relative aspect-square w-full overflow-hidden bg-stone-100"
                    aria-label={`Ver ${p.nombre}`}
                  >
                    {p.imagen ? (
                      <ImagenSegura
                        src={urlImagenOptimizada(p.imagenes?.[0] ?? p.imagen, 400)}
                        srcSet={srcSetImagen(p.imagenes?.[0] ?? p.imagen)}
                        sizes="(max-width: 640px) 100vw, 33vw"
                        alt={p.nombre}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-stone-300">
                        <IconoCorazonFill className="h-8 w-8" />
                      </span>
                    )}
                    <span className="absolute bottom-2 left-2 rounded bg-vino-950/75 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-oro-300 backdrop-blur-sm">
                      {p.material}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col p-3">
                    <button
                      type="button"
                      onClick={() => onVerProducto(p)}
                      className="control-suave foco-oro text-left font-display text-sm font-semibold text-vino-900 hover:text-oro-600"
                    >
                      {p.nombre}
                    </button>
                    <PrecioDual precioUSD={p.precio} className="mt-1 text-oro-600" />

                    <div className="mt-auto flex items-center gap-2 pt-3">
                      <button
                        type="button"
                        onClick={() => onAgregarAlCarrito(p)}
                        disabled={!disponible}
                        className="control-suave foco-oro inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-vino-900 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-oro-200 hover:bg-vino-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
                      >
                        <IconoBolsa className="h-3.5 w-3.5" />
                        {disponible ? "Agregar al carrito" : "Agotado"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorito(p.id)}
                        aria-label="Quitar de favoritos"
                        title="Quitar de favoritos"
                        className="control-suave foco-oro flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-stone-200 text-stone-400 hover:border-red-400 hover:text-red-500"
                      >
                        <IconoCorazonFill className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {guardados.length > 0 && (
        <section aria-labelledby="titulo-guardados" className="border-t border-stone-200 pt-6">
          <h2
            id="titulo-guardados"
            className="flex items-center gap-2 font-display text-lg font-bold text-vino-900"
          >
            <IconoBolsa className="h-5 w-5 text-oro-500" />
            Guardados para después ({guardados.length})
          </h2>

          <ul className="mt-4 divide-y divide-stone-100">
            {guardados.map((s, i) => (
              <li
                key={s.producto.id}
                className="animar-entrada flex gap-3 rounded-lg py-3 first:pt-0 last:pb-0 hover:bg-marfil-50/70"
                style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}
              >
                <button
                  type="button"
                  onClick={() => onVerProducto(s.producto)}
                  className="foco-oro h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100"
                  aria-label={`Ver ${s.producto.nombre}`}
                >
                  {s.producto.imagen ? (
                    <ImagenSegura
                      src={urlImagenOptimizada(s.producto.imagenes?.[0] ?? s.producto.imagen, 150)}
                      srcSet={srcSetImagen(s.producto.imagenes?.[0] ?? s.producto.imagen)}
                      sizes="(max-width: 640px) 100vw, 14vw"
                      alt={s.producto.nombre}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-stone-300">
                      <IconoBolsa className="h-5 w-5" />
                    </span>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-900">{s.producto.nombre}</p>
                  <p className="text-xs text-stone-500">{s.producto.material}</p>
                  <PrecioDual
                    precioUSD={s.producto.precio}
                    className="mt-0.5 text-xs text-stone-900"
                  />

                  <div className="mt-1.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onMoverAlCarrito(s.producto.id)}
                      className="control-suave foco-oro min-h-9 rounded-lg bg-oro-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-vino-900 hover:bg-oro-400/20"
                    >
                      Mover al carrito
                    </button>
                    <button
                      type="button"
                      onClick={() => onEliminarGuardado(s.producto.id)}
                      className="control-suave foco-oro text-[11px] font-medium text-stone-400 hover:text-red-500"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
