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

interface CuerpoVenta {
  productoId?: string;
  productoNombre?: string;
  productoCategoria?: string;
  cantidad?: number;
  precioUnitario?: number;
  precioTotal?: number;
  medioPago?: string;
  fecha?: string;
  hora?: string;
}

const MEDIOS_PAGO = new Set(["efectivo", "transferencia", "pago_movil", "zelle", "otro"]);

async function verificarAdmin(req: SolicitudAPI, res: RespuestaAPI): Promise<string | null> {
  const authorization = req.headers.authorization;
  if (typeof authorization !== "string" || !authorization.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sin token" });
    return null;
  }

  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccount) {
    res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
    return null;
  }

  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  if (!projectId) {
    res.status(500).json({ error: "Falta VITE_FIREBASE_PROJECT_ID" });
    return null;
  }

  const { createRemoteJWKSet, jwtVerify } = await import("jose");
  const jwks = createRemoteJWKSet(
    new URL(
      "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
    ),
  );
  const { payload } = await jwtVerify(authorization.slice("Bearer ".length), jwks, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  const uid = payload.sub;
  if (!uid) {
    res.status(401).json({ error: "Token inválido" });
    return null;
  }

  const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
  const perfil = await getFirestore(app).collection("perfiles").doc(uid).get();
  if (perfil.data()?.role !== "admin") {
    res.status(403).json({ error: "Solo administradores" });
    return null;
  }
  return uid;
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  try {
    const uid = await verificarAdmin(req, res);
    if (!uid) return;

    const {
      productoId,
      productoNombre,
      productoCategoria,
      cantidad,
      precioUnitario,
      precioTotal,
      medioPago,
      fecha,
      hora,
    } = (req.body ?? {}) as CuerpoVenta;

    if (
      typeof productoId !== "string" ||
      productoId.length === 0 ||
      typeof productoNombre !== "string" ||
      productoNombre.length === 0 ||
      typeof productoCategoria !== "string" ||
      productoCategoria.length === 0 ||
      typeof cantidad !== "number" ||
      !Number.isInteger(cantidad) ||
      cantidad <= 0 ||
      typeof precioUnitario !== "number" ||
      precioUnitario < 0 ||
      typeof precioTotal !== "number" ||
      precioTotal < 0 ||
      typeof medioPago !== "string" ||
      !MEDIOS_PAGO.has(medioPago) ||
      typeof fecha !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
      typeof hora !== "string" ||
      !/^\d{2}:\d{2}$/.test(hora)
    ) {
      res.status(400).json({ error: "Datos de venta inválidos" });
      return;
    }

    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!serviceAccount) {
      res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
      return;
    }

    const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
    const db = getFirestore(app);

    const ventaId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

    await db.collection("ventas").doc(ventaId).set({
      productoId,
      productoNombre,
      productoCategoria,
      cantidad,
      precioUnitario,
      precioTotal,
      medioPago,
      fecha,
      hora,
      creadoEn: new Date().toISOString(),
    });

    // Reducir stock del producto
    const productoRef = db.collection("productos").doc(productoId);
    const productoSnap = await productoRef.get();
    if (productoSnap.exists) {
      const stockActual = Number((productoSnap.data() as Record<string, unknown>).stock ?? 0);
      await productoRef.update({
        stock: Math.max(0, stockActual - cantidad),
        actualizadoEn: new Date().toISOString(),
      });
    }

    // Actualizar métricas
    const metricaRef = db.collection("metricas").doc(productoId);
    const metricaSnap = await metricaRef.get();
    if (!metricaSnap.exists) {
      await metricaRef.set({
        vistas: 0,
        clicks: 0,
        favoritos: 0,
        enCarrito: 0,
        ventas: cantidad,
        ingresosTotales: precioTotal,
        stock: Math.max(
          0,
          Number((productoSnap.data() as Record<string, unknown>).stock ?? 0) - cantidad,
        ),
        actualizadoEn: new Date().toISOString(),
      });
    } else {
      await metricaRef.update({
        ventas: cantidad,
        ingresosTotales: precioTotal,
        stock: Math.max(
          0,
          Number((productoSnap.data() as Record<string, unknown>).stock ?? 0) - cantidad,
        ),
        actualizadoEn: new Date().toISOString(),
      });
    }

    res.status(200).json({ ok: true, id: ventaId });
  } catch {
    res.status(500).json({ error: "No se pudo registrar la venta" });
  }
}
