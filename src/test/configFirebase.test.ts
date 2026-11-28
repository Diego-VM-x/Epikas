import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { firebaseConfigCompleto, getFirebaseConfig, usarFirebase } from "../lib/env";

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
