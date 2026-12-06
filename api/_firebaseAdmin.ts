/**
 * Credenciales de Firebase para las funciones serverless.
 *
 * El archivo va en el prefijo `_` para que Vercel no lo cuente como función.
 *
 * Se aceptan dos formas de configurar el service account en Vercel:
 * 1. FIREBASE_SERVICE_ACCOUNT_B64  → el JSON completo en base64 (recomendado).
 *    Es una sola cadena sin comillas, sin barras invertidas ni saltos de línea,
 *    así que ningún editor puede alterarla al pegarla.
 * 2. FIREBASE_SERVICE_ACCOUNT_JSON → el JSON en una línea (formato clásico).
 *
 * Además se repara la private_key: si los `\n` llegaron escapados o con CRLF,
 * se reconstruye el PEM en bloques de 64 caracteres antes de entregárselo a
 * firebase-admin. Un valor pegado mal ya no debería tumbar el sitio.
 */
import type { ServiceAccount } from "firebase-admin/app";

type Cuenta = ServiceAccount & { private_key?: string };

/** Devuelve el texto de la credencial (JSON) venga de la variable que venga. */
export function credencialesCrudas(): string | undefined {
  const base64 = process.env.FIREBASE_SERVICE_ACCOUNT_B64;
  if (base64 && base64.trim()) {
    try {
      return Buffer.from(base64.trim(), "base64").toString("utf8").trim();
    } catch {
      return undefined;
    }
  }
  return process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
}

/** Reconstruye un PEM válido a partir de lo que haya llegado. */
export function normalizarPem(clave: unknown): string {
  if (typeof clave !== "string" || clave.length === 0) return "";
  const texto = clave
    .replace(/\\\\n/g, "\n") // "\\n" (escape doble) -> salto real
    .replace(/\\n/g, "\n") // "\n" literal -> salto real
    .replace(/\r/g, "");
  const bloque = texto.match(/-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/);
  if (!bloque) return texto.trim();
  const cuerpo = bloque[1].replace(/[^A-Za-z0-9+/=]/g, "");
  const lineas = cuerpo.match(/.{1,64}/g) ?? [];
  return `-----BEGIN PRIVATE KEY-----\n${lineas.join("\n")}\n-----END PRIVATE KEY-----\n`;
}

/** Convierte el texto de la credencial en un objeto utilizable por `cert()`. */
export function cuentaDesde(crudo: string): ServiceAccount {
  const cuenta = JSON.parse(crudo) as Cuenta;
  return { ...cuenta, private_key: normalizarPem(cuenta.private_key) } as ServiceAccount;
}
