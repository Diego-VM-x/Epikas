import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminPanel from "../components/AdminPanel";
import AuthModal from "../components/AuthModal";
import Toast, { type AvisoToast } from "../components/Toast";
import { useAuth } from "../contexts/AuthContext";
import { usePageSections } from "../hooks/usePageSections";
import { useProductos } from "../hooks/useProductos";
import type { Producto } from "../types";

/**
 * Ruta real /admin. Reutiliza el panel que ya existía como modal, pero con
 * URL propia para que el dueño pueda guardarla y volver sin buscar el botón.
 * El acceso sigue protegido por Firebase Auth + rol admin en `perfiles/{uid}`.
 */
export default function AdminPage() {
  const navigate = useNavigate();
  const { user, isAdmin, loading, signOut } = useAuth();
  const { productos, agregarProducto, actualizarProducto, eliminarProducto, refetch } =
    useProductos();
  const { sections, toggleSection, reorderSections, updateSectionConfig } = usePageSections();
  const [authAbierto, setAuthAbierto] = useState(false);
  const [aviso, setAviso] = useState<AvisoToast | null>(null);

  const notificar = (texto: string) => setAviso({ id: Date.now(), texto });

  async function guardarProducto(p: Producto) {
    try {
      if (!p.id) await agregarProducto(p);
      else await actualizarProducto(p.id, p);
      await refetch();
      notificar("Pieza guardada");
    } catch {
      notificar("Error al guardar");
    }
  }

  async function borrarProducto(id: string) {
    try {
      await eliminarProducto(id);
      await refetch();
      notificar("Pieza eliminada");
    } catch {
      notificar("Error al eliminar");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-vino-950 text-marfil-100">
        <p role="status" className="text-sm">
          Comprobando sesión…
        </p>
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-vino-950 px-4">
        <div className="w-full max-w-md rounded-lg border border-oro-400/25 bg-[#1F1018] p-8 text-center shadow-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-oro-300">
            Epikas · Administración
          </p>
          <h1 className="mt-3 font-display text-2xl text-marfil-50">
            {user ? "Esta cuenta no es administradora" : "Panel en construcción"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-marfil-100/60">
            {user
              ? "Pide a la persona responsable del proyecto que asigne el rol admin a tu UID en Firestore (perfiles)."
              : "Inicia sesión con la cuenta de administración para gestionar las piezas del catálogo."}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            {!user && (
              <button
                type="button"
                onClick={() => setAuthAbierto(true)}
                className="min-h-11 rounded-lg bg-oro-400 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-vino-950 hover:bg-oro-300 focus-visible:ring-4 focus-visible:ring-oro-400/40"
              >
                Iniciar sesión
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => signOut()}
                className="min-h-11 rounded-lg border border-oro-400/30 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-marfil-100 hover:bg-vino-900"
              >
                Cerrar sesión
              </button>
            )}
            <Link
              to="/"
              className="min-h-11 rounded-lg border border-oro-400/20 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-marfil-100/70 hover:text-marfil-50"
            >
              Volver a la tienda
            </Link>
          </div>
        </div>
        <AuthModal abierto={authAbierto} onClose={() => setAuthAbierto(false)} />
      </main>
    );
  }

  return (
    <>
      <AdminPanel
        abierto
        esAdmin={isAdmin}
        productos={productos}
        editando={null}
        onClose={() => navigate("/")}
        onLogout={() => {
          void signOut();
          navigate("/");
        }}
        onSave={guardarProducto}
        onDelete={borrarProducto}
        onEditandoListo={() => undefined}
        sections={sections}
        onSectionToggle={toggleSection}
        onSectionReorder={reorderSections}
        onSectionUpdateConfig={updateSectionConfig}
      />
      <Toast aviso={aviso} />
    </>
  );
}
