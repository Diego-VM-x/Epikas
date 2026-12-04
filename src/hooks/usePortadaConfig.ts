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
  titulo_joya: "a mano",
  subtitulo:
    "Piezas de bisutería artesanal católica, hechas una a una con acero, cuentas y tela. Para regalar y acompañar el día a día.",
  escritura: "«Todo lo que hagan, háganlo con amor.»",
  referencia: "— 1 Corintios 16, 14",
  taller_texto: "Taller activo: piezas hechas a mano en lotes pequeños",
  badge1: "Bisutería Artesanal Católica",
  badge2: "Acero, cuentas y tela · hecho a mano",
  banner_url: "/hero-banner.webp",
  producto_destacado_id: null,
  destacados_ids: [],
};

const STORAGE_KEY = "epikas_portada_config";

/** Evento interno: el panel de administración avisa a la portada tras guardar. */
export const EVENTO_CONFIG_PORTADA = "epikas:portada-config";

function texto(valor: unknown, porDefecto: string): string {
  return typeof valor === "string" ? valor : porDefecto;
}

/** Textos retirados del diseño: no se vuelven a mostrar aunque queden en Firestore. */
const TEXTOS_RETIRADOS = [
  "Bendecida en el taller",
  "Cada pieza, consagrada en oración",
  "Plata .925 y oro 18k",
  "Materiales nobles, sin excepciones",
  "Envío a todo Venezuela",
  "Rastreable, hasta tu puerta",
  // Copy retirado por decisión editorial: ni metales preciosos ni promesas espirituales.
  "plata .925",
  "plata pura",
  "oro de 18 quilates",
  "oro 18k",
  "baño de oro",
  "entrega de lujo",
  "alta joyería",
  "joyería fina",
  "joya cotidiana",
  "hecha joya",
  "joya",
  "piedras preciosas",
  "metales preciosos",
  "inversión",
  "pieza única",
  "orfebrería devocional",
  "cristal facetado",
  "bendición",
  "bendecida",
  "bendecido",
  "14 piezas disponibles",
  "3-5 días hábiles",
  "Envíos a todo Venezuela",
  "envío a todo venezuela",
  "envíos a todo venezuela",
  "envío rastreable",
  "piedras naturales",
  "materiales nobles",
] as const;

function sinTextosRetirados(valor: string, porDefecto: string): string {
  const limpio = valor.replace(/\s+/g, " ").trim();
  // Si el texto guardado menciona cualquier claim retirado (metales, envíos,
  // piedras, lujo...), se descarta completo: recortarlo palabra por palabra
  // dejaba frases rotas como «Piezas de forjadas a mano en y .».
  const contieneRetirado = TEXTOS_RETIRADOS.some((textoRetirado) =>
    limpio.toLowerCase().includes(textoRetirado.toLowerCase()),
  );
  return !limpio || contieneRetirado ? porDefecto : limpio;
}

/**
 * Los documentos antiguos pueden tener campos ausentes o `destacados_ids` con un
 * tipo distinto. Normalizamos antes de usar la configuración para que Portada
 * siempre reciba un arreglo de IDs y una URL de banner válidas.
 */
export function normalizarPortadaConfig(raw: unknown): PortadaConfig {
  const datos = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    ...DEFAULTS,
    ...datos,
    titulo_linea1: sinTextosRetirados(
      texto(datos.titulo_linea1, DEFAULTS.titulo_linea1),
      DEFAULTS.titulo_linea1,
    ),
    titulo_linea2: sinTextosRetirados(
      texto(datos.titulo_linea2, DEFAULTS.titulo_linea2),
      DEFAULTS.titulo_linea2,
    ),
    titulo_joya: sinTextosRetirados(
      texto(datos.titulo_joya, DEFAULTS.titulo_joya),
      DEFAULTS.titulo_joya,
    ),
    subtitulo: sinTextosRetirados(texto(datos.subtitulo, DEFAULTS.subtitulo), DEFAULTS.subtitulo),
    escritura: sinTextosRetirados(texto(datos.escritura, DEFAULTS.escritura), DEFAULTS.escritura),
    referencia: sinTextosRetirados(
      texto(datos.referencia, DEFAULTS.referencia),
      DEFAULTS.referencia,
    ),
    taller_texto: sinTextosRetirados(
      texto(datos.taller_texto, DEFAULTS.taller_texto),
      DEFAULTS.taller_texto,
    ),
    badge1: sinTextosRetirados(texto(datos.badge1, DEFAULTS.badge1), DEFAULTS.badge1),
    badge2: sinTextosRetirados(texto(datos.badge2, DEFAULTS.badge2), DEFAULTS.badge2),
    banner_url: texto(datos.banner_url, DEFAULTS.banner_url),
    producto_destacado_id:
      typeof datos.producto_destacado_id === "string" ? datos.producto_destacado_id : null,
    destacados_ids: Array.isArray(datos.destacados_ids)
      ? datos.destacados_ids.filter((id): id is string => typeof id === "string")
      : [],
  };
}

function loadLocal(): PortadaConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizarPortadaConfig(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveLocal(cfg: PortadaConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Almacenamiento no disponible: Firestore sigue siendo la fuente de verdad.
  }
}

export function usePortadaConfig() {
  const [config, setConfig] = useState<PortadaConfig>(DEFAULTS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let activo = true;
    void (async () => {
      try {
        const remoto = await leerConfig<PortadaConfig>("portada_config");
        const cfg = normalizarPortadaConfig(remoto ?? loadLocal() ?? DEFAULTS);
        if (!activo) return;
        setConfig(cfg);
        saveLocal(cfg);
      } catch {
        if (!activo) return;
        const local = loadLocal() ?? DEFAULTS;
        setConfig(local);
      } finally {
        if (activo) setLoading(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, []);

  // El panel de administración escribe en la misma colección; al guardar avisa
  // para que la portada abierta refleje el cambio sin recargar la página.
  useEffect(() => {
    const recargar = () => {
      void (async () => {
        try {
          const remoto = await leerConfig<PortadaConfig>("portada_config");
          if (!remoto) return;
          const cfg = normalizarPortadaConfig(remoto);
          setConfig(cfg);
          saveLocal(cfg);
        } catch {
          // Se mantiene la última configuración válida.
        }
      })();
    };
    window.addEventListener(EVENTO_CONFIG_PORTADA, recargar);
    return () => window.removeEventListener(EVENTO_CONFIG_PORTADA, recargar);
  }, []);

  const updateField = useCallback(
    async (field: keyof PortadaConfig, value: string | null) => {
      const next = normalizarPortadaConfig({ ...config, [field]: value });
      setConfig(next);
      saveLocal(next);
      try {
        await guardarConfig("portada_config", { ...next });
      } catch {
        // localStorage ya guardó el cambio.
      }
    },
    [config],
  );

  return { config, loading, updateField, defaults: DEFAULTS };
}
