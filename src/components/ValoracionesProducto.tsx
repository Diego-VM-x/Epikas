import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import type { Valoracion } from "../types";
import {
  eliminarValoracion,
  guardarValoracion,
  listarValoraciones,
  type ValoracionRemota,
} from "../lib/valoraciones";

/** Estrella SVG (sin emoji) para las valoraciones. */
function Estrella({ llena, className = "" }: { llena: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label="Estrella"
      data-testid="estrella"
      className={`${className} ${llena ? "text-oro-400" : "text-oro-400/25"}`}
      fill="currentColor"
    >
      <path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45l-5.8 3.05 1.1-6.45-4.7-4.6 6.5-.95L12 2.6Z" />
    </svg>
  );
}

interface PropsValoraciones {
  productoId: string;
  /** Valoraciones guardadas en el propio producto (legado). */
  iniciales?: Valoracion[];
}

/**
 * Opiniones de los clientes de una pieza, al estilo de la ficha de producto:
 * promedio visible, listado de estrellas y alta/baja de la valoración propia.
 * Solo se muestra la puntuación: nunca el nombre ni el comentario.
 */
export default function ValoracionesProducto({ productoId, iniciales = [] }: PropsValoraciones) {
  const { user } = useAuth();
  const [remotas, setRemotas] = useState<ValoracionRemota[]>([]);
  const [estrellasSeleccionadas, setEstrellasSeleccionadas] = useState(0);
  const [hoverEstrellas, setHoverEstrellas] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);
  const [exitoEliminacion, setExitoEliminacion] = useState(false);

  useEffect(() => {
    let cancelado = false;
    listarValoraciones(productoId).then((lista) => {
      if (!cancelado) setRemotas(lista);
    });
    return () => {
      cancelado = true;
    };
  }, [productoId]);

  const valoraciones = useMemo<(Valoracion | ValoracionRemota)[]>(() => {
    const combinadas: (Valoracion | ValoracionRemota)[] = [];
    const vistas = new Set<string>();
    const clave = (v: Valoracion | ValoracionRemota) =>
      `${v.autor.trim().toLowerCase()}|${(v.comentario ?? "").trim().toLowerCase()}`;
    for (const v of [...iniciales, ...remotas]) {
      const k = clave(v);
      if (vistas.has(k)) continue;
      vistas.add(k);
      combinadas.push(v);
    }
    return combinadas;
  }, [iniciales, remotas]);

  const miValoracion = user
    ? valoraciones.find((v) => "uid" in v && v.uid === user.uid)
    : undefined;

  const promedio = valoraciones.length
    ? valoraciones.reduce((suma, v) => suma + (Number(v.estrellas) || 0), 0) / valoraciones.length
    : 0;

  async function publicarValoracion() {
    if (!user || enviando) return;
    if (estrellasSeleccionadas < 1 || estrellasSeleccionadas > 5) {
      setError("Selecciona de 1 a 5 estrellas");
      return;
    }
    setEnviando(true);
    setError("");
    try {
      const creada = await guardarValoracion(productoId, {
        autor: user.nombre || user.email || "Anónimo",
        estrellas: estrellasSeleccionadas,
        comentario: "",
      });
      setRemotas((prev) => [...prev, creada]);
      setExito(true);
      setEstrellasSeleccionadas(0);
      setHoverEstrellas(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la valoración");
    } finally {
      setEnviando(false);
    }
  }

  async function borrarValoracion() {
    if (eliminando) return;
    setEliminando(true);
    setError("");
    setExitoEliminacion(false);
    try {
      await eliminarValoracion(productoId);
      setRemotas((prev) => prev.filter((v) => v.uid !== user?.uid));
      setEstrellasSeleccionadas(0);
      setHoverEstrellas(0);
      setExitoEliminacion(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo eliminar la valoración");
    } finally {
      setEliminando(false);
    }
  }

  return (
    <section
      aria-labelledby="titulo-valoraciones"
      data-testid="valoraciones"
      className="mt-10 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2
        id="titulo-valoraciones"
        className="font-display text-lg uppercase tracking-wide text-vino-900 sm:text-xl"
      >
        Opiniones de los clientes
      </h2>

      {valoraciones.length > 0 ? (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Estrella key={i} llena={i < Math.round(promedio)} className="h-4 w-4" />
              ))}
            </span>
            <span
              className="text-sm font-semibold text-vino-900"
              data-testid="promedio-valoraciones"
            >
              {promedio.toFixed(1)} de 5
            </span>
            <span className="text-xs text-stone-600" data-testid="cantidad-valoraciones">
              ({valoraciones.length} {valoraciones.length === 1 ? "valoración" : "valoraciones"})
            </span>
          </div>

          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {valoraciones.map((v, i) => (
              <li
                key={`${v.autor}-${i}`}
                className="flex items-center gap-2 rounded-lg border border-stone-100 bg-marfil-50 px-3 py-2"
                data-testid="valoracion"
              >
                <span className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, n) => (
                    <Estrella
                      key={n}
                      llena={n < Math.min(5, Math.max(1, Math.round(Number(v.estrellas) || 1)))}
                      className="h-3.5 w-3.5"
                    />
                  ))}
                </span>
                <span className="sr-only">
                  {Math.min(5, Math.max(1, Math.round(Number(v.estrellas) || 1)))} de 5 estrellas
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm text-stone-600">Todavía no hay valoraciones para esta pieza.</p>
      )}

      {/* Tu valoración */}
      <div className="mt-6 border-t border-stone-100 pt-5">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-stone-500">
          Tu valoración
        </h3>

        {user ? (
          miValoracion ? (
            <div className="mt-3 space-y-3">
              <p className="text-xs text-stone-600">
                Ya valoraste esta pieza con {miValoracion.estrellas} estrellas.
              </p>
              <button
                type="button"
                aria-label="Eliminar valoración"
                disabled={eliminando}
                onClick={borrarValoracion}
                className="transicion-suave rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-700 hover:border-red-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
              >
                Eliminar valoración
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label="Selector de estrellas"
                data-testid="selector-estrellas"
                onMouseLeave={() => setHoverEstrellas(0)}
              >
                {Array.from({ length: 5 }, (_, i) => {
                  const n = i + 1;
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Valorar con ${n} estrellas`}
                      aria-pressed={estrellasSeleccionadas === n}
                      onClick={() => {
                        setEstrellasSeleccionadas(n);
                        setExito(false);
                      }}
                      onMouseEnter={() => setHoverEstrellas(n)}
                      className="transicion-suave rounded-lg p-1 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400 motion-reduce:transform-none motion-reduce:transition-none"
                    >
                      <Estrella
                        llena={n <= (hoverEstrellas || estrellasSeleccionadas)}
                        className="h-6 w-6"
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Publicar valoración"
                disabled={enviando}
                onClick={publicarValoracion}
                className="transicion-suave rounded-lg bg-oro-400 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-vino-950 hover:bg-oro-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-200 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
              >
                Publicar valoración
              </button>
            </div>
          )
        ) : (
          <p className="mt-3 text-xs text-stone-600">Inicia sesión para valorar esta pieza.</p>
        )}
        {exito && (
          <p role="status" className="mt-3 text-xs font-semibold text-emerald-700">
            ¡Gracias por tu valoración!
          </p>
        )}
        {exitoEliminacion && (
          <p role="status" className="mt-3 text-xs font-semibold text-emerald-700">
            Valoración eliminada
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
