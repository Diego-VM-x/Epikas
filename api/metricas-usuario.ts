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

interface CuerpoMetrica {
  uid?: string;
  productoId?: string;
  tipo?: string;
  cantidad?: number;
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "POST") {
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

    const { uid, productoId, tipo, cantidad = 1 } = (req.body ?? {}) as CuerpoMetrica;

    if (!uid || typeof uid !== "string") {
      res.status(400).json({ error: "uid es obligatorio" });
      return;
    }

    if (!productoId || typeof productoId !== "string") {
      res.status(400).json({ error: "productoId es obligatorio" });
      return;
    }

    const ref = db.collection("usuarios").doc(uid).collection("metricas").doc(productoId);
    const snap = await ref.get();

    if (!snap.exists()) {
      await ref.set({
        productoId,
        vistas: tipo === "vistas" ? cantidad : 0,
        clicks: tipo === "clicks" ? cantidad : 0,
        favoritos: tipo === "favoritos" ? cantidad : 0,
        enCarrito: tipo === "enCarrito" ? cantidad : 0,
        ventas: tipo === "ventas" ? cantidad : 0,
        ingresosTotales: 0,
        stock: 0,
        actualizadoEn: new Date().toISOString(),
      });
    } else {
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
    }

    res.status(200).json({ ok: true });
    return;
  } catch {
    res.status(500).json({ error: "No se pudo registrar la métrica de usuario" });
    return;
  }

  res.status(405).json({ error: "Método no permitido" });
}
