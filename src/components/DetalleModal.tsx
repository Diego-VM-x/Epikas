import { useEffect, useMemo, useState } from "react";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import type { Producto, Valoracion } from "../types";
import { enlaceWhatsApp, formatearPrecio, nombreCategoria } from "../types";
import { mensajeDetalle } from "../lib/whatsappMensajes";
import { urlImagen } from "../lib/galeria";
import {
  eliminarValoracion,
  guardarValoracion,
  listarValoraciones,
  type ValoracionRemota,
} from "../lib/valoraciones";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";
import {
  IconoBendicion,
  IconoBolsa,
  IconoCerrar,
  IconoDestello,
  IconoFlecha,
  IconoGema,
  IconoMenos,
  IconoMas,
  IconoRombo,
  IconoWhatsApp,
} from "./icons";

interface DetalleModalProps {
  producto: Producto | null;
  onClose: () => void;
  onAuthClick?: () => void;
}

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

export default function DetalleModal({ producto, onClose, onAuthClick }: DetalleModalProps) {
  const { addItem } = useCart();
  const { user } = useAuth();
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const [indiceImagen, setIndiceImagen] = useState(0);
  const [valoracionesRemotas, setValoracionesRemotas] = useState<ValoracionRemota[]>([]);
  const [estrellasSeleccionadas, setEstrellasSeleccionadas] = useState(0);
  const [hoverEstrellas, setHoverEstrellas] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [exitoEliminacion, setExitoEliminacion] = useState(false);

  useEffect(() => {
    setCantidad(1);
    setIndiceImagen(0);
    setEstrellasSeleccionadas(0);
    setHoverEstrellas(0);
    setError("");
    setExito(false);
    setExitoEliminacion(false);
    setEnviando(false);
    setEliminando(false);
  }, [producto?.id]);

  useEffect(() => {
    let cancelado = false;
    if (!producto?.id) {
      setValoracionesRemotas([]);
      return;
    }
    listarValoraciones(producto.id).then((lista) => {
      if (!cancelado) setValoracionesRemotas(lista);
    });
    return () => {
      cancelado = true;
    };
  }, [producto?.id]);

  useEffect(() => {
    if (!producto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", alTeclear);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = "";
    };
  }, [producto, onClose]);

  const imagenes = useMemo(() => {
    if (!producto) return [];
    const galeria = (producto.imagenes ?? []).filter(Boolean);
    return galeria.length ? galeria : producto.imagen ? [producto.imagen] : [];
  }, [producto]);

  // Las valoraciones incrustadas (legado) se combinan con las del servidor.
  const valoraciones = useMemo<(Valoracion | ValoracionRemota)[]>(() => {
    const combinadas: (Valoracion | ValoracionRemota)[] = [];
    const vistas = new Set<string>();
    const clave = (v: Valoracion | ValoracionRemota) =>
      `${v.autor.trim().toLowerCase()}|${(v.comentario ?? "").trim().toLowerCase()}`;
    for (const v of [...(producto?.valoraciones ?? []), ...valoracionesRemotas]) {
      const k = clave(v);
      if (vistas.has(k)) continue;
      vistas.add(k);
      combinadas.push(v);
    }
    return combinadas;
  }, [producto?.valoraciones, valoracionesRemotas]);

  const miValoracion = user
    ? valoraciones.find((v) => "uid" in v && v.uid === user.uid)
    : undefined;

  const cantidadValoraciones = valoraciones.length;
  const promedio = cantidadValoraciones
    ? valoraciones.reduce((suma, v) => suma + (Number(v.estrellas) || 0), 0) / cantidadValoraciones
    : 0;

  if (!producto) return null;

  const mensaje = mensajeDetalle(producto.nombre, formatearPrecio(producto.precio), cantidad);
  const navegar = (paso: number) => {
    if (imagenes.length < 2) return;
    setIndiceImagen((i) => (i + paso + imagenes.length) % imagenes.length);
  };

  async function publicarValoracion() {
    if (!producto || !user || enviando) return;
    if (estrellasSeleccionadas < 1 || estrellasSeleccionadas > 5) {
      setError("Selecciona de 1 a 5 estrellas");
      return;
    }
    setEnviando(true);
    setError("");
    try {
      const creada = await guardarValoracion(producto.id, {
        // El nombre se deriva de la sesión: el usuario solo elige estrellas.
        autor: user.nombre || user.email || "Anónimo",
        estrellas: estrellasSeleccionadas,
        comentario: "",
      });
      setValoracionesRemotas((prev) => [...prev, creada]);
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
    if (!producto || eliminando) return;
    setEliminando(true);
    setError("");
    setExitoEliminacion(false);
    try {
      await eliminarValoracion(producto.id);
      setValoracionesRemotas((prev) => prev.filter((v) => v.uid !== user?.uid));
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
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-8">
      <button
        aria-label="Cerrar detalle"
        onClick={onClose}
        className="animar-modal absolute inset-0 cursor-default bg-vino-950/85 backdrop-blur-sm"
      />

      {/* Misma superficie vino oscuro y bordes suaves que la tarjeta del catálogo. */}
      <div
        data-testid="detalle-modal"
        className="animar-panel relative grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-lg border border-oro-400/30 bg-[#1F1018] shadow-[0_24px_70px_rgba(10,3,7,0.6)] md:grid-cols-[minmax(0,10fr)_minmax(0,12fr)]"
      >
        {/* Galería */}
        <div className="relative flex flex-col items-center justify-center gap-3 p-4 sm:p-6">
          <div className="relative w-full rounded-lg border border-oro-400/60 p-1.5">
            <ImagenSegura
              src={urlImagen(imagenes[indiceImagen] ?? "")}
              alt={`${producto.nombre} - imagen ${indiceImagen + 1}`}
              data-testid="imagen-principal"
              className="block h-auto w-full rounded-md object-contain"
            />
            {imagenes.length > 1 && (
              <>
                <button
                  onClick={() => navegar(-1)}
                  aria-label="Imagen anterior"
                  className="absolute left-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-oro-400/40 bg-vino-950/85 text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
                >
                  <IconoFlecha className="h-5 w-5 rotate-180" />
                </button>
                <button
                  onClick={() => navegar(1)}
                  aria-label="Imagen siguiente"
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-oro-400/40 bg-vino-950/85 text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
                >
                  <IconoFlecha className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {imagenes.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2" data-testid="galeria-miniaturas">
              {imagenes.map((url, i) => (
                <button
                  key={`${url}-${i}`}
                  onClick={() => setIndiceImagen(i)}
                  aria-label={`Ver imagen ${i + 1} de ${imagenes.length}`}
                  aria-pressed={i === indiceImagen}
                  title={`Ver imagen ${i + 1}`}
                  data-testid="miniatura"
                  className={`h-14 w-14 overflow-hidden rounded-lg border-2 p-0.5 transition ${
                    i === indiceImagen
                      ? "border-oro-400 bg-vino-900"
                      : "border-oro-400/25 bg-vino-950 hover:border-oro-400/70"
                  }`}
                >
                  <ImagenSegura
                    src={urlImagen(url)}
                    alt={`Miniatura ${i + 1} de ${producto.nombre}`}
                    className="h-full w-full rounded-md object-cover"
                  />
                </button>
              ))}
            </div>
          )}
          {imagenes.length <= 1 && (
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-oro-300/70">
              Pieza del mes
            </span>
          )}
        </div>

        {/* Detalle */}
        <div className="relative p-5 sm:p-7 lg:p-9">
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-lg border border-oro-400/40 text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
          >
            <IconoCerrar className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2 pr-12">
            <span className="flex items-center gap-1.5 rounded-lg border border-oro-400/40 bg-vino-950/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-oro-200">
              <IconoRombo className="h-1.5 w-1.5 text-oro-400" />
              {nombreCategoria(producto.categoria)}
            </span>
            {producto.nuevo && (
              <span className="rounded-lg bg-oro-400 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-vino-950">
                Nuevo
              </span>
            )}
            {producto.favorito && (
              <span className="flex items-center gap-1 rounded-lg border border-oro-400/50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-oro-300">
                <IconoDestello className="h-2.5 w-2.5" />
                Favorito
              </span>
            )}
          </div>

          <h3 className="mt-5 font-display text-2xl font-semibold uppercase leading-tight tracking-wide text-white sm:text-3xl">
            {producto.nombre.toUpperCase()}
          </h3>

          <p className="mt-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-oro-300">
            <IconoGema className="h-4.5 w-4.5 shrink-0 text-oro-400" />
            {producto.material}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-pearl/75">{producto.descripcion}</p>

          <div className="mt-6 rounded-lg border border-oro-400/20 bg-vino-950/50 p-4">
            <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-oro-300/80">
              Precio de la pieza
            </span>
            <PrecioDual
              precioUSD={producto.precio}
              className="mt-1 text-oro-200 text-3xl font-display"
              classNamePequeno="text-pearl/60"
            />
          </div>

          {valoraciones.length > 0 && (
            <section
              className="mt-4 rounded-lg border border-oro-400/20 bg-vino-950/50 p-4"
              data-testid="valoraciones"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Estrella key={i} llena={i < Math.round(promedio)} className="h-4 w-4" />
                  ))}
                </span>
                <span
                  className="text-sm font-semibold text-oro-200"
                  data-testid="promedio-valoraciones"
                >
                  {promedio.toFixed(1)}
                </span>
                <span className="text-xs text-pearl/60" data-testid="cantidad-valoraciones">
                  ({valoraciones.length} {valoraciones.length === 1 ? "valoración" : "valoraciones"}
                  )
                </span>
              </div>
              <ul className="mt-3 space-y-2">
                {valoraciones.map((v, i) => (
                  <li
                    key={`${v.autor}-${i}`}
                    className="border-t border-oro-400/15 pt-2"
                    data-testid="valoracion"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }, (_, n) => (
                          <Estrella
                            key={n}
                            llena={
                              n < Math.min(5, Math.max(1, Math.round(Number(v.estrellas) || 1)))
                            }
                            className="h-3 w-3"
                          />
                        ))}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section
            className="mt-4 rounded-lg border border-oro-400/20 bg-vino-950/50 p-4"
            data-testid="tu-valoracion"
            aria-label="Tu valoración"
          >
            <h4 className="text-[10px] font-bold uppercase tracking-[0.22em] text-oro-300/80">
              Tu valoración
            </h4>

            {user ? (
              miValoracion ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs text-pearl/70">
                    Ya valoraste esta pieza con {miValoracion.estrellas} estrellas.
                  </p>
                  <button
                    type="button"
                    aria-label="Eliminar valoración"
                    disabled={eliminando}
                    onClick={borrarValoracion}
                    className="transicion-suave rounded-lg border border-oro-400/40 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-oro-200 hover:bg-oro-400 hover:text-vino-950 disabled:opacity-60"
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
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-xs text-pearl/70">Inicia sesión para valorar</p>
                <button
                  type="button"
                  onClick={onAuthClick}
                  className="transicion-suave rounded-lg border border-oro-400/40 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-oro-200 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400 motion-reduce:transition-none"
                >
                  Iniciar sesión
                </button>
              </div>
            )}
            {exito && (
              <p role="status" className="mt-3 text-xs font-semibold text-emerald-400">
                ¡Gracias por tu valoración!
              </p>
            )}
            {exitoEliminacion && (
              <p role="status" className="mt-3 text-xs font-semibold text-emerald-400">
                Valoración eliminada
              </p>
            )}
            {error && (
              <p role="alert" className="mt-3 text-xs font-semibold text-red-300">
                {error}
              </p>
            )}
          </section>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center overflow-hidden rounded-lg border border-oro-400/40 bg-vino-950/60">
              <button
                onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                aria-label="Quitar una pieza"
                className="flex h-12 w-12 items-center justify-center text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
              >
                <IconoMenos className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-lg font-semibold text-white">{cantidad}</span>
              <button
                onClick={() => setCantidad((c) => Math.min(99, c + 1))}
                aria-label="Agregar una pieza"
                className="flex h-12 w-12 items-center justify-center text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
              >
                <IconoMas className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={() => {
                for (let i = 0; i < cantidad; i++) addItem(producto);
                setAgregado(true);
                setTimeout(() => setAgregado(false), 2000);
              }}
              className={`flex items-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold uppercase tracking-[0.14em] transition-all duration-300 ${
                agregado
                  ? "bg-oro-400 text-vino-950"
                  : "bg-oro-500 text-vino-950 shadow-lg shadow-oro-500/20 hover:-translate-y-0.5 hover:bg-oro-400"
              }`}
            >
              <IconoBolsa className="h-5 w-5" />
              {agregado ? "¡Agregado!" : "Agregar al Carrito"}
            </button>

            <a
              href={enlaceWhatsApp(mensaje)}
              target="_blank"
              rel="noreferrer"
              aria-label="Pedir por WhatsApp"
              title="Pedir por WhatsApp"
              className="flex grow items-center justify-center gap-2.5 rounded-lg bg-emerald-700 px-5 py-3.5 text-sm font-semibold uppercase tracking-[0.14em] text-white shadow-lg shadow-emerald-700/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-800 sm:grow-0"
            >
              <IconoWhatsApp className="h-5 w-5" />
              Pedir por WhatsApp
            </a>
          </div>

          <div className="mt-7 flex items-start gap-3 border-t border-oro-400/20 pt-5 text-sm leading-relaxed text-pearl/60">
            <IconoBendicion className="mt-0.5 h-5 w-5 shrink-0 text-oro-400" />
            <p>
              Incluye <strong className="text-white">bendición</strong>, bolsita de terciopelo y
              tarjeta con oración. Envío rastreable a todo Venezuela en 3–5 días hábiles.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
