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
  { id: "catalogo", nombre: "Colecciones" },
  { id: "promesa", nombre: "Sobre Epikas" },
  { id: "sacramentos", nombre: "Pedidos personalizados" },
];

const enlaceContacto = () => enlaceWhatsApp(mensajeAsesor());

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
        {/* Abajo de 2xl: flex (marca izquierda / acciones derecha). En 2xl+: grid
            1fr auto 1fr para que la nav quede realmente centrada, sin importar
            el ancho de la marca ni de las acciones. */}
        <div className="relative mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:h-20 sm:px-6 lg:h-[5.5rem] lg:gap-6 xl:max-w-[1920px] xl:px-10 2xl:grid 2xl:grid-cols-[1fr_auto_1fr]">
          {/* Marca: escudo + wordmark, siempre a la IZQUIERDA */}
          <button
            type="button"
            onClick={() => navegar("inicio")}
            data-testid="header-marca"
            className="control-suave foco-oro group flex min-h-11 min-w-11 shrink-0 items-center gap-2 py-1 2xl:min-w-0"
            aria-label="Epikas, ir al inicio"
          >
            <img
              data-testid="header-logo"
              src="/logo-nuevo.png"
              alt=""
              aria-hidden="true"
              className="h-12 w-auto drop-shadow-[0_8px_22px_rgba(212,175,55,0.55)] transition duration-500 group-hover:scale-105 sm:h-16 lg:h-20 2xl:h-24"
            />
            <span className="font-display text-xl font-medium uppercase tracking-[0.14em] text-white text-gold-shadow transition group-hover:text-oro-200 sm:text-2xl lg:text-3xl 2xl:text-4xl">
              Epikas
            </span>
          </button>

          {/* Navegación: columna central del grid en 2xl+, centrada por construcción */}
          <nav
            aria-label="Navegación principal"
            data-testid="nav-centrada"
            className="hidden items-center justify-center gap-7 text-center text-base font-semibold uppercase tracking-[0.14em] text-marfil-100 2xl:flex 2xl:text-lg"
          >
            {ENLACES.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => navegar(e.id)}
                aria-current={seccionActiva === e.id ? "page" : undefined}
                className="enlace-nav foco-oro min-h-11 whitespace-nowrap px-1 text-center text-marfil-100 transition-colors duration-300 hover:text-oro-300 aria-[current=page]:text-oro-300 motion-reduce:transition-none"
              >
                {e.nombre}
              </button>
            ))}
          </nav>

          {/* Acciones: agrupadas a la DERECHA */}
          <div
            data-testid="grupo-derecho"
            className="ml-auto flex items-center gap-2 sm:gap-3 2xl:min-w-0"
          >
            <div
              data-testid="acciones-escritorio"
              className="hidden items-center gap-3 text-marfil-100 lg:flex 2xl:gap-4"
            >
              <button
                type="button"
                onClick={() => navegar("catalogo")}
                className="control-suave foco-oro flex min-h-11 items-center space-x-2 text-sm font-medium hover:text-oro-400"
                aria-label="Buscar en catálogo"
              >
                <IconoBuscar className="h-[18px] w-[18px]" />
              </button>

              <button
                type="button"
                onClick={onFavoritosClick}
                className="control-suave foco-oro relative flex min-h-11 items-center space-x-2 p-1 hover:text-oro-400"
                aria-label="Favoritos"
              >
                {favoritos.length > 0 ? (
                  <IconoCorazonFill className="h-5 w-5" />
                ) : (
                  <IconoCorazonOutline className="h-5 w-5" />
                )}
                {favoritos.length > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-oro-400 bg-oro-500 text-[9px] font-bold text-vino-950">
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
                className="control-suave foco-oro flex min-h-11 items-center gap-1.5 rounded-full border border-oro-400/40 px-3 py-1.5 text-sm font-semibold text-oro-300 hover:bg-oro-400 hover:text-vino-950 disabled:opacity-50"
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
              <ControlAnimaciones nombreAccesible="Animaciones (cabecera)" compacto />

              {esAdmin ? (
                <button
                  type="button"
                  onClick={onAdmin}
                  aria-label="Panel de administración"
                  title="Panel de administración"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-oro-400/50 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 control-suave foco-oro hover:bg-oro-400 hover:text-vino-950"
                >
                  <IconoLlave className="h-4 w-4" />
                  Panel
                </button>
              ) : user ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onAuthClick}
                    aria-label="Mi cuenta"
                    className="flex min-h-11 items-center gap-2 rounded-full border border-oro-400/40 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 control-suave foco-oro hover:bg-oro-400 hover:text-vino-950"
                  >
                    <IconoUsuario className="h-4 w-4" />
                    <span className="max-w-[88px] truncate">{user.email?.split("@")[0]}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="control-suave foco-oro flex min-h-11 min-w-11 items-center justify-center rounded-full border border-oro-400/20 px-2.5 py-1.5 text-xs font-medium text-marfil-100/50 hover:border-red-400 hover:text-red-400"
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
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-oro-400/40 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 control-suave foco-oro hover:bg-oro-400 hover:text-vino-950"
                >
                  <IconoUsuario className="h-4 w-4" />
                  Ingresar
                </button>
              )}
            </div>

            <a
              href="/catalogo"
              className="control-suave foco-oro hidden min-h-11 items-center rounded-full border border-oro-400/40 px-3.5 py-1.5 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 hover:bg-oro-400 hover:text-vino-950 sm:inline-flex"
            >
              Catálogo
            </a>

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
              className="control-suave foco-oro inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg shadow-emerald-700/40 ring-1 ring-emerald-300/40 hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-emerald-700/60 sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2 xl:px-5"
            >
              <IconoWhatsApp className="h-5 w-5" />
              <span className="sr-only sm:not-sr-only sm:inline">WhatsApp</span>
            </a>

            {/* Carrito: botón dorado, el control más a la derecha en escritorio */}
            <button
              type="button"
              data-testid="carrito-escritorio"
              onClick={onCarritoClick}
              aria-label="Carrito de compras"
              title="Carrito de compras"
              className="control-suave foco-oro relative inline-flex h-11 w-11 min-h-11 items-center justify-center gap-2 rounded-full bg-oro-400 px-0 py-0 text-sm font-bold uppercase tracking-[0.12em] text-vino-950 shadow-lg shadow-oro-400/30 hover:-translate-y-0.5 hover:bg-oro-300 sm:h-auto sm:w-auto sm:px-3.5 sm:py-1.5"
            >
              <IconoBolsa className="h-5 w-5" />
              <span className="sr-only">Carrito</span>
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-vino-950 bg-vino-950 text-[10px] font-bold text-oro-300">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Menú móvil: visible hasta que la navegación centrada tiene espacio (2xl) */}
            <button
              type="button"
              onClick={() => setMenu((m) => !m)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 control-suave foco-oro hover:bg-oro-400 hover:text-vino-950 2xl:hidden"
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
          className="animar-panel max-h-[calc(100svh-5rem)] overflow-y-auto overscroll-contain border-t border-oro-400/15 bg-vino-950/98 px-4 pb-8 pt-4 backdrop-blur-md sm:px-6 2xl:hidden"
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
            <a
              href="/catalogo"
              onClick={() => setMenu(false)}
              className="foco-oro flex min-h-12 w-full items-center gap-3 rounded-lg border border-oro-400/25 bg-vino-900/60 px-3 text-base font-semibold text-marfil-100"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-oro-400/10 text-oro-300"
              >
                <IconoFlecha className="h-5 w-5" />
              </span>
              Catálogo
            </a>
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
              etiqueta="Moneda"
              icono={<IconoMoneda className="h-5 w-5" />}
              badge={monedaActual}
              onClick={() => cerrarY(toggle)}
              disabled={cargando}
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
