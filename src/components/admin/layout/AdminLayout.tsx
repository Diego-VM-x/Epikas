import { type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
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
    <div className="flex min-h-screen bg-[#F9F6F0] text-slate-900">
      <aside className="hidden lg:flex lg:w-64 flex-col border-r border-[#E8DFD1] bg-white">
        <div className="flex h-16 shrink-0 items-center justify-between px-6 border-b border-[#E8DFD1] bg-gradient-to-r from-[#FDFBF7] to-white">
          <div className="flex items-center gap-2.5">
            <img src="/admin-logo.png" alt="Epikas" className="h-9 w-9 object-contain" />
            <span className="font-display font-bold text-[#5C162E] tracking-tight text-lg">
              Epikas
            </span>
          </div>
          <span className="rounded-full bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
            Admin
          </span>
        </div>
        <AdminSidebar />
        <div className="mt-auto border-t border-[#E8DFD1] p-4 bg-[#FDFBF7]">
          <AdminButtonSecundario onClick={() => void navigate("/")} className="w-full">
            Volver a la tienda
          </AdminButtonSecundario>
        </div>
      </aside>

      <div className="flex flex-col flex-1">
        <AdminHeader />

        <main className="flex-1 overflow-y-auto bg-[#F9F6F0] p-6 sm:p-8 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
