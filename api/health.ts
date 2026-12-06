import { createPrivateKey } from "node:crypto";
import { cert, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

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

  const crudo = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!crudo) {
    res.status(503).json({ ok: false, paso: "env", error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
    return;
  }

  let cuenta: ServiceAccount;
  try {
    cuenta = JSON.parse(crudo) as ServiceAccount;
  } catch {
    res.status(503).json({
      ok: false,
      paso: "json",
      error: "FIREBASE_SERVICE_ACCOUNT_JSON no es un JSON válido",
      longitudValor: crudo.length,
      empiezaConLlave: crudo.trimStart().startsWith("{"),
    });
    return;
  }

  // Validar la clave antes de pedirle nada a Firebase, para poder dar longitudes.
  const clave = (cuenta as { private_key?: string }).private_key ?? "";
  const forma = {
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

  try {
    const app = getApps()[0] ?? initializeApp({ credential: cert(cuenta) });
    const snap = await getFirestore(app).collection("productos").limit(1).get();
    res.status(200).json({
      ok: true,
      proyecto: (cuenta as { project_id?: string }).project_id ?? null,
      productosVisibles: snap.size,
    });
  } catch (error) {
    res.status(503).json({
      ok: false,
      paso: "firestore",
      error: "Firestore no respondió con esas credenciales",
      detalle: error instanceof Error ? error.message : "Error desconocido",
      ...forma,
    });
  }
}
