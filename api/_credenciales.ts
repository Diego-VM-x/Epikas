/**
 * Credenciales de Firebase para las funciones serverless.
 * Vive dentro de api/ para que las funciones serverless de Vercel puedan
 * importarlo sin salir del directorio de funciones.
 *
 * No exporta `default`, así que Vercel no lo trata como función serverless.
 *
 * Se aceptan dos formas de configurar el service account en Vercel:
 * 1. FIREBASE_SERVICE_ACCOUNT_B64  → el JSON completo en base64 (recomendado).
 * 2. FIREBASE_SERVICE_ACCOUNT_JSON → el JSON en una línea (formato clásico).
 *
 * Además se repara la private_key si los \n llegaron escapados o con CRLF.
 */
import type { ServiceAccount } from "firebase-admin/app";
import { createPrivateKey } from "node:crypto";

type Cuenta = ServiceAccount & { private_key?: string };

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

export function cuentaDesde(crudo: string): ServiceAccount {
  const cuenta = JSON.parse(crudo) as Cuenta;
  const clave = normalizarPem(cuenta.private_key);
  createPrivateKey({ key: clave, format: "pem" }); // lanza si el PEM es inválido
  return { ...cuenta, private_key: clave } as ServiceAccount;
}
