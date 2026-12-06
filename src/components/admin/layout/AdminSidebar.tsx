import { useLocation } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import { IconoDestello, IconoGema, IconoCaja, IconoSubir } from "../../../components/icons";
import type { AdminDominio } from "../types";

const DOMINIOS: {
  id: AdminDominio;
  label: string;
  icono: React.ComponentType<{ className?: string }>;
  rutas: { label: string; path: string; vista: string }[];
}[] = [
  {
    id: "landing",
    label: "Landing",
    icono: IconoDestello,
    rutas: [
      { label: "Portada", path: "/admin/landing/portada", vista: "portada" },
      { label: "Colecciones", path: "/admin/landing/colecciones", vista: "colecciones" },
      { label: "Sobre Epikas", path: "/admin/landing/nosotros", vista: "nosotros" },
      {
        label: "Encargos personalizados",
        path: "/admin/landing/sacramentos",
        vista: "sacramentos",
      },
      { label: "Orden de secciones", path: "/admin/landing/orden", vista: "orden-secciones" },
    ],
  },
  {
    id: "catalogo",
    label: "Catálogo",
    icono: IconoCaja,
    rutas: [
      { label: "Productos", path: "/admin/catalogo/productos", vista: "catalogo-index" },
      {
        label: "Editor de producto",
        path: "/admin/catalogo/producto/nuevo",
        vista: "producto-editor",
      },
      { label: "Textos del catálogo", path: "/admin/catalogo/textos", vista: "textos-catalogo" },
    ],
  },
  {
    id: "imagenes",
    label: "Imágenes",
    icono: IconoSubir,
    rutas: [{ label: "Galería Tigris", path: "/admin/imagenes", vista: "imagenes-tigris" }],
  },
  {
    id: "configuracion",
    label: "Configuración",
    icono: IconoCaja,
    rutas: [{ label: "Datos de marca", path: "/admin/configuracion", vista: "config-global" }],
  },
  {
    id: "marketing",
    label: "Marketing",
    icono: IconoGema,
    rutas: [{ label: "Métricas", path: "/admin/marketing/metricas", vista: "metricas" }],
  },
];

export function AdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="flex-1 flex flex-col px-4 py-6 space-y-1">
      {DOMINIOS.map((dominio) => {
        const activa = dominio.rutas.some((r) => location.pathname.startsWith(r.path));
        return (
          <div key={dominio.id} className="mb-2">
            <button
              type="button"
              onClick={() => {
                // Navegar a la primera ruta del dominio si ninguna está activa
                if (!activa) navigate(dominio.rutas[0].path);
              }}
              className={[
                "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm font-semibold",
                "transition-all duration-200",
                activa
                  ? "border-blue-900 bg-blue-50 text-blue-900"
                  : "border-transparent text-slate-600 hover:bg-slate-50 hover:border-slate-200",
                "motion-reduce:transition-none",
              ].join(" ")}
            >
              <dominio.icono className="h-5 w-5 shrink-0" />
              <span>{dominio.label}</span>
            </button>
            <ul className="mt-1.5 space-y-0.5">
              {dominio.rutas.map((ruta) => {
                const rutaActiva = location.pathname === ruta.path;
                return (
                  <li key={ruta.path}>
                    <Link
                      to={ruta.path}
                      className={[
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-medium",
                        "transition-colors duration-200",
                        rutaActiva
                          ? "bg-blue-50 text-blue-900"
                          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900",
                      ].join(" ")}
                    >
                      <span className="h-1.5 w-1.5 rounded-full shrink-0">
                        {rutaActiva ? <span className="block h-full w-full bg-blue-900" /> : null}
                      </span>
                      {ruta.label}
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
