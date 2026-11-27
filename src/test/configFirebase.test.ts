import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { getFirebaseConfig, usarFirebase } from "../lib/env";

afterEach(() => {
  vi.unstubAllEnvs();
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

  it("usarFirebase respeta el flag por dominio", () => {
    vi.stubEnv("VITE_BACKEND", "firebase");
    vi.stubEnv("VITE_USE_FIREBASE_PRODUCTOS", "true");
    expect(usarFirebase("productos")).toBe(true);

    vi.stubEnv("VITE_USE_FIREBASE_PRODUCTOS", "false");
    expect(usarFirebase("productos")).toBe(false);
  });
});
