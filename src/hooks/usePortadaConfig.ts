import { useCallback, useEffect, useState } from "react";
import { guardarConfig, leerConfig } from "../lib/firestore/config";

export interface PortadaConfig {
  titulo_linea1: string;
  titulo_linea2: string;
  titulo_joya: string;
  subtitulo: string;
  escritura: string;
  referencia: string;
  taller_texto: string;
  badge1: string;
  badge2: string;
  banner_url: string;
  producto_destacado_id: string | null;
  destacados_ids: string[];
}

const DEFAULTS: PortadaConfig = {
  titulo_linea1: "TU FE,",
  titulo_linea2: "HECHA",
  titulo_joya: "joya",
  subtitulo:
    "Piezas de orfebrería devocional forjadas a mano en plata .925 y oro de 18 quilates. Cada pieza porta una historia sagrada y viaja consagrada en oración.",
  escritura: "«Yo soy la luz del mundo; quien me sigue no caminará en tinieblas.»",
  referencia: "— San Juan 8, 12",
  taller_texto: "Taller activo: Solo 14 piezas disponibles esta semana",
  badge1: "Colección Sacra 2026",
  badge2: "Bendecida en el Taller",
  banner_url: "/hero-banner.png",
  producto_destacado_id: null,
  destacados_ids: [],
};

const STORAGE_KEY = "epikas_portada_config";

function loadLocal(): PortadaConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocal(cfg: PortadaConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export function usePortadaConfig() {
  const [config, setConfig] = useState<PortadaConfig>(DEFAULTS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const remoto = await leerConfig<PortadaConfig>("portada_config");
        const cfg = remoto ? { ...DEFAULTS, ...remoto } : (loadLocal() ?? DEFAULTS);
        setConfig(cfg);
        saveLocal(cfg);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const updateField = useCallback(
    async (field: keyof PortadaConfig, value: string | null) => {
      const next = { ...config, [field]: value };
      setConfig(next);
      saveLocal(next);
      try {
        await guardarConfig("portada_config", next);
      } catch {
        // localStorage ya guardó el cambio
      }
    },
    [config],
  );

  return { config, loading, updateField, defaults: DEFAULTS };
}
