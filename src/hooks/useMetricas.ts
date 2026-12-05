import { useCallback, useState } from "react";
import {
  obtenerMetrica,
  obtenerMetricas,
  type ContadorMetrica,
  type TipoMetrica,
} from "../lib/metricas";

/**
 * Hook para leer métricas de productos (vistas, clicks, favoritos).
 * Útil desde el panel de administración y el servidor MCP.
 */
export function useMetricas() {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const obtener = useCallback(async (productoId: string) => {
    setCargando(true);
    setError(null);
    try {
      return await obtenerMetrica(productoId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error al obtener métrica";
      setError(msg);
      return { vistas: 0, clicks: 0, favoritos: 0, actualizadoEn: null };
    } finally {
      setCargando(false);
    }
  }, []);

  const obtenerVarias = useCallback(async (productosIds: string[]) => {
    setCargando(true);
    setError(null);
    try {
      return await obtenerMetricas(productosIds);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error al obtener métricas";
      setError(msg);
      return {};
    } finally {
      setCargando(false);
    }
  }, []);

  /** Suma una métrica sobre varios productos (ej. total de vistas de la tienda). */
  const totalizar = useCallback((metricas: ContadorMetrica[], tipo: TipoMetrica) => {
    return metricas.reduce((suma, m) => suma + (m[tipo] ?? 0), 0);
  }, []);

  return { obtener, obtenerVarias, totalizar, cargando, error };
}
