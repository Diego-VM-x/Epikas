import { type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AdminButtonSecundario } from "../components/AdminButton";
import { AdminSidebar } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";

/**
 * Layout principal del panel de administración.
 * Diseño amplio que cubre toda la pantalla, con sidebar izquierda fija,
 * cabecera superior y área de contenido con máx. ancho para lectura cómoda.
 * Divisiones con líneas de colores suaves (oro/vino) para separar secciones.
 */
export function AdminLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen bg-[#F9F6F0] text-slate-900">
      {/* Sidebar izquierda */}
      <aside className="hidden lg:flex lg:w-72 flex-col border-r border-[#E8DFD1] bg-white z-20">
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

      {/* Área principal (cabecera + contenido) */}
      <div className="flex flex-col flex-1 min-w-0">
        <AdminHeader />

        <main className="flex-1 overflow-y-auto bg-[#F9F6F0] p-4 sm:p-6 lg:p-8">
          {/* Contenedor de contenido con fondo y bordes suaves */}
          <div className="max-w-7xl mx-auto">
            <div className="bg-white rounded-xl border border-[#E8DFD1] shadow-sm overflow-hidden">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
