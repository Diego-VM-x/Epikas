import { useCallback, useEffect, useState } from "react";
import { guardarConfig, leerConfig } from "../lib/firestore/config";
import type { SiteConfigMap, ThemePreset } from "../types";
import { DEFAULT_SITE_CONFIG, THEME_PRESETS } from "../types";

const STORAGE_KEY = "epikas_site_config";

function loadLocal(): SiteConfigMap | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocal(cfg: SiteConfigMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

function applyCSSVariables(cfg: SiteConfigMap, palette?: ThemePreset["palette"]) {
  const root = document.documentElement;

  root.style.setProperty("--epikas-accent", cfg.color_accent);
  root.style.setProperty("--epikas-primary", cfg.color_primary);
  root.style.setProperty("--epikas-bg", cfg.color_background);
  root.style.setProperty("--epikas-surface", cfg.color_surface);
  root.style.setProperty("--epikas-text", cfg.color_text);
  root.style.setProperty("--epikas-font-heading", cfg.font_heading);
  root.style.setProperty("--epikas-font-body", cfg.font_body);
  root.style.setProperty("--epikas-radius", `${cfg.border_radius}px`);
  root.style.setProperty("--epikas-hero-overlay", String(cfg.hero_overlay_opacity));
  root.style.setProperty("--epikas-section-spacing", `${cfg.section_spacing}px`);

  if (palette) {
    const oroLabels = ["100", "200", "300", "400", "500", "600", "700"];
    palette.oro.forEach((c, i) => root.style.setProperty(`--color-oro-${oroLabels[i]}`, c));

    const vinoLabels = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
    palette.vino.forEach((c, i) => root.style.setProperty(`--color-vino-${vinoLabels[i]}`, c));

    const marfilLabels = ["50", "100", "200", "300"];
    palette.marfil.forEach((c, i) =>
      root.style.setProperty(`--color-marfil-${marfilLabels[i]}`, c),
    );
  }

  root.style.setProperty("--color-tinta", cfg.color_text);
  root.style.setProperty("--color-pearl", cfg.color_background);
  root.style.setProperty("--font-display", cfg.font_heading);
  root.style.setProperty("--font-sans", cfg.font_body);
}

export function mergeSiteConfig(
  remoto: SiteConfigMap | null,
  local: SiteConfigMap | null,
): SiteConfigMap {
  return { ...DEFAULT_SITE_CONFIG, ...(local ?? {}), ...(remoto ?? {}) };
}

export function useEpikasTheme() {
  const [config, setConfig] = useState<SiteConfigMap>(DEFAULT_SITE_CONFIG);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const remoto = await leerConfig<SiteConfigMap>("site_config");
        const cfg = mergeSiteConfig(remoto, loadLocal());
        setConfig(cfg);
        saveLocal(cfg);
        const preset = THEME_PRESETS.find((p) => p.id === cfg.active_theme_id);
        applyCSSVariables(cfg, preset?.palette);
      } catch {
        const local = loadLocal();
        if (local) {
          setConfig(local);
          applyCSSVariables(local);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const updateConfig = useCallback(
    async (updates: Partial<SiteConfigMap>) => {
      const next = { ...config, ...updates };
      const themeId = next.active_theme_id || "default";
      const preset = THEME_PRESETS.find((p) => p.id === themeId);

      if (updates.active_theme_id) {
        const newPreset = THEME_PRESETS.find((p) => p.id === updates.active_theme_id);
        if (newPreset) Object.assign(next, newPreset.config);
      }

      setConfig(next);
      saveLocal(next);
      applyCSSVariables(next, preset?.palette);

      try {
        await guardarConfig("site_config", next);
      } catch (e) {
        console.warn("Firestore save failed:", e);
      }
    },
    [config],
  );

  return { config, loading, updateConfig, defaults: DEFAULT_SITE_CONFIG };
}
