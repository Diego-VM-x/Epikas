import { useEffect, useState, type ReactNode } from "react";
import {
  IconoCerrar,
  IconoLlave,
  IconoCorazonFill,
  IconoCorazonOutline,
  IconoUsuario,
  IconoWhatsApp,
  IconoBuscar,
  IconoBolsa,
  IconoMoneda,
  IconoFlecha,
} from "./icons";
import { useCart } from "../contexts/CartContext";
import { useCurrency } from "../contexts/CurrencyContext";
import { trackEvent } from "../lib/analytics";
import { enlaceWhatsApp } from "../types";
import { mensajeAsesor } from "../lib/whatsappMensajes";
import { alternarAnimaciones, animacionesActivas } from "../lib/animaciones";
import ControlAnimaciones from "./ControlAnimaciones";

interface HeaderProps {
  user: { email?: string | null } | null;
  esAdmin: boolean;
  onAdmin: () => void;
  irA: (id: string) => void;
  favoritos: string[];
  onToggleFavorito: (id: string) => void;
  onAuthClick: () => void;
  onLogout: () => void;
  onFavoritosClick: () => void;
  onCarritoClick: () => void;
}

interface FilaMovilProps {
  etiqueta: string;
  icono: ReactNode;
  onClick: () => void;
  badge?: string;
  disabled?: boolean;
}

/** Fila grande y inequívoca para el menú móvil: icono SVG + texto + zona táctil >= 48px. */
function FilaMovil({ etiqueta, icono, onClick, badge, disabled = false }: FilaMovilProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="control-suave foco-oro flex min-h-12 w-full items-center gap-3 rounded-lg border border-oro-400/25 bg-vino-900/60 px-3 py-2.5 text-left text-base font-semibold text-marfil-100 hover:border-oro-400/60 hover:bg-vino-900 disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-oro-400/10 text-oro-300"
      >
        {icono}
      </span>
      <span className="flex-1">{etiqueta}</span>
      {badge && (
        <span className="rounded-full bg-oro-400/15 px-2.5 py-1 text-xs font-bold text-oro-300">
          {badge}
        </span>
      )}
    </button>
  );
}

const ENLACES = [
  { id: "colecciones", nombre: "Colecciones" },
  { id: "promesa", nombre: "Sobre Epikas" },
  { id: "sacramentos", nombre: "Pedidos personalizados" },
];

const enlaceContacto = () => enlaceWhatsApp(mensajeAsesor());

/* ---------------------------------------------------------------------------
 * Sistema único de botones de la cabecera.
 *
 * Todos los controles de la barra comparten geometría (altura, radio, borde),
 * tipografía (mayúsculas con tracking) y estados de foco/hover. Solo cambia
 * el COLOR de los dos llamados a la acción de marca: el carrito (dorado) y
 * WhatsApp (verde). Así la barra se lee como un solo bloque y nunca se
 * desborda hacia la derecha.
 * ------------------------------------------------------------------------- */
const PASTILLA_BASE =
  "control-suave foco-oro inline-flex min-h-11 items-center justify-center gap-2 rounded-full border transition duration-300";

/** Pastilla estándar: contorno dorado sobre el fondo vino. */
const PASTILLA = `${PASTILLA_BASE} border-oro-400/35 bg-vino-950/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-oro-200 hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950`;

/** Pastilla de solo icono: misma forma, versión circular. */
const PASTILLA_ICONO = `${PASTILLA_BASE} h-11 w-11 shrink-0 border-oro-400/35 bg-vino-950/40 p-0 text-oro-200 hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950`;

/** Carrito: relleno dorado (misma geometría que el resto, el padding se ajusta al uso). */
const PASTILLA_ORO = `${PASTILLA_BASE} border-oro-400 bg-oro-400 text-[11px] font-bold uppercase tracking-[0.14em] text-vino-950 shadow-lg shadow-oro-400/25 hover:bg-oro-300 hover:text-vino-950`;

/** WhatsApp: verde de marca (misma geometría que el resto, el padding se ajusta al uso). */
const PASTILLA_WHATSAPP = `${PASTILLA_BASE} border-emerald-300/40 bg-emerald-700 text-[11px] font-semibold uppercase tracking-[0.14em] text-white shadow-lg shadow-emerald-700/30 hover:bg-emerald-800`;

