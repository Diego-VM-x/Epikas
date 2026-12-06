import { useCallback, useEffect, useState } from "react";
import { guardarSecciones, suscribirSecciones } from "../lib/firestore/config";
import type { PageSection } from "../types";
import { DEFAULT_SECTIONS, esSeccionValida } from "../types";

const STORAGE_KEY = "epikas_page_sections";

function loadLocal(): PageSection[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocal(sections: PageSection[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sections));
}

function normalizarSecciones(lista: PageSection[]): PageSection[] {
  const porNombre = new Map<string, PageSection>();
  for (const s of [...lista].sort((a, b) => a.order_index - b.order_index)) {
    if (esSeccionValida(s.component_name) && !porNombre.has(s.component_name)) {
      porNombre.set(s.component_name, s);
    }
  }
  for (const def of DEFAULT_SECTIONS) {
    if (!porNombre.has(def.component_name)) {
      porNombre.set(def.component_name, def);
    }
  }
  return Array.from(porNombre.values()).sort((a, b) => a.order_index - b.order_index);
}

export function usePageSections() {
  const [sections, setSections] = useState<PageSection[]>(DEFAULT_SECTIONS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return suscribirSecciones((remotas) => {
      const validas = remotas.filter((s) => esSeccionValida(s.component_name));
      const base = validas.length ? validas : (loadLocal() ?? DEFAULT_SECTIONS);
      const resultado = normalizarSecciones(base);
      setSections(resultado);
      saveLocal(resultado);
      setLoading(false);
    });
  }, []);

  const toggleSection = useCallback(
    async (id: string) => {
      const updated = sections.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s));
      setSections(updated);
      saveLocal(updated);
      await guardarSecciones(updated);
    },
    [sections],
  );

  const reorderSections = useCallback(async (newOrder: PageSection[]) => {
    const reordered = newOrder.map((s, i) => ({ ...s, order_index: i }));
    setSections(reordered);
    saveLocal(reordered);
    await guardarSecciones(reordered);
  }, []);

  const updateSectionConfig = useCallback(
    async (id: string, config_data: Record<string, unknown>) => {
      const updated = sections.map((s) => (s.id === id ? { ...s, config_data } : s));
      setSections(updated);
      saveLocal(updated);
      await guardarSecciones(updated);
    },
    [sections],
  );

  return { sections, loading, toggleSection, reorderSections, updateSectionConfig };
}
