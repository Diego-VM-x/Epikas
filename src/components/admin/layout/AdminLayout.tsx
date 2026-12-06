import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { AdminButtonSecundario } from "../components/AdminButton";
import { AdminSidebar } from "./AdminSidebar";
import { AdminHeader } from "./AdminHeader";

const STORAGE_TEMA = "epikas_admin_tema";

/**
 * Layout principal estilo Notion (claro / oscuro).
 */
export function AdminLayout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [temaOscuro, setTemaOscuro] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_TEMA) === "oscuro";
    } catch {
      return false;
    }
  });

  const alternarTema = () => {
    setTemaOscuro((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_TEMA, next ? "oscuro" : "claro");
      } catch {
        // Ignora errores de almacenamiento en modo privado
      }
      return next;
    });
  };

  return (
    <div
      className={`admin-notion flex min-h-screen w-full bg-[#F7F7F5] text-[#37352F] ${
        temaOscuro ? "admin-dark" : ""
      }`}
    >
      {/* Sidebar izquierda estilo Notion */}
      <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col border-r border-slate-200 bg-[#FBFBFA] z-20">
        <div className="flex h-14 shrink-0 items-center justify-between px-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <img src="/admin-logo.png" alt="Epikas" className="h-7 w-7 object-contain" />
            <span className="font-display font-bold tracking-tight text-base text-slate-900">
              Epikas
            </span>
          </div>
          <span className="rounded-md bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-900">
            Admin
          </span>
        </div>
        <AdminSidebar />
        <div className="mt-auto border-t border-slate-200 p-3">
          <AdminButtonSecundario
            onClick={() => void navigate("/")}
            className="w-full justify-center gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a la tienda
          </AdminButtonSecundario>
        </div>
      </aside>

      {/* Área principal (cabecera + contenido) */}
      <div className="flex flex-col flex-1 min-w-0">
        <AdminHeader temaOscuro={temaOscuro} onAlternarTema={alternarTema} />

        <main className="flex-1 overflow-y-auto bg-[#F7F7F5] p-3 sm:p-4 lg:p-5">
          <div className="w-full">
            <div className="bg-white rounded-lg border border-slate-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
