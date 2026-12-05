import { useNavigate } from "react-router-dom";
import { IconoUsuario } from "../../../components/icons";
import { useAuth } from "../../../contexts/AuthContext";

/**
 * Cabecera superior del panel admin.
 * Muestra el usuario actual, su rol y un botón para cerrar sesión.
 */
export function AdminHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const manejarCerrarSesion = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <header className="shrink-0 border-b border-e2e8f0 bg-white px-6 sm:px-8">
      <div className="flex h-16 shrink-0 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <h2 className="text-sm font-semibold text-slate-900">Panel de administración</h2>
            <p className="text-[11px] text-slate-500">Epikas · Bisutería Artesanal Católica</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-sm">
            <IconoUsuario className="h-4 w-4 text-slate-400" />
            <span className="text-slate-600">{user?.email?.split("@")[0] ?? "Usuario"}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-800">
              Admin
            </span>
          </div>
          <button
            type="button"
            onClick={manejarCerrarSesion}
            className="flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-all duration-200 hover:bg-red-50 hover:border-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-700 motion-reduce:transition-none"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}
