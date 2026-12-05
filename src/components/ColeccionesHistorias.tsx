import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import { useCart } from "../contexts/CartContext";
import { urlImagen } from "../lib/galeria";
import type { ColeccionConfig } from "../lib/colecciones";
import { enlaceWhatsApp, type Producto } from "../types";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";
import { IconoCerrar, IconoFlecha, IconoWhatsApp } from "./icons";

interface ColeccionesHistoriasProps {
  coleccion: ColeccionConfig;
  productos: Producto[];
  onClose: () => void;
  onVerProducto?: (p: Producto) => void;
}

/** El administrador elige las piezas; mientras estén en `producto_ids`, se muestran en este orden. */
type ColeccionConProductos = ColeccionConfig & { producto_ids?: unknown };

const DURACION = 5000;
const UMBRAL_SWIPE = 50;

/** Animación de la barra fina de progreso (se define aquí para no tocar la hoja global de CSS). */
const KEYFRAMES = `@keyframes epikas-historia-progreso { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@media (prefers-reduced-motion: reduce) {
  .epikas-historia-barra { animation: none !important; transform: scaleX(1) !important; }
}`;

export default function ColeccionesHistorias({
  coleccion,
  productos,
  onClose,
  onVerProducto,
}: ColeccionesHistoriasProps) {
  const { addItem } = useCart();
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);
  const toqueInicial = useRef<number | null>(null);

  const productosHistoria = useMemo(() => {
    const ids = (coleccion as ColeccionConProductos).producto_ids;
    if (!Array.isArray(ids)) return [];
    return ids
      .filter((id): id is string => typeof id === "string")
      .map((id) => productos.find((p) => p.id === id))
      .filter((p): p is Producto => Boolean(p));
  }, [coleccion, productos]);

  const total = productosHistoria.length;
  const actual = productosHistoria[Math.min(indice, Math.max(total - 1, 0))];

  const siguiente = useCallback(() => {
    setIndice((i) => Math.min(i + 1, Math.max(total - 1, 0)));
  }, [total]);

  const anterior = useCallback(() => {
    setIndice((i) => Math.max(i - 1, 0));
  }, []);

  // Avance automático: se detiene en la última pieza, nunca vuelve a la primera.
  useEffect(() => {
    if (pausado || total === 0 || indice >= total - 1) return;
    const temporizador = window.setTimeout(() => {
      setIndice((i) => Math.min(i + 1, total - 1));
    }, DURACION);
    return () => window.clearTimeout(temporizador);
  }, [indice, pausado, total]);

  useEffect(() => {
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === "ArrowRight") siguiente();
      else if (evento.key === "ArrowLeft") anterior();
      else if (evento.key === "Escape") onClose();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [anterior, onClose, siguiente]);

  // La historia ocupa la pantalla: el fondo no debe desplazarse mientras está abierta.
  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflowAnterior;
    };
  }, []);

  const alIniciarToque = (evento: TouchEvent<HTMLDivElement>) => {
    toqueInicial.current = evento.touches[0]?.clientX ?? null;
  };

  const alTerminarToque = (evento: TouchEvent<HTMLDivElement>) => {
    if (toqueInicial.current === null) return;
    const fin = evento.changedTouches[0]?.clientX ?? toqueInicial.current;
    const desplazamiento = fin - toqueInicial.current;
    toqueInicial.current = null;
    if (desplazamiento < -UMBRAL_SWIPE) siguiente();
    else if (desplazamiento > UMBRAL_SWIPE) anterior();
  };

  const mensajeWhatsApp = actual
    ? `Hola, me interesa ${actual.nombre} de la colección ${coleccion.nombre}.`
    : `Hola, me interesa la colección ${coleccion.nombre}.`;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-vino-950/95 p-3 backdrop-blur-sm"
      onTouchStart={alIniciarToque}
      onTouchEnd={alTerminarToque}
    >
      <style>{KEYFRAMES}</style>
      <div
        data-testid="historia-coleccion"
        role="dialog"
        aria-modal="true"
        aria-label={`Historia de ${coleccion.nombre}`}
        onMouseEnter={() => setPausado(true)}
        onMouseLeave={() => setPausado(false)}
        onFocus={() => setPausado(true)}
        onBlur={(evento) => {
          if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
            setPausado(false);
          }
        }}
        className="relative max-h-[92vh] w-full max-w-md overflow-hidden rounded-lg border border-oro-500/40 bg-vino-900 shadow-2xl shadow-black/60"
      >
        {total === 0 || !actual ? (
          <div className="flex min-h-72 flex-col items-center justify-center gap-5 px-6 py-12 text-center">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.28em] text-oro-400">
              {coleccion.nombre}
            </span>
            <p className="font-display text-base leading-relaxed text-marfil-100">
              Esta colección aún no tiene piezas
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar historia"
              className="rounded-lg border border-oro-500/50 px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-oro-300 transition-colors duration-300 hover:bg-oro-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/60 motion-reduce:transition-none"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <>
            <div
              className="flex gap-1 px-3 pt-3"
              role="progressbar"
              aria-label="Progreso de la historia"
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={indice + 1}
            >
              {productosHistoria.map((producto, i) => (
                <span
                  key={`${producto.id}-${i}`}
                  data-testid="historia-segmento"
                  className="h-0.5 flex-1 overflow-hidden bg-oro-500/25"
                >
                  <span
                    key={`${indice}-${i}`}
                    className="epikas-historia-barra block h-full w-full origin-left bg-oro-400 motion-reduce:animate-none"
                    style={
                      i < indice
                        ? { transform: "scaleX(1)" }
                        : i === indice
                          ? {
                              animation: `epikas-historia-progreso ${DURACION}ms linear forwards`,
                              animationPlayState: pausado ? "paused" : "running",
                            }
                          : { transform: "scaleX(0)" }
                    }
                  />
                </span>
              ))}
            </div>

            <div className="relative mt-2 aspect-[4/5] max-h-[46vh] w-full overflow-hidden bg-vino-950">
              <ImagenSegura
                src={urlImagen(actual.imagen)}
                alt={actual.nombre}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-vino-950/90 to-transparent px-3 pb-8 pt-3">
                <div className="flex flex-col">
                  <span className="font-display text-sm tracking-wide text-marfil-100">
                    {coleccion.nombre}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.18em] text-oro-300/90">
                    {indice + 1} / {total}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar historia"
                className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg border border-oro-500/40 bg-vino-950/80 text-oro-300 transition-colors duration-300 hover:bg-vino-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/60 motion-reduce:transition-none"
              >
                <IconoCerrar className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-testid="historia-anterior"
                onClick={anterior}
                aria-label="Producto anterior"
                className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg border border-oro-500/40 bg-vino-950/70 text-oro-300 transition-colors duration-300 hover:bg-vino-950 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <IconoFlecha className="h-5 w-5 rotate-180" />
              </button>
              <button
                type="button"
                data-testid="historia-siguiente"
                onClick={siguiente}
                aria-label="Producto siguiente"
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg border border-oro-500/40 bg-vino-950/70 text-oro-300 transition-colors duration-300 hover:bg-vino-950 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <IconoFlecha className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5 px-4 py-4">
              <h2 className="font-display text-lg tracking-wide text-marfil-100">
                {actual.nombre}
              </h2>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-oro-300/90">
                {actual.material}
              </p>
              <p className="font-serif text-xs leading-relaxed text-stone-300">
                {actual.descripcion}
              </p>
              <PrecioDual
                precioUSD={actual.precio}
                className="py-1 text-oro-200"
                classNamePequeno="text-stone-400!"
              />
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => addItem(actual)}
                  className="flex grow items-center justify-center rounded-full bg-oro-500 px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-vino-950 transition-colors duration-300 hover:bg-oro-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-300 motion-reduce:transition-none"
                >
                  Agregar al carrito
                </button>
                <a
                  href={enlaceWhatsApp(mensajeWhatsApp)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Pedir por WhatsApp"
                  className="flex grow items-center justify-center gap-2 rounded-full bg-emerald-700 px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors duration-300 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 motion-reduce:transition-none"
                >
                  <IconoWhatsApp className="h-4 w-4 shrink-0" />
                  Pedir por WhatsApp
                </a>
              </div>
              {onVerProducto && (
                <button
                  type="button"
                  onClick={() => onVerProducto(actual)}
                  className="w-full rounded-lg border border-oro-500/40 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-oro-300 transition-colors duration-300 hover:bg-oro-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400/60 motion-reduce:transition-none"
                >
                  Ver detalle
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
