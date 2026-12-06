import { useNavigate } from "react-router-dom";
import { LogOut, Moon, Sun, User } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";

interface AdminHeaderProps {
  temaOscuro?: boolean;
  onAlternarTema?: () => void;
}

/**
 * Cabecera superior estilo Notion del panel admin.
 * Muestra el usuario actual, alternador claro/oscuro y cerrar sesión.
 */
export function AdminHeader({ temaOscuro = false, onAlternarTema }: AdminHeaderProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const manejarCerrarSesion = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <header className="shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6">
      <div className="flex h-14 shrink-0 items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/admin-logo.png" alt="Epikas" className="h-7 w-7 object-contain lg:hidden" />
          <div className="flex flex-col">
            <h2 className="text-sm font-semibold text-slate-900">Panel de administración</h2>
            <p className="text-[11px] text-slate-500">Epikas · Espacio de trabajo</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {onAlternarTema && (
            <button
              type="button"
              onClick={onAlternarTema}
              aria-label={temaOscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
              title={temaOscuro ? "Tema claro" : "Tema oscuro"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            >
              {temaOscuro ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          )}
          <div className="hidden sm:flex items-center gap-1.5 text-xs">
            <User className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-600">{user?.email?.split("@")[0] ?? "Usuario"}</span>
            <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
              Admin
            </span>
          </div>
          <button
            type="button"
            onClick={manejarCerrarSesion}
            className="flex min-h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 hover:border-red-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}
