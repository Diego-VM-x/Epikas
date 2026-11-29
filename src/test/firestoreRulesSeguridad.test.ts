import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const reglas = readFileSync("firestore.rules", "utf8");
const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  headers?: { source: string; headers: { key: string; value: string }[] }[];
};

/** Extrae un bloque `match ... { ... }` balanceando llaves desde su cabecera. */
function extraerBloque(cabecera: string): string {
  const inicio = reglas.indexOf(cabecera);
  if (inicio === -1) return "";
  // El último carácter de la cabecera es la "{" que abre el bloque.
  const apertura = inicio + cabecera.length - 1;
  let profundidad = 0;
  for (let i = apertura; i < reglas.length; i++) {
    const c = reglas[i];
    if (c === "{") profundidad++;
    if (c === "}") {
      profundidad--;
      if (profundidad === 0) return reglas.slice(inicio, i + 1);
    }
  }
  return "";
}

function valorHeader(key: string): string {
  for (const grupo of vercel.headers ?? []) {
    const encontrado = grupo.headers.find((h) => h.key.toLowerCase() === key.toLowerCase());
    if (encontrado) return encontrado.value;
  }
  return "";
}

describe("reglas de seguridad de Firestore", () => {
  it("mantiene escritura exclusiva de administradores en catálogo y configuración", () => {
    for (const coleccion of ["productos", "site_config", "portada_config", "page_sections"]) {
      const bloque = extraerBloque(`match /${coleccion}/{id} {`);
      expect(bloque, `bloque ${coleccion} ausente`).not.toBe("");
      expect(bloque).toContain("allow read: if true;");
      expect(bloque).toMatch(/allow write:\s*if\s*esAdmin\(\);/);
    }
  });

  it("perfiles: lectura del propio usuario y escritura prohibida", () => {
    const bloque = extraerBloque("match /perfiles/{uid} {");
    expect(bloque).not.toBe("");
    expect(bloque).toContain("allow write: if false;");
    expect(bloque).toMatch(/request\.auth\.uid\s*==\s*uid/);
  });

  it("favoritos y carrito siguen limitados al uid del usuario", () => {
    for (const coleccion of ["favoritos", "carrito"]) {
      const bloque = extraerBloque(`match /${coleccion}/{uid}/items/{id} {`);
      expect(bloque, `bloque ${coleccion} ausente`).not.toBe("");
      expect(bloque).toMatch(
        /allow read, write:\s*if\s*request\.auth != null\s*&&\s*request\.auth\.uid == uid/,
      );
    }
  });

  it("define helpers de validación de texto y de estrellas", () => {
    expect(reglas).toMatch(
      /function esTexto\(valor, maximo\)\s*\{[\s\S]*?valor is string[\s\S]*?valor\.size\(\) >= 1[\s\S]*?valor\.size\(\) <= maximo/,
    );
    expect(reglas).toMatch(
      /function esEstrellas\(n\)\s*\{[\s\S]*?n is int[\s\S]*?n >= 1[\s\S]*?n <= 5/,
    );
  });

  it("valoraciones: la creación exige dueño, campos permitidos y longitudes", () => {
    const bloque = extraerBloque("match /valoraciones/{id} {");
    expect(bloque).not.toBe("");
    expect(bloque).toContain("allow read: if true;");

    const crear = bloque.slice(bloque.indexOf("allow create"));
    expect(crear).toMatch(/request\.auth != null/);
    expect(crear).toMatch(/request\.resource\.data\.uid\s*==\s*request\.auth\.uid/);
    expect(crear).toMatch(/keys\(\)\.hasOnly\(\[([^\]]*)\]\)/);
    const permitidos = crear.match(/hasOnly\(\[([^\]]*)\]\)/)?.[1] ?? "";
    for (const campo of ["productoId", "uid", "autor", "estrellas", "comentario", "fecha"]) {
      expect(permitidos, `falta ${campo} en hasOnly`).toContain(campo);
    }
    expect(crear).toMatch(/esTexto\(request\.resource\.data\.productoId,\s*128\)/);
    expect(crear).toMatch(/esTexto\(request\.resource\.data\.autor,\s*60\)/);
    expect(crear).toMatch(/esEstrellas\(request\.resource\.data\.estrellas\)/);
    expect(crear).toMatch(/'comentario' in request\.resource\.data/);
    expect(crear).toMatch(/comentario\.size\(\)\s*<=\s*500/);
  });

  it("valoraciones: actualizar valida campos y borrar conserva la propiedad", () => {
    const bloque = extraerBloque("match /valoraciones/{id} {");
    const actualizar = bloque.slice(bloque.indexOf("allow update"), bloque.indexOf("allow delete"));
    expect(actualizar.length).toBeGreaterThan(0);
    expect(actualizar).toMatch(/request\.auth\.uid\s*==\s*resource\.data\.uid/);
    expect(actualizar).toMatch(/keys\(\)\.hasOnly/);
    expect(actualizar).toMatch(/esTexto\(request\.resource\.data\.productoId,\s*128\)/);
    expect(actualizar).toMatch(/esTexto\(request\.resource\.data\.autor,\s*60\)/);
    expect(actualizar).toMatch(/esEstrellas\(request\.resource\.data\.estrellas\)/);
    expect(actualizar).toMatch(/comentario\.size\(\)\s*<=\s*500/);

    const borrar = bloque.slice(bloque.indexOf("allow delete"));
    expect(borrar).toMatch(/request\.auth\.uid\s*==\s*resource\.data\.uid/);
  });
});

describe("cabeceras de seguridad en vercel.json", () => {
  it("refuerza la CSP sin eliminar directivas ni orígenes existentes", () => {
    const csp = valorHeader("Content-Security-Policy");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("worker-src 'self'");
    expect(csp).toContain("upgrade-insecure-requests");

    for (const directiva of [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "script-src 'self' 'unsafe-inline' https://plausible.io",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self'",
      "manifest-src 'self'",
    ]) {
      expect(csp, `falta la directiva ${directiva}`).toContain(directiva);
    }
    for (const origen of [
      "https://*.googleapis.com",
      "https://identitytoolkit.googleapis.com",
      "https://securetoken.googleapis.com",
      "https://firestore.googleapis.com",
      "wss://firestore.googleapis.com",
      "https://t3.storage.dev",
      "https://*.t3.storage.dev",
      "https://ve.dolarapi.com",
      "https://plausible.io",
    ]) {
      expect(csp, `falta el origen ${origen}`).toContain(origen);
    }
  });

  it("conserva el resto de cabeceras de seguridad", () => {
    expect(valorHeader("X-Content-Type-Options")).toBe("nosniff");
    const hsts = valorHeader("Strict-Transport-Security");
    expect(hsts).toContain("max-age=31536000");
    expect(hsts).toContain("includeSubDomains");
    expect(hsts).toContain("preload");
    expect(valorHeader("X-Frame-Options")).toBe("DENY");
    expect(valorHeader("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });
});
