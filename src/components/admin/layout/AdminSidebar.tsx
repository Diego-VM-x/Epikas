import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpDown,
  BarChart3,
  HeartHandshake,
  Image,
  Layers,
  LayoutTemplate,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Wand2,
} from "lucide-react";
import type { AdminDominio } from "../types";

const DOMINIOS: {
  id: AdminDominio;
  label: string;
  icono: React.ComponentType<{ className?: string }>;
  rutas: {
    label: string;
    path: string;
    vista: string;
    icono: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    id: "landing",
    label: "Landing",
    icono: LayoutTemplate,
    rutas: [
      { label: "Portada", path: "/admin/landing/portada", vista: "portada", icono: Sparkles },
      {
        label: "Colecciones",
        path: "/admin/landing/colecciones",
        vista: "colecciones",
        icono: Layers,
      },
      {
        label: "Sobre Epikas",
        path: "/admin/landing/nosotros",
        vista: "nosotros",
        icono: HeartHandshake,
      },
      {
        label: "Encargos personalizados",
        path: "/admin/landing/sacramentos",
        vista: "sacramentos",
        icono: Wand2,
      },
      {
        label: "Orden de secciones",
        path: "/admin/landing/orden",
        vista: "orden-secciones",
        icono: ArrowUpDown,
      },
    ],
  },
  {
    id: "catalogo",
    label: "Catálogo",
    icono: ShoppingBag,
    rutas: [
      {
        label: "Productos",
        path: "/admin/catalogo/productos",
        vista: "catalogo-index",
        icono: Package,
      },
      { label: "Galería Tigris", path: "/admin/imagenes", vista: "imagenes-tigris", icono: Image },
    ],
  },
  {
    id: "marketing",
    label: "Negocio",
    icono: TrendingUp,
    rutas: [
      { label: "Métricas", path: "/admin/marketing/metricas", vista: "metricas", icono: BarChart3 },
      {
        label: "Datos de marca",
        path: "/admin/configuracion",
        vista: "config-global",
        icono: Settings,
      },
    ],
  },
];

/**
 * Barra lateral izquierda del panel admin estilo Notion.
 * Agrupa las vistas en 3 dominios con iconos coherentes y diseño compacto.
 */
export function AdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
      {DOMINIOS.map((dominio) => {
        const activa = dominio.rutas.some((r) => location.pathname === r.path);
        return (
          <div key={dominio.id}>
            <button
              type="button"
              onClick={() => {
                if (!activa) navigate(dominio.rutas[0].path);
              }}
              className={[
                "flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[11px] font-semibold uppercase tracking-wider",
                "transition-colors duration-150",
                activa ? "text-slate-900" : "text-slate-500 hover:text-slate-800",
              ].join(" ")}
            >
              <dominio.icono className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span>{dominio.label}</span>
            </button>
            <ul className="mt-1 space-y-0.5">
              {dominio.rutas.map((ruta) => {
                const rutaActiva = location.pathname === ruta.path;
                const IconoRuta = ruta.icono;
                return (
                  <li key={ruta.path}>
                    <Link
                      to={ruta.path}
                      className={[
                        "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium",
                        "transition-colors duration-150",
                        rutaActiva
                          ? "bg-slate-200/70 text-slate-900 font-semibold"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                      ].join(" ")}
                    >
                      <IconoRuta className="h-4 w-4 shrink-0 opacity-75" />
                      <span className="truncate">{ruta.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
