import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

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
  if (req.method === "GET") {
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
    return;
  }

  if (req.method === "POST") {
    try {
      const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
      if (!serviceAccount) {
        res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
        return;
      }

      const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
      const db = getFirestore(app);

      const {
        productoId,
        tipo,
        cantidad = 1,
      } = (req.body ?? {}) as {
        productoId?: string;
        tipo?: string;
        cantidad?: number;
      };

      if (!productoId || typeof productoId !== "string") {
        res.status(400).json({ error: "productoId es obligatorio" });
        return;
      }

      const ref = db.collection("metricas").doc(productoId);
      const snap = await ref.get();

      if (!snap.exists()) {
        await ref.set({
          productoId,
          vistas: 0,
          clicks: 0,
          favoritos: 0,
          enCarrito: 0,
          ventas: 0,
          ingresosTotales: 0,
          stock: 0,
          actualizadoEn: new Date().toISOString(),
        });
      }

      const updateData: Record<string, unknown> = {
        actualizadoEn: new Date().toISOString(),
      };

      if (tipo === "vistas") {
        updateData.vistas = FieldValue.increment(cantidad);
      } else if (tipo === "clicks") {
        updateData.clicks = FieldValue.increment(cantidad);
      } else if (tipo === "favoritos") {
        updateData.favoritos = FieldValue.increment(cantidad);
      } else if (tipo === "enCarrito") {
        updateData.enCarrito = FieldValue.increment(cantidad);
      } else if (tipo === "ventas") {
        updateData.ventas = FieldValue.increment(cantidad);
      }

      await ref.update(updateData);

      res.status(200).json({ ok: true });
      return;
    } catch {
      res.status(500).json({ error: "No se pudo registrar la métrica" });
      return;
    }
  }

  res.status(405).json({ error: "Método no permitido" });
}
