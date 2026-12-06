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

/** Almacenamiento en memoria para métricas (útil en desarrollo y cuando Firebase no está disponible).
 * En producción serverless no persiste entre reinicios, pero permite que el MCP lea métricas
 * que el cliente envía durante la sesión actual. */
const METRICAS_EN_MEMORIA: Map<string, MetricaProducto> = new Map();

interface MetricaProducto {
  productoId: string;
  productoNombre?: string;
  productoCategoria?: string;
  vistas?: number;
  clicks?: number;
  favoritos?: number;
  enCarrito?: number;
  ventas?: number;
  ingresosTotales?: number;
  stock?: number;
  actualizadoEn?: string;
}

interface CuerpoMetrica {
  productoId?: string;
  productoNombre?: string;
  productoCategoria?: string;
  vistas?: number;
  clicks?: number;
  favoritos?: number;
  enCarrito?: number;
  ventas?: number;
  ingresosTotales?: number;
  stock?: number;
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method === "GET") {
    // Devolver todas las métricas almacenadas en memoria
    const metricas = Array.from(METRICAS_EN_MEMORIA.entries()).map(([id, m]) => ({
      id,
      ...m,
    }));
    res.status(200).json({ ok: true, metricas, total: metricas.length });
    return;
  }

  if (req.method === "POST") {
    try {
      const {
        productoId,
        productoNombre,
        productoCategoria,
        vistas,
        clicks,
        favoritos,
        enCarrito,
        ventas,
        ingresosTotales,
        stock,
      } = (req.body ?? {}) as CuerpoMetrica;

      if (!productoId || typeof productoId !== "string") {
        res.status(400).json({ error: "productoId es obligatorio" });
        return;
      }

      const ahora = new Date().toISOString();
      const existente: MetricaProducto = METRICAS_EN_MEMORIA.get(productoId) ?? {
        productoId,
        productoNombre: "",
        productoCategoria: "",
        vistas: 0,
        clicks: 0,
        favoritos: 0,
        enCarrito: 0,
        ventas: 0,
        ingresosTotales: 0,
        stock: 0,
        actualizadoEn: "",
      };

      const metrica: MetricaProducto = {
        productoId,
        productoNombre: productoNombre ?? existente.productoNombre ?? "",
        productoCategoria: productoCategoria ?? existente.productoCategoria ?? "",
        vistas: (existente.vistas ?? 0) + (vistas ?? 0),
        clicks: (existente.clicks ?? 0) + (clicks ?? 0),
        favoritos: (existente.favoritos ?? 0) + (favoritos ?? 0),
        enCarrito: (existente.enCarrito ?? 0) + (enCarrito ?? 0),
        ventas: (existente.ventas ?? 0) + (ventas ?? 0),
        ingresosTotales: (existente.ingresosTotales ?? 0) + (ingresosTotales ?? 0),
        stock: stock ?? existente.stock ?? 0,
        actualizadoEn: ahora,
      };

      METRICAS_EN_MEMORIA.set(productoId, metrica);

      // También intentar guardar en Firestore si está disponible
      try {
        const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
        if (serviceAccount) {
          const app =
            getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
          const db = getFirestore(app);
          const ref = db.collection("metricas").doc(productoId);
          const snap = await ref.get();
          if (!snap.exists) {
            await ref.set(metrica);
          } else {
            await ref.update(metrica);
          }
        }
      } catch {
        // Firestore no disponible, seguimos con memoria
      }

      res.status(200).json({ ok: true, metrica });
      return;
    } catch {
      res.status(500).json({ error: "No se pudo procesar la métrica" });
      return;
    }
  }

  res.status(405).json({ error: "Método no permitido" });
}
