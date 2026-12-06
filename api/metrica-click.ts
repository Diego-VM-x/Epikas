import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

interface SolicitudAPI {
  method?: string;
  body?: unknown;
}

interface RespuestaAPI {
  status(code: number): RespuestaAPI;
  json(body: unknown): void;
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  try {
    const { productoId } = (req.body ?? {}) as { productoId?: string };
    if (typeof productoId !== "string" || productoId.length === 0) {
      res.status(400).json({ error: "productoId es obligatorio" });
      return;
    }

    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!serviceAccount) {
      res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
      return;
    }

    const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
    const db = getFirestore(app);

    const ref = db.collection("metricas").doc(productoId);
    const snap = await ref.get();
    if (!snap.exists) {
      await ref.set({
        vistas: 0,
        clicks: 1,
        favoritos: 0,
        enCarrito: 0,
        ventas: 0,
        ingresosTotales: 0,
        stock: 0,
        actualizadoEn: new Date().toISOString(),
      });
    } else {
      await ref.update({
        clicks: snap.data()?.clicks ? snap.data()!.clicks + 1 : 1,
        actualizadoEn: new Date().toISOString(),
      });
    }

    res.status(200).json({ ok: true });
  } catch {
    res.status(200).json({ ok: true });
  }
}
