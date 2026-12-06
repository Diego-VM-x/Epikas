import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Toast, { type AvisoToast } from "../../components/Toast";
import { AdminLayout } from "./layout/AdminLayout";
import { useAdminAuth } from "./hooks/useAdminAuth";

// Vistas lazy (code splitting por dominio del admin)
const LandingIndex = lazy(() => import("./views/landing/LandingIndex"));
const PortadaEditor = lazy(() => import("./views/landing/PortadaEditor"));
const ColeccionesEditor = lazy(() => import("./views/landing/ColeccionesEditor"));
const NosotrosEditor = lazy(() => import("./views/landing/NosotrosEditor"));
const SacramentosEditor = lazy(() => import("./views/landing/SacramentosEditor"));
const OrdenSecciones = lazy(() => import("./views/landing/OrdenSecciones"));

const CatalogoIndex = lazy(() => import("./views/catalogo/CatalogoIndex"));
const ProductoEditor = lazy(() => import("./views/catalogo/ProductoEditor"));
const TextosCatalogo = lazy(() => import("./views/catalogo/TextosCatalogo"));
const ImagenesTigris = lazy(() => import("./views/catalogo/ImagenesTigris"));

const ConfigGlobal = lazy(() => import("./views/configuracion/ConfigGlobal"));

const MetricasAdmin = lazy(() => import("./views/marketing/MetricasAdmin"));

/**
 * Raíz del panel de administración.
 * Se renderiza tanto en /admin (página completa) como como modal embebido.
 * Incluye su propio layout (sidebar + header) y routing interno por dominio.
 */
export default function AdminApp({
  abierto = true,
  esAdmin = true,
  onClose,
  onLogout,
}: {
  abierto?: boolean;
  esAdmin?: boolean;
  onClose?: () => void;
  onLogout?: () => void;
} = {}) {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [aviso, setAviso] = useState<AvisoToast | null>(null);

  useEffect(() => {
    if (!abierto) navigate("/");
  }, [abierto, navigate]);

  // Defensa en profundidad: si no es admin, salir del panel.
  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) {
      navigate("/", { replace: true });
      onClose?.();
    }
  }, [user, isAdmin, loading, navigate, onClose]);

  const notificar = (texto: string) => {
    const id = Date.now();
    setAviso({ id, texto });
    setTimeout(() => setAviso(null), 4000);
  };

  if (!abierto) return null;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm text-slate-500">Cargando panel de administración…</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6">
        <div className="max-w-md rounded-xl border border-e2e8f0 bg-white p-8 text-center shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Acceso restringido</h2>
          <p className="mt-3 text-[12px] leading-relaxed text-slate-500">
            Solo los administradores de Epikas pueden acceder a este panel.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 w-full rounded-lg border border-blue-900 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-blue-900 transition-all duration-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/20 motion-reduce:transition-none"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => {
                navigate("/");
                onClose?.();
              }}
              className="min-h-10 w-full rounded-lg border border-e2e8f0 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 transition-all duration-200 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/20 motion-reduce:transition-none"
            >
              Volver a la tienda
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-white">
      <AdminLayout>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/admin" element={<Navigate to="/admin/landing/portada" replace />} />
            <Route path="landing/portada" element={<PortadaEditor onAviso={notificar} />} />
            <Route path="landing/colecciones" element={<ColeccionesEditor onAviso={notificar} />} />
            <Route path="landing/nosotros" element={<NosotrosEditor onAviso={notificar} />} />
            <Route path="landing/sacramentos" element={<SacramentosEditor onAviso={notificar} />} />
            <Route path="landing/orden" element={<OrdenSecciones onAviso={notificar} />} />
            <Route path="catalogo/productos" element={<CatalogoIndex onAviso={notificar} />} />
            <Route
              path="catalogo/producto/nuevo"
              element={<ProductoEditor onAviso={notificar} modo="crear" />}
            />
            <Route
              path="catalogo/producto/:id"
              element={<ProductoEditor onAviso={notificar} modo="editar" />}
            />
            <Route path="catalogo/textos" element={<TextosCatalogo onAviso={notificar} />} />
            <Route path="imagenes" element={<ImagenesTigris onAviso={notificar} />} />
            <Route path="configuracion" element={<ConfigGlobal onAviso={notificar} />} />
            <Route path="marketing/metricas" element={<MetricasAdmin onAviso={notificar} />} />
            <Route path="*" element={<Navigate to="/admin/landing/portada" replace />} />
          </Routes>
        </Suspense>
      </AdminLayout>

      {aviso && <Toast aviso={aviso} />}
    </div>
  );
}
