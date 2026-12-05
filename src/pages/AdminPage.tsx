import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import AdminApp from "../components/admin/AdminApp";
import Toast, { type AvisoToast } from "../components/Toast";

/**
 * Ruta real /admin. Renderiza el nuevo panel de administración (AdminApp)
 * con su propio layout y routing interno por dominio (Landing, Catálogo,
 * Imágenes, Configuración).
 *
 * El acceso sigue protegido por Firebase Auth + rol admin en `perfiles/{uid}`,
 * validado dentro de AdminApp mediante useAdminAuth.
 */
export default function AdminPage() {
  const navigate = useNavigate();
  const { loading } = useAuth();
  const [aviso, setAviso] = useState<AvisoToast | null>(null);

  const notificar = (texto: string) => setAviso({ id: Date.now(), texto });

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm text-slate-500">Comprobando sesión…</p>
      </main>
    );
  }

  return (
    <>
      <AdminApp onClose={() => navigate("/")} onLogout={() => navigate("/")} />
      <Toast aviso={aviso} />
    </>
  );
}
