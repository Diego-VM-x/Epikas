import { type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { IconoLogo } from "../../../components/icons";
import { AdminButtonSecundario } from "../components/AdminButton";
import { AdminSidebar } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";

/**
 * Layout principal del panel admin.
 * Fondo blanco, sidebar a la izquierda, cabecera superior, área de contenido.
 * Renderiza las vistas hijas mediante children.
 */
export function AdminLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen bg-white text-slate-900">
      <aside className="hidden lg:flex lg:w-64 flex-col border-r border-e2e8f0 bg-slate-50">
        <div className="flex h-16 shrink-0 items-center justify-between px-6 border-b border-e2e8f0 bg-white">
          <div className="flex items-center gap-2">
            <IconoLogo className="h-7 w-7 text-blue-900" />
            <span className="font-display font-bold text-blue-900 tracking-tight">Epikas</span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Admin
          </span>
        </div>
        <AdminSidebar />
        <div className="mt-auto border-t border-e2e8f0 p-4 bg-slate-50">
          <AdminButtonSecundario onClick={() => void navigate("/")} className="w-full">
            Volver a la tienda
          </AdminButtonSecundario>
        </div>
      </aside>

      <div className="flex flex-col flex-1">
        <AdminHeader />

        <main className="flex-1 overflow-y-auto bg-white p-6 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
