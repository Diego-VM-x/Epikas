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

export function usePageSections() {
  const [sections, setSections] = useState<PageSection[]>(DEFAULT_SECTIONS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return suscribirSecciones((remotas) => {
      const limpiar = (lista: PageSection[]) =>
        lista.filter((s) => esSeccionValida(s.component_name));
      const validas = limpiar(remotas);
      const resultado = validas.length ? validas : limpiar(loadLocal() ?? DEFAULT_SECTIONS);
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
