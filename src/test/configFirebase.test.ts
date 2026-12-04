import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { renderHook, waitFor } from "@testing-library/react";
import { firebaseConfigCompleto, getFirebaseConfig, usarFirebase } from "../lib/env";
import { normalizarPortadaConfig, usePortadaConfig } from "../hooks/usePortadaConfig";
import { leerConfig } from "../lib/firestore/config";

/** Copy retirado: bisutería artesanal católica, sin lujo, metales preciosos ni bendiciones. */
const PROHIBIDAS: RegExp[] = [
  /\blujo\b/i,
  /\balta joyería\b/i,
  /\bjoyería fina\b/i,
  /\bpiedras preciosas\b/i,
  /\bpiedras\b/i,
  /\boro\b/i,
  /\bplata\b/i,
  /\bmetales preciosos\b/i,
  /\binversión\b/i,
  /\bpieza única\b/i,
  /\bbendici[oó]n\b/i,
  /\bbendecid[ao]s?\b/i,
  /\b14 piezas\b/i,
  /\bdías hábiles\b/i,
  /\benvíos?\b/i,
  /\borfebrería devocional\b/i,
  /\bcristal facetado\b/i,
  /\basesor sacro\b/i,
  /\btu fe, hecha joya\b/i,
];

vi.mock("../lib/firestore/config", () => ({
  leerConfig: vi.fn(async () => null),
  guardarConfig: vi.fn(async () => undefined),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("configuración de Firebase", () => {
  it("lanza error con el nombre de la variable cuando falta la API key", () => {
    vi.stubEnv("VITE_FIREBASE_API_KEY", "");
    expect(() => getFirebaseConfig()).toThrow("VITE_FIREBASE_API_KEY");
  });

  it("firestore.rules exige rol admin para escribir productos", () => {
    const rules = readFileSync("firestore.rules", "utf8");
    expect(rules).toContain("request.auth.uid");
    expect(rules).toContain("role == 'admin'");
    expect(rules).toContain("allow read: if true");
  });

  it("la interfaz puede cargar sin variables de Firebase", async () => {
    for (const clave of [
      "VITE_FIREBASE_API_KEY",
      "VITE_FIREBASE_AUTH_DOMAIN",
      "VITE_FIREBASE_PROJECT_ID",
      "VITE_FIREBASE_STORAGE_BUCKET",
      "VITE_FIREBASE_MESSAGING_SENDER_ID",
      "VITE_FIREBASE_APP_ID",
    ]) {
      vi.stubEnv(clave, "");
    }
    expect(firebaseConfigCompleto()).toBe(false);
    const modulo = await import("../lib/firebase");
    expect(modulo.firebaseDisponible).toBe(false);
    expect(modulo.db).toBeDefined();
  });

  it("el CSP permite subir imágenes a Tigris", () => {
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
      headers: { headers: { key: string; value: string }[] }[];
    };
    const csp = vercel.headers[1].headers.find((h) => h.key === "Content-Security-Policy");
    expect(csp?.value).toContain("https://t3.storage.dev");
  });

  it("usarFirebase respeta el flag por dominio", () => {
    vi.stubEnv("VITE_BACKEND", "firebase");
    vi.stubEnv("VITE_USE_FIREBASE_PRODUCTOS", "true");
    expect(usarFirebase("productos")).toBe(true);

    vi.stubEnv("VITE_USE_FIREBASE_PRODUCTOS", "false");
    expect(usarFirebase("productos")).toBe(false);
  });
});

describe("configuración de la portada", () => {
  it("normaliza datos antiguos sin destacados_ids ni banner_url válidos", async () => {
    localStorage.setItem(
      "epikas_portada_config",
      JSON.stringify({ titulo_linea1: "ANTIGUO", destacados_ids: ["p-1"] }),
    );
    vi.mocked(leerConfig).mockResolvedValueOnce({
      destacados_ids: null,
      banner_url: 42,
    } as never);

    const { result } = renderHook(() => usePortadaConfig());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.config.destacados_ids).toEqual([]);
    expect(result.current.config.banner_url).toBe("/hero-banner.webp");
    expect(result.current.config.titulo_linea1).toBe("TU FE,");
  });

  it("los DEFAULTS y el HTML no contienen copy prohibido", async () => {
    const { result } = renderHook(() => usePortadaConfig());
    const html = readFileSync("index.html", "utf8");
    const fuentes: [string, string][] = [
      ["DEFAULTS", JSON.stringify(result.current.defaults)],
      ["index.html", html],
    ];

    for (const [nombre, texto] of fuentes) {
      for (const patron of PROHIBIDAS) {
        expect(patron.test(texto), `${nombre} contiene ${patron.source}`).toBe(false);
      }
    }
  });

  it("sanea una configuración legacy con oro 18k y bendecida al normalizarla", () => {
    const base = normalizarPortadaConfig({});
    const legacy = normalizarPortadaConfig({
      titulo_linea1: "TU FE,",
      titulo_joya: "joya",
      subtitulo: "oro 18k",
      escritura: "orfebrería devocional",
      taller_texto: "14 piezas disponibles",
      badge1: "Entrega de lujo",
      badge2: "bendecida",
    });

    expect(legacy.titulo_joya).toBe(base.titulo_joya);
    expect(legacy.titulo_joya).not.toMatch(/hecha joya/i);
    expect(legacy.subtitulo).toBe(base.subtitulo);
    expect(legacy.escritura).toBe(base.escritura);
    expect(legacy.taller_texto).toBe(base.taller_texto);
    expect(legacy.badge1).toBe(base.badge1);
    expect(legacy.badge2).toBe(base.badge2);

    for (const valor of [
      legacy.subtitulo,
      legacy.escritura,
      legacy.taller_texto,
      legacy.badge1,
      legacy.badge2,
    ]) {
      for (const patron of PROHIBIDAS) {
        expect(patron.test(valor), `quedó ${patron.source} en "${valor}"`).toBe(false);
      }
    }
  });
});
