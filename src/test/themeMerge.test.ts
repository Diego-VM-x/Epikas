import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));
import { mergeSiteConfig } from "../hooks/useEpikasTheme";
import { DEFAULT_SITE_CONFIG } from "../types";

describe("merge de configuración visual", () => {
  it("la configuración remota gana sobre la caché local", () => {
    const remoto = { ...DEFAULT_SITE_CONFIG, color_accent: "#123456" };
    const local = { ...DEFAULT_SITE_CONFIG, color_accent: "#D4AF37" };
    expect(mergeSiteConfig(remoto, local).color_accent).toBe("#123456");
  });

  it("usa la caché local solo cuando no hay remoto", () => {
    const local = { ...DEFAULT_SITE_CONFIG, color_accent: "#D4AF37" };
    expect(mergeSiteConfig(null, local).color_accent).toBe("#D4AF37");
  });
});
