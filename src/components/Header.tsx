import { useEffect, useState } from "react";
import {
  IconoCerrar,
  IconoLlave,
  IconoCorazonFill,
  IconoCorazon,
  IconoUsuario,
  IconoWhatsApp,
  IconoBuscar,
  IconoBolsa,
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

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={`border-b border-oro-400/25 transition-all duration-500 ${
          scroll ? "bg-vino-900/95 shadow-xl backdrop-blur-md" : "bg-vino-900/80 backdrop-blur-sm"
        }`}
      >
        <div className="mx-auto flex h-24 max-w-[1600px] items-center justify-between gap-6 px-4 sm:px-6 lg:h-28 lg:gap-8 xl:max-w-[1920px] xl:px-10">
          {/* Navegación */}
          <nav className="hidden items-center space-x-8 text-xs font-semibold uppercase tracking-[0.18em] text-marfil-100 xl:flex 2xl:text-sm">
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

          {/* Marca: símbolo amplio + wordmark elegante, sin subtítulo */}
          <button
            onClick={() => navegar("inicio")}
            className="group flex shrink-0 items-center justify-center gap-3 py-2"
            aria-label="Epikas, ir al inicio"
          >
            <img
              src="/logo-nuevo.png"
              alt="Epikas"
              className="h-14 w-auto drop-shadow-[0_8px_22px_rgba(212,175,55,0.55)] transition duration-500 group-hover:scale-105 sm:h-16 2xl:h-20"
            />
            <span className="font-display text-3xl font-medium tracking-[0.22em] text-white text-gold-shadow sm:text-4xl 2xl:text-5xl">
              Epikas
            </span>
          </button>

          {/* Acciones */}
          <div className="flex items-center gap-3 text-marfil-100 sm:gap-4">
            <button
              onClick={() => navegar("catalogo")}
              className="flex items-center space-x-1.5 text-xs font-medium transition hover:text-oro-400"
              aria-label="Buscar en catálogo"
            >
              <IconoBuscar className="h-4 w-4" />
              <span className="hidden text-xs uppercase tracking-[0.15em] text-marfil-100/70 2xl:inline">
                Buscar
              </span>
            </button>

            <button
              onClick={onFavoritosClick}
              className="relative flex items-center space-x-1.5 p-1 transition hover:text-oro-400"
              aria-label="Favoritos"
            >
              <IconoCorazon className="h-[18px] w-[18px]" />
              <span className="hidden text-xs uppercase tracking-[0.15em] text-marfil-100/70 2xl:inline">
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
              className="relative flex items-center space-x-1.5 p-1 transition hover:text-oro-400"
              aria-label="Carrito de compras"
            >
              <IconoBolsa className="h-[18px] w-[18px]" />
              <span className="hidden text-xs uppercase tracking-[0.15em] text-marfil-100/70 2xl:inline">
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
              className="flex items-center gap-1.5 rounded-full border border-oro-400/40 px-3 py-2 text-xs font-semibold text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 disabled:opacity-50"
            >
              <span aria-hidden="true">🌎</span>
              <span>{moneda === "USD" ? "USD $" : "Bs."}</span>
              <span className="text-[9px] text-oro-400/70" aria-hidden="true">
                ↔
              </span>
            </button>

            <a
              href={enlaceContacto()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("Asesor Sacro")}
              aria-label="Contacta por WhatsApp"
              className="hidden items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-lg shadow-emerald-600/40 ring-1 ring-emerald-300/40 transition hover:bg-emerald-700 hover:shadow-emerald-600/60 sm:inline-flex"
            >
              <IconoWhatsApp className="h-4 w-4" />
              <span>Contacta por WhatsApp</span>
            </a>

            {esAdmin ? (
              <button
                onClick={onAdmin}
                aria-label="Panel de administración"
                className="hidden items-center gap-2 rounded-full border border-oro-400/50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 sm:flex"
              >
                <IconoLlave className="h-3.5 w-3.5" />
                Panel
              </button>
            ) : user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  onClick={() => {
                    /* toggle user menu */
                  }}
                  aria-label="Mi cuenta"
                  className="flex items-center gap-2 rounded-full border border-oro-400/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
                >
                  <IconoUsuario className="h-3.5 w-3.5" />
                  <span className="max-w-[80px] truncate">{user.email?.split("@")[0]}</span>
                </button>
                <button
                  onClick={onLogout}
                  className="rounded-full border border-oro-400/20 px-2.5 py-1.5 text-[10px] font-medium text-marfil-100/50 transition hover:border-red-400 hover:text-red-400"
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  <IconoCerrar className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={onAuthClick}
                aria-label="Ingresar"
                className="hidden items-center gap-2 rounded-full border border-oro-400/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 sm:flex"
              >
                <IconoUsuario className="h-3.5 w-3.5" />
                Ingresar
              </button>
            )}

            {/* Menú móvil */}
            <button
              onClick={() => setMenu((m) => !m)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition hover:bg-oro-400 hover:text-vino-950 xl:hidden"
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

      {/* Menú móvil */}
      {menu && (
        <div className="border-t border-oro-400/15 bg-vino-950/98 px-5 py-8 backdrop-blur-md xl:hidden">
          <nav className="flex flex-col gap-6">
            {ENLACES.map((e) => (
              <button
                key={e.id}
                onClick={() => navegar(e.id)}
                className="text-left font-display text-lg font-medium uppercase tracking-[0.15em] text-marfil-100/85 transition hover:text-oro-300"
              >
                {e.nombre}
              </button>
            ))}
            <div className="mt-4 flex flex-col gap-3">
              <a
                href={enlaceContacto()}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 rounded-full bg-oro-400 px-6 py-3.5 text-sm font-bold uppercase tracking-[0.12em] text-vino-950"
              >
                <IconoWhatsApp className="h-4 w-4" />
                Contacta por WhatsApp
              </a>
              <button
                onClick={toggle}
                disabled={cargando}
                className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-oro-300"
              >
                <span aria-hidden="true">🌎</span>
                Moneda: {moneda === "USD" ? "USD $" : "Bs."}
              </button>
              <button
                onClick={() => {
                  setMenu(false);
                  onFavoritosClick();
                }}
                className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-oro-300"
              >
                {favoritos.length > 0 ? (
                  <IconoCorazonFill className="h-4 w-4" />
                ) : (
                  <IconoCorazon className="h-4 w-4" />
                )}
                Favoritos {favoritos.length > 0 && `(${favoritos.length})`}
              </button>
              {!user && (
                <button
                  onClick={() => {
                    setMenu(false);
                    onAuthClick();
                  }}
                  className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-oro-300"
                >
                  <IconoUsuario className="h-4 w-4" />
                  Ingresar
                </button>
              )}
              {user && (
                <button
                  onClick={() => {
                    setMenu(false);
                    onLogout();
                  }}
                  className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-oro-300"
                >
                  Cerrar sesión
                </button>
              )}
              {esAdmin && (
                <button
                  onClick={() => {
                    setMenu(false);
                    onAdmin();
                  }}
                  className="flex items-center justify-center gap-2 rounded-full border border-oro-400/50 px-6 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-oro-300"
                >
                  <IconoLlave className="h-4 w-4" />
                  Panel de administración
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
