import { useEffect, useState } from "react";
import { IconoOrdenar } from "../../../../components/icons";
import { usePageSections } from "../../../../hooks/usePageSections";
import type { PageSection } from "../../../../types";
import {
  AdminCard,
  AdminCardHeader,
  AdminCardBody,
  AdminCardFooter,
} from "../../components/AdminCard";
import { AdminButton, AdminButtonSecundario } from "../../components/AdminButton";
import { AdminToggle } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

const LABEL_POR_SECCION: Record<PageSection["component_name"], string> = {
  Portada: "Portada / Hero",
  Colecciones: "Colecciones",
  Catalogo: "Catálogo de productos",
  Sacramentos: "Sacramentos / Encargos",
  Nosotros: "Nosotros",
};

/**
 * Editor de orden y visibilidad de las secciones de la landing.
 * Permite activar/ocultar y reordenar las secciones de la página principal.
 */
export default function OrdenSecciones({ onAviso }: { onAviso: (texto: string) => void }) {
  const { sections, toggleSection, reorderSections } = usePageSections();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orden, setOrden] = useState<PageSection[]>(
    [...sections].sort((a, b) => a.order_index - b.order_index),
  );

  useEffect(() => {
    const vistas = new Set<string>();
    const unicas = [...sections]
      .sort((a, b) => a.order_index - b.order_index)
      .filter((s) => {
        if (vistas.has(s.component_name)) return false;
        vistas.add(s.component_name);
        return true;
      });
    setOrden(unicas);
  }, [sections]);

  const handleToggle = async (id: string) => {
    setError(null);
    setOrden((prev) => prev.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s)));
    try {
      await toggleSection(id);
      onAviso("Sección actualizada");
    } catch {
      setError("No se pudo actualizar la visibilidad de la sección");
    }
  };

  const moverArriba = (idx: number) => {
    if (idx === 0) return;
    const next = [...orden];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    next.forEach((s, i) => (s.order_index = i));
    setOrden(next);
  };

  const moverAbajo = (idx: number) => {
    if (idx === orden.length - 1) return;
    const next = [...orden];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    next.forEach((s, i) => (s.order_index = i));
    setOrden(next);
  };

  const guardarOrden = async () => {
    setGuardando(true);
    setError(null);
    try {
      await reorderSections(orden);
      onAviso("Orden de secciones guardado");
    } catch {
      setError("No se pudo guardar el orden");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Orden de secciones"
        descripcion="Define qué secciones se muestran en la home y en qué orden aparecen."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Landing" />
        <AdminSeccionTitulo
          titulo="Visibilidad y orden"
          descripcion="Activa u oculta cada sección y arrastra o usa las flechas para reordenar."
        />
      </AdminSection>

      <div className="space-y-3">
        {orden.length === 0 ? (
          <div className="rounded-xl border border-dashed border-e2e8f0 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-500">No hay secciones configuradas.</p>
          </div>
        ) : (
          orden.map((seccion, idx) => (
            <AdminCard
              key={seccion.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:border-blue-900/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-e2e8f0 text-[11px] font-bold text-slate-600">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {LABEL_POR_SECCION[seccion.component_name] ?? seccion.component_name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {seccion.is_active ? "Visible" : "Oculta"} · orden {seccion.order_index}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <AdminToggle
                  checked={seccion.is_active}
                  onChange={() => void handleToggle(seccion.id)}
                  etiquetaActivo="Visible"
                  etiquetaInactivo="Oculta"
                />
                <div className="flex gap-1">
                  <AdminButtonSecundario
                    onClick={() => void moverArriba(idx)}
                    disabled={idx === 0}
                    className="text-[10px] px-3 py-1.5"
                  >
                    ↑
                  </AdminButtonSecundario>
                  <AdminButtonSecundario
                    onClick={() => void moverAbajo(idx)}
                    disabled={idx === orden.length - 1}
                    className="text-[10px] px-3 py-1.5"
                  >
                    ↓
                  </AdminButtonSecundario>
                </div>
              </div>
            </AdminCard>
          ))
        )}
      </div>

      <AdminCardFooter>
        <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
          {error && <p className="text-[11px] font-medium text-red-600 sm:self-start">{error}</p>}
          <AdminButtonSecundario
            onClick={() =>
              void setOrden([...sections].sort((a, b) => a.order_index - b.order_index))
            }
            className="text-[10px] px-4 py-2"
          >
            Deshacer cambios
          </AdminButtonSecundario>
          <AdminButton
            disabled={guardando}
            onClick={guardarOrden}
            className="text-[10px] px-4 py-2"
          >
            {guardando ? "Guardando…" : "Guardar orden"}
          </AdminButton>
        </div>
      </AdminCardFooter>
    </AdminContent>
  );
}
