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
 * Sirve para detectar en segundos un FIREBASE_SERVICE_ACCOUNT_JSON ausente,
 * mal formado o con la private_key truncada (el fallo más común al pegarlo).
 */
export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccount) {
    res.status(503).json({ ok: false, paso: "env", error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
    return;
  }

  let cuenta: ServiceAccount;
  try {
    cuenta = JSON.parse(serviceAccount) as ServiceAccount;
  } catch {
    res.status(503).json({
      ok: false,
      paso: "json",
      error: "FIREBASE_SERVICE_ACCOUNT_JSON no es un JSON válido",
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
    const mensaje = error instanceof Error ? error.message : "Error desconocido";
    const paso = /private key|PEM|credential/i.test(mensaje) ? "private_key" : "firestore";
    res.status(503).json({
      ok: false,
      paso,
      error:
        paso === "private_key"
          ? "La private_key del service account no se puede leer (¿se pegó incompleta?)"
          : "Firestore no respondió",
      detalle: mensaje,
    });
  }
}