/** Enlaces de navegación: mismo diseño que "Colecciones" (subrayado dorado). */
const ENLACE_NAV =
  "enlace-nav foco-oro min-h-11 whitespace-nowrap px-1 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-marfil-100 transition-colors duration-300 hover:text-oro-300 aria-[current=page]:text-oro-300 motion-reduce:transition-none";

export default function Header({
  user,
  esAdmin,
  onAdmin,
  irA,
  favoritos,
  onAuthClick,
  onLogout,
  onFavoritosClick,
  onCarritoClick,
}: HeaderProps) {
  const { totalItems } = useCart();
  const { moneda, toggle, cargando } = useCurrency();
  const [scroll, setScroll] = useState(false);
  const [menu, setMenu] = useState(false);
  const [seccionActiva, setSeccionActiva] = useState("inicio");
  const [animaciones, setAnimaciones] = useState(animacionesActivas);

  useEffect(() => {
    const alCambiar = () => setAnimaciones(animacionesActivas());
    window.addEventListener("epikas:animaciones", alCambiar);
    return () => window.removeEventListener("epikas:animaciones", alCambiar);
  }, []);

  function cambiarAnimaciones() {
    setAnimaciones(alternarAnimaciones());
  }

  useEffect(() => {
    let cuadro = 0;
    const alBajar = () => {
      setScroll(window.scrollY > 40);
      if (typeof window.requestAnimationFrame !== "function") {
        actualizarSeccion();
        return;
      }
      if (cuadro) return;
      cuadro = window.requestAnimationFrame(() => {
        cuadro = 0;
        actualizarSeccion();
      });
    };
    const actualizarSeccion = () => {
      let activa = "inicio";
      let mejorTop = Number.NEGATIVE_INFINITY;
      for (const id of ["inicio", ...ENLACES.map((e) => e.id)]) {
        const seccion = document.getElementById(id);
        if (!seccion) continue;
        const top = seccion.getBoundingClientRect().top;
        if (top <= window.innerHeight * 0.4 && top > mejorTop) {
          mejorTop = top;
          activa = id;
        }
      }
      setSeccionActiva(activa);
    };
    alBajar();
    window.addEventListener("scroll", alBajar, { passive: true });
    return () => {
      window.removeEventListener("scroll", alBajar);
      if (cuadro && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(cuadro);
      }
    };
  }, []);

  // El desplegable tiene su propio scroll; bloquear el body evita saltos en móvil.
  useEffect(() => {
    if (!menu) return;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const alEsc = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", alEsc);
    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", alEsc);
    };
  }, [menu]);

  const navegar = (id: string) => {
    setMenu(false);
    irA(id);
  };

  const cerrarY = (accion: () => void) => {
    setMenu(false);
    accion();
  };

  const monedaActual = moneda === "USD" ? "USD $" : "Bs.";

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={`border-b border-oro-400/25 transition-[background-color,box-shadow] duration-500 motion-reduce:transition-none ${
          scroll ? "bg-vino-900/95 shadow-xl backdrop-blur-md" : "bg-vino-900/80 backdrop-blur-sm"
        }`}
      >
        {/* Una sola fila: marca + navegación a la izquierda, acciones a la derecha.
            El bloque de acciones nunca encoge (shrink-0), de modo que el carrito
            queda siempre visible; la navegación es lo único que cede espacio. */}
        <div className="relative mx-auto flex h-16 w-full max-w-[1240px] items-center gap-2 px-5 sm:h-20 sm:px-7 lg:h-[5.5rem] lg:gap-4 lg:px-8 2xl:max-w-[1600px] 2xl:px-10">
          {/* Marca: escudo + wordmark, siempre a la IZQUIERDA */}
          <button
            type="button"
            onClick={() => navegar("inicio")}
            data-testid="header-marca"
            className="control-suave foco-oro group flex min-h-11 min-w-11 shrink-0 items-center gap-2 py-1"
            aria-label="Epikas, ir al inicio"
          >
            <img
              data-testid="header-logo"
              src="/logo-nuevo.png"
              alt=""
              aria-hidden="true"
              className="h-12 w-auto drop-shadow-[0_8px_22px_rgba(212,175,55,0.55)] transition duration-500 group-hover:scale-105 sm:h-14 lg:h-16 2xl:h-20"
            />
            <span className="font-display text-xl font-medium uppercase tracking-[0.14em] text-white text-gold-shadow transition group-hover:text-oro-200 sm:text-2xl lg:text-2xl">
              Epikas
            </span>
          </button>

          {/* Navegación: enlaces con el diseño de "Colecciones" (subrayado dorado) */}
          <nav
            aria-label="Navegación principal"
            data-testid="nav-principal"
            className="hidden min-w-0 shrink items-center gap-5 overflow-hidden min-[1600px]:flex min-[1600px]:gap-6"
          >
            {ENLACES.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => navegar(e.id)}
                aria-current={seccionActiva === e.id ? "page" : undefined}
                className={ENLACE_NAV}
              >
                {e.nombre}
              </button>
            ))}
          </nav>

          {/* Acciones: agrupadas a la DERECHA, siempre completas */}
          <div
            data-testid="grupo-derecho"
            className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2"
          >
            <div
              data-testid="acciones-escritorio"
              className="hidden items-center gap-1.5 text-marfil-100 lg:flex lg:gap-2"
            >
              <button
                type="button"
                onClick={() => navegar("catalogo")}
                className={PASTILLA_ICONO}
                aria-label="Buscar en catálogo"
                title="Buscar en catálogo"
              >
                <IconoBuscar className="h-[18px] w-[18px]" />
              </button>

              <button
                type="button"
                onClick={onFavoritosClick}
                className={`${PASTILLA_ICONO} relative`}
                aria-label="Favoritos"
                title="Favoritos"
              >
                {favoritos.length > 0 ? (
                  <IconoCorazonFill className="h-5 w-5" />
                ) : (
                  <IconoCorazonOutline className="h-5 w-5" />
                )}
                {favoritos.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-oro-400 bg-oro-500 text-[9px] font-bold text-vino-950">
                    {favoritos.length}
                  </span>
                )}
              </button>

              {/* Moneda, junto al contacto por WhatsApp */}
              <button
                type="button"
                onClick={toggle}
                disabled={cargando}
                aria-label={`${monedaActual} · Cambiar moneda`}
                title="Cambiar moneda entre USD y bolívares"
                className={PASTILLA}
              >
                <IconoMoneda className="h-4 w-4" />
                <span>{monedaActual}</span>
                <svg
                  viewBox="0 0 24 24"
                  className="h-3 w-3 text-oro-400/70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3" />
                </svg>
              </button>

              {/* Opt-in de animaciones a la vista, sin tener que bajar al pie. */}
              <ControlAnimaciones
                nombreAccesible="Animaciones (cabecera)"
                compacto
                className={PASTILLA_ICONO}
              />

              {esAdmin ? (
                <button
                  type="button"
                  onClick={onAdmin}
                  aria-label="Panel de administración"
                  title="Panel de administración"
                  className={PASTILLA}
                >
                  <IconoLlave className="h-4 w-4" />
                  Panel
                </button>
              ) : user ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onAuthClick}
                    aria-label="Mi cuenta"
                    className={PASTILLA}
                  >
                    <IconoUsuario className="h-4 w-4" />
                    <span className="max-w-[64px] truncate">{user.email?.split("@")[0]}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className={`${PASTILLA_BASE} h-11 w-11 shrink-0 border-red-400/30 bg-vino-950/40 p-0 text-marfil-100/70 hover:border-red-400 hover:bg-red-500 hover:text-white`}
                    aria-label="Cerrar sesión"
                    title="Cerrar sesión"
                  >
                    <IconoCerrar className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onAuthClick}
                  aria-label="Ingresar"
                  className={PASTILLA}
                >
                  <IconoUsuario className="h-4 w-4" />
                  Ingresar
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => navegar("catalogo")}
              aria-current={seccionActiva === "catalogo" ? "page" : undefined}
              className={`${PASTILLA} hidden sm:inline-flex`}
            >
              Catálogo
            </button>

            {/* WhatsApp: único acceso, siempre verde, circular en móvil y con icono SVG */}
            <a
              href={enlaceContacto()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackEvent("Asesor");
                setMenu(false);
              }}
              aria-label="Contacta por WhatsApp"
              className={`${PASTILLA_WHATSAPP} h-11 w-11 shrink-0 p-0 sm:h-auto sm:w-auto sm:px-3.5 sm:py-1.5`}
            >
              <IconoWhatsApp className="h-5 w-5" />
              <span className="sr-only xl:not-sr-only xl:inline">WhatsApp</span>
            </a>

            {/* Carrito: botón dorado, el control más a la derecha en escritorio */}
            <button
              type="button"
              data-testid="carrito-escritorio"
              onClick={onCarritoClick}
              aria-label="Carrito de compras"
              title="Carrito de compras"
              className={`${PASTILLA_ORO} relative h-11 w-11 shrink-0 p-0 sm:h-auto sm:w-auto sm:gap-2 sm:px-3.5 sm:py-1.5`}
            >
              <IconoBolsa className="h-5 w-5" />
              <span className="sr-only xl:hidden">Carrito</span>
              <span className="hidden xl:inline">Carrito</span>
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-vino-950 bg-vino-950 text-[10px] font-bold text-oro-300">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Menú móvil: visible hasta que la navegación tiene espacio (2xl) */}
            <button
              type="button"
              onClick={() => setMenu((m) => !m)}
              className={`${PASTILLA_ICONO} min-[1600px]:hidden`}
              aria-label={menu ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menu}
              aria-controls="menu-movil"
            >
              {menu ? (
                <IconoCerrar className="h-5 w-5" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M4 12h16M4 17h10" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Menú móvil: filas grandes y etiquetadas, sin solapes y con cierre tras cada acción */}
      {menu && (
        <div
          id="menu-movil"
          data-testid="menu-movil"
          className="animar-panel max-h-[calc(100svh-5rem)] overflow-y-auto overscroll-contain border-t border-oro-400/15 bg-vino-950/98 px-4 pb-8 pt-4 backdrop-blur-md sm:px-6 min-[1600px]:hidden"
        >
          <nav aria-label="Navegación del sitio" className="flex flex-col gap-2">
            {ENLACES.map((e) => (
              <FilaMovil
                key={e.id}
                etiqueta={e.nombre}
                icono={<IconoFlecha className="h-5 w-5" />}
                onClick={() => cerrarY(() => irA(e.id))}
              />
            ))}
            <FilaMovil
              etiqueta="Catálogo"
              icono={<IconoFlecha className="h-5 w-5" />}
              onClick={() => navegar("catalogo")}
            />
          </nav>

          <div className="my-4 h-px bg-oro-400/20" aria-hidden="true" />

          <div aria-label="Acciones de la cuenta" className="flex flex-col gap-2">
            <FilaMovil
              etiqueta="Buscar"
              icono={<IconoBuscar className="h-5 w-5" />}
              onClick={() => cerrarY(() => irA("catalogo"))}
            />
            <FilaMovil
              etiqueta="Favoritos"
              icono={
                favoritos.length > 0 ? (
                  <IconoCorazonFill className="h-5 w-5" />
                ) : (
                  <IconoCorazonOutline className="h-5 w-5" />
                )
              }
              badge={favoritos.length > 0 ? String(favoritos.length) : undefined}
              onClick={() => cerrarY(onFavoritosClick)}
            />
            <FilaMovil
              etiqueta="Carrito"
              icono={<IconoBolsa className="h-5 w-5" />}
              badge={totalItems > 0 ? String(totalItems) : undefined}
              onClick={() => cerrarY(onCarritoClick)}
            />
            <FilaMovil
              etiqueta="Animaciones"
              icono={
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M4 12a8 8 0 0 1 13.6-5.7" />
                  <path d="M20 12a8 8 0 0 1-13.6 5.7" />
                  <path d="M17.6 3.4v2.9h2.9" />
                  <path d="M6.4 20.6v-2.9H3.5" />
                  <circle cx="12" cy="12" r="2.2" />
                </svg>
              }
              badge={animaciones ? "Activadas" : "Desactivadas"}
              onClick={() => cerrarY(cambiarAnimaciones)}
            />
            {user ? (
              <>
                <FilaMovil
                  etiqueta="Mi cuenta"
                  icono={<IconoUsuario className="h-5 w-5" />}
                  onClick={() => cerrarY(onAuthClick)}
                />
                <FilaMovil
                  etiqueta="Cerrar sesión"
                  icono={<IconoCerrar className="h-5 w-5" />}
                  onClick={() => cerrarY(onLogout)}
                />
              </>
            ) : (
              <FilaMovil
                etiqueta="Ingresar"
                icono={<IconoUsuario className="h-5 w-5" />}
                onClick={() => cerrarY(onAuthClick)}
              />
            )}
            {esAdmin && (
              <FilaMovil
                etiqueta="Panel de administración"
                icono={<IconoLlave className="h-5 w-5" />}
                onClick={() => cerrarY(onAdmin)}
              />
            )}
          </div>

          <p className="mt-6 text-center font-quote text-sm italic text-oro-300/80">
            Bisutería artesanal
          </p>
        </div>
      )}
    </header>
  );
}
