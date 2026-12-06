import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

interface SolicitudAPI {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface RespuestaAPI {
  status(code: number): RespuestaAPI;
  json(body: unknown): void;
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  try {
    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!serviceAccount) {
      res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
      return;
    }

    const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
    const db = getFirestore(app);
    const snap = await db.collection("metricas").get();
    const metricas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.status(200).json({ ok: true, metricas, total: metricas.length });
  } catch {
    res.status(500).json({ error: "No se pudieron leer las métricas" });
  }
}
