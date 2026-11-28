import { describe, expect, it } from "vitest";
import { mensajeErrorAuth } from "../lib/authErrores";

describe("mensajes de error de autenticación", () => {
  it("explica cómo activar Google cuando el proveedor está deshabilitado", () => {
    expect(mensajeErrorAuth({ code: "auth/operation-not-allowed" })).toContain("Sign-in method");
  });

  it("explica el dominio no autorizado", () => {
    expect(mensajeErrorAuth({ code: "auth/unauthorized-domain" })).toContain(
      "Dominios autorizados",
    );
  });

  it("mantiene el mensaje original si no es conocido", () => {
    expect(mensajeErrorAuth({ code: "auth/otro", message: "Fallo inesperado" })).toBe(
      "Fallo inesperado",
    );
  });
});
