import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { createPrivateKey } from "node:crypto";
import { cert, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "../src/lib/_firebaseAdmin";

interface SolicitudAPI {
  method?: string;
}

interface RespuestaAPI {
  status(code: number): RespuestaAPI;
  json(body: unknown): void;
}

/**
 * Diagnóstico de las credenciales del servidor.
 * Detecta en segundos un FIREBASE_SERVICE_ACCOUNT_JSON ausente, mal formado
 * o con la private_key truncada (el fallo más común al pegarlo en Vercel).
 * Solo devuelve longitudes y banderas: nunca el contenido de la clave.
 */
export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  const fuente = process.env.FIREBASE_SERVICE_ACCOUNT_B64
    ? "FIREBASE_SERVICE_ACCOUNT_B64"
    : "FIREBASE_SERVICE_ACCOUNT_JSON";
  const crudo = credencialesCrudas();
  if (!crudo) {
    res.status(503).json({
      ok: false,
      paso: "env",
      error: "Falta FIREBASE_SERVICE_ACCOUNT_B64 o FIREBASE_SERVICE_ACCOUNT_JSON",
    });
    return;
  }

  let cuenta: ServiceAccount;
  try {
    cuenta = cuentaDesde(crudo);
  } catch {
    res.status(503).json({
      ok: false,
      paso: "json",
      error: "La credencial de Firebase no es un JSON válido",
      fuente,
      longitudValor: crudo.length,
      empiezaConLlave: crudo.trimStart().startsWith("{"),
    });
    return;
  }

  // Validar la clave antes de pedirle nada a Firebase, para poder dar longitudes.
  const clave = (cuenta as { private_key?: string }).private_key ?? "";
  const forma = {
    fuente,
    longitudValor: crudo.length,
    longitudPrivateKey: clave.length,
    puedeSerBase64: /^[A-Za-z0-9+/=\s]+$/.test(clave),
    empiezaBien: clave.startsWith("-----BEGIN PRIVATE KEY-----"),
    terminaBien: clave.trimEnd().endsWith("-----END PRIVATE KEY-----"),
  };

  try {
    createPrivateKey({ key: clave, format: "pem" });
  } catch (error) {
    res.status(503).json({
      ok: false,
      paso: "private_key",
      error:
        "La private_key del service account no se puede leer: el valor de Vercel está incompleto o alterado. Vuelve a pegar el JSON completo.",
      detalle: error instanceof Error ? error.message : "Error desconocido",
      ...forma,
      esperado: "longitudValor = 2349 y empiezaBien/terminaBien en true",
    });
    return;
  }

  /** Comprueba que las credenciales de Tigris pueden leer el bucket. */
  const tigris = async () => {
    const bucket = process.env.TIGRIS_BUCKET;
    if (!bucket) return { ok: false, error: "Falta TIGRIS_BUCKET" };
    if (!process.env.TIGRIS_ACCESS_KEY_ID || !process.env.TIGRIS_SECRET_ACCESS_KEY) {
      return { ok: false, error: "Faltan TIGRIS_ACCESS_KEY_ID / TIGRIS_SECRET_ACCESS_KEY" };
    }
    const cliente = new S3Client({
      endpoint: process.env.TIGRIS_ENDPOINT,
      region: "auto",
      credentials: {
        accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID,
        secretAccessKey: process.env.TIGRIS_SECRET_ACCESS_KEY,
      },
    });
    try {
      await cliente.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 }));
      return { ok: true, bucket };
    } catch (error) {
      return {
        ok: false,
        bucket,
        error: error instanceof Error ? error.message : "Error desconocido",
      };
    }
  };

  const estadoTigris = await tigris();

  try {
    const app = getApps()[0] ?? initializeApp({ credential: cert(cuenta) });
    const snap = await getFirestore(app).collection("productos").limit(1).get();
    res.status(200).json({
      ok: estadoTigris.ok,
      proyecto: (cuenta as { project_id?: string }).project_id ?? null,
      productosVisibles: snap.size,
      tigris: estadoTigris,
    });
  } catch (error) {
    res.status(503).json({
      ok: false,
      paso: "firestore",
      error: "Firestore no respondió con esas credenciales",
      detalle: error instanceof Error ? error.message : "Error desconocido",
      ...forma,
      tigris: estadoTigris,
    });
  }
}
