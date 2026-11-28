import { useEffect, useState } from "react";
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
} from "./icons";
import { useCart } from "../contexts/CartContext";
import { useCurrency } from "../contexts/CurrencyContext";
import { trackEvent } from "../lib/analytics";
import { enlaceWhatsApp } from "../types";
import { mensajeAsesor } from "../lib/whatsappMensajes";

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

  useEffect(() => {
    const alBajar = () => setScroll(window.scrollY > 40);
    alBajar();
    window.addEventListener("scroll", alBajar, { passive: true });
    return () => window.removeEventListener("scroll", alBajar);
  }, []);

  const navegar = (id: string) => {
    setMenu(false);
    irA(id);
  };

  const cerrarY = (accion: () => void) => {
    setMenu(false);
    accion();
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={`border-b border-oro-400/25 transition-all duration-500 ${
          scroll ? "bg-vino-900/95 shadow-xl backdrop-blur-md" : "bg-vino-900/80 backdrop-blur-sm"
        }`}
      >
        <div className="relative mx-auto flex h-20 max-w-[1600px] items-center justify-between gap-3 px-4 sm:h-24 sm:px-6 lg:h-28 lg:gap-6 xl:max-w-[1920px] xl:px-10">
          {/* Navegación: solo escritorio ancho */}
          <nav className="hidden flex-1 items-center gap-6 text-[13px] font-semibold uppercase tracking-[0.14em] text-marfil-100 xl:flex 2xl:gap-8 2xl:text-sm">
            {ENLACES.map((e) => (
              <button
                key={e.id}
                onClick={() => navegar(e.id)}
                className="whitespace-nowrap border-b border-transparent pb-1 transition hover:border-oro-400 hover:text-oro-300"
              >
                {e.nombre}
              </button>
            ))}
          </nav>

          {/* Marca: centro exacto del header en escritorio */}
          <button
            onClick={() => navegar("inicio")}
            className="group flex shrink-0 items-center justify-center gap-2.5 py-2 lg:absolute lg:left-1/2 lg:-translate-x-1/2"
            aria-label="Epikas, ir al inicio"
          >
            <img
              src="/logo-nuevo.png"
              alt="Epikas"
              className="h-14 w-auto drop-shadow-[0_8px_22px_rgba(212,175,55,0.55)] transition duration-500 group-hover:scale-105 sm:h-16 2xl:h-20"
            />
            <span className="hidden font-display text-2xl font-medium uppercase tracking-[0.22em] text-white text-gold-shadow transition group-hover:text-oro-200 lg:inline 2xl:text-4xl">
              Epikas
            </span>
          </button>

          {/* Acciones */}
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {/* En móvil (<lg) estas acciones viven dentro del menú */}
            <div
              data-testid="acciones-escritorio"
              className="hidden items-center gap-3 text-marfil-100 lg:flex 2xl:gap-4"
            >
              <button
                onClick={() => navegar("catalogo")}
                className="flex items-center space-x-2 text-xs font-medium transition hover:text-oro-400 2xl:text-sm"
                aria-label="Buscar en catálogo"
              >
                <IconoBuscar className="h-[18px] w-[18px]" />
                <span className="hidden uppercase tracking-[0.14em] text-marfil-100/80 2xl:inline 2xl:text-sm">
                  Buscar
                </span>
              </button>

              <button
                onClick={onFavoritosClick}
                className="relative flex items-center space-x-2 p-1 transition hover:text-oro-400"
                aria-label="Favoritos"
              >
                {favoritos.length > 0 ? (
                  <IconoCorazonFill className="h-5 w-5" />
                ) : (
                  <IconoCorazonOutline className="h-5 w-5" />
                )}
                <span className="hidden text-xs uppercase tracking-[0.14em] text-marfil-100/80 2xl:inline 2xl:text-sm">
                  Favoritos
                </span>
                {favoritos.length > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-oro-400 bg-oro-500 text-[9px] font-bold text-vino-950">
                    {favoritos.length}
                  </span>
                )}
              </button>

              <button
                onClick={onCarritoClick}
                className="relative flex items-center space-x-2 p-1 transition hover:text-oro-400"
                aria-label="Carrito de compras"
              >
                <IconoBolsa className="h-5 w-5" />
                <span className="hidden text-xs uppercase tracking-[0.14em] text-marfil-100/80 2xl:inline 2xl:text-sm">
                  Carrito
                </span>
                {totalItems > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-oro-400 bg-oro-500 text-[9px] font-bold text-vino-950">
                    {totalItems}
                  </span>
                )}
              </button>

              {/* Moneda, junto al contacto por WhatsApp */}
              <button
                onClick={toggle}
                disabled={cargando}
                aria-label="Cambiar moneda"
                title="Cambiar moneda entre USD y bolívares"
                className="flex items-center gap-1.5 rounded-full border border-oro-400/40 px-3 py-2 text-xs font-semibold text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 disabled:opacity-50 2xl:text-sm"
              >
                <IconoMoneda className="h-4 w-4" />
                <span>{moneda === "USD" ? "USD $" : "Bs."}</span>
                <span className="text-[9px] text-oro-400/70" aria-hidden="true">
                  ↔
                </span>
              </button>

              {esAdmin ? (
                <button
                  onClick={onAdmin}
                  aria-label="Panel de administración"
                  className="inline-flex items-center gap-2 rounded-full border border-oro-400/50 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 2xl:text-xs"
                >
                  <IconoLlave className="h-4 w-4" />
                  Panel
                </button>
              ) : user ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      /* toggle user menu */
                    }}
                    aria-label="Mi cuenta"
                    className="flex items-center gap-2 rounded-full border border-oro-400/40 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 2xl:text-xs"
                  >
                    <IconoUsuario className="h-4 w-4" />
                    <span className="max-w-[88px] truncate">{user.email?.split("@")[0]}</span>
                  </button>
                  <button
                    onClick={onLogout}
                    className="rounded-full border border-oro-400/20 px-2.5 py-2 text-[11px] font-medium text-marfil-100/50 transition hover:border-red-400 hover:text-red-400"
                    aria-label="Cerrar sesión"
                    title="Cerrar sesión"
                  >
                    <IconoCerrar className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={onAuthClick}
                  aria-label="Ingresar"
                  className="inline-flex items-center gap-2 rounded-full border border-oro-400/40 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 2xl:text-xs"
                >
                  <IconoUsuario className="h-4 w-4" />
                  Ingresar
                </button>
              )}
            </div>

            {/* WhatsApp: siempre visible, verde y con icono SVG */}
            <a
              href={enlaceContacto()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("Asesor Sacro")}
              aria-label="Contacta por WhatsApp"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3.5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-lg shadow-emerald-600/40 ring-1 ring-emerald-300/40 transition hover:bg-emerald-700 hover:shadow-emerald-600/60 sm:px-5 2xl:text-sm"
            >
              <IconoWhatsApp className="h-5 w-5" />
              <span className="hidden xl:inline">WhatsApp</span>
            </a>

            {/* Menú móvil */}
            <button
              onClick={() => setMenu((m) => !m)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 lg:hidden"
              aria-label={menu ? "Cerrar menú" : "Abrir menú"}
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
                >
                  <path d="M4 7h16M4 12h16M4 17h10" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Menú móvil: concentra todas las acciones que no caben en la barra */}
      {menu && (
        <div className="max-h-[calc(100svh-5rem)] overflow-y-auto border-t border-oro-400/15 bg-vino-950/98 px-5 pb-8 pt-6 backdrop-blur-md lg:hidden">
          <nav className="flex flex-col gap-6">
            {ENLACES.map((e) => (
              <button
                key={e.id}
                onClick={() => navegar(e.id)}
                className="text-left font-display text-xl font-medium uppercase tracking-[0.12em] text-marfil-100/85 transition hover:text-oro-300"
              >
                {e.nombre}
              </button>
            ))}
            <button
              onClick={() => navegar("catalogo")}
              className="flex items-center gap-2 text-left text-base font-medium uppercase tracking-[0.14em] text-marfil-100/85 transition hover:text-oro-300"
            >
              <IconoBuscar className="h-5 w-5 text-oro-300" />
              Buscar en catálogo
            </button>
          </nav>

          <div className="mt-7 flex flex-col gap-3">
            <a
              href={enlaceContacto()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("Asesor Sacro")}
              aria-label="Contacta por WhatsApp"
              className="flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-white shadow-lg shadow-emerald-600/30"
            >
              <IconoWhatsApp className="h-5 w-5" />
              Contacta por WhatsApp
            </a>
            <button
              onClick={toggle}
              disabled={cargando}
              aria-label="Cambiar moneda"
              className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
            >
              <IconoMoneda className="h-5 w-5" />
              Moneda: {moneda === "USD" ? "USD $" : "Bs."}
            </button>
            <button
              onClick={() => cerrarY(onFavoritosClick)}
              className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
            >
              {favoritos.length > 0 ? (
                <IconoCorazonFill className="h-5 w-5" />
              ) : (
                <IconoCorazonOutline className="h-5 w-5" />
              )}
              Favoritos {favoritos.length > 0 && `(${favoritos.length})`}
            </button>
            <button
              onClick={() => cerrarY(onCarritoClick)}
              aria-label="Carrito de compras"
              className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
            >
              <IconoBolsa className="h-5 w-5" />
              Carrito{totalItems > 0 && ` (${totalItems})`}
            </button>
            {!user && (
              <button
                onClick={() => cerrarY(onAuthClick)}
                className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
              >
                <IconoUsuario className="h-5 w-5" />
                Ingresar
              </button>
            )}
            {user && (
              <>
                <button
                  onClick={() => cerrarY(onLogout)}
                  className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
                >
                  <IconoCerrar className="h-5 w-5" />
                  Cerrar sesión
                </button>
                <button
                  onClick={() => cerrarY(onFavoritosClick)}
                  className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
                >
                  <IconoUsuario className="h-5 w-5" />
                  Mi cuenta
                </button>
              </>
            )}
            {esAdmin && (
              <button
                onClick={() => cerrarY(onAdmin)}
                className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
              >
                <IconoLlave className="h-5 w-5" />
                Panel de administración
              </button>
            )}
          </div>

          <p className="mt-7 text-center font-quote text-sm italic text-oro-300/80">
            Tu fe, hecha joya
          </p>
        </div>
      )}
    </header>
  );
}
