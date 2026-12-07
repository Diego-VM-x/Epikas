import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "./_credenciales.js";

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

  const serviceAccount = credencialesCrudas();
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

  const app = getApps()[0] ?? initializeApp({ credential: cert(cuentaDesde(serviceAccount)) });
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

    const serviceAccount = credencialesCrudas();
    if (!serviceAccount) {
      res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
      return;
    }

    const app = getApps()[0] ?? initializeApp({ credential: cert(cuentaDesde(serviceAccount)) });
    const db = getFirestore(app);

    // Leer el precio del producto desde la base de datos (USD fijo).
    const productoRef = db.collection("productos").doc(productoId);
    const productoSnap = await productoRef.get();
    if (!productoSnap.exists) {
      res.status(404).json({ error: "Producto no encontrado" });
      return;
    }
    const precioUnitario = Number((productoSnap.data() as Record<string, unknown>).precio ?? 0);
    const precioTotal = precioUnitario * cantidad;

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

    // Reducir stock del producto (reusamos productoRef y productoSnap ya leídos arriba)
    if (productoSnap.exists) {
      const stockActual = Number((productoSnap.data() as Record<string, unknown>).stock ?? 0);
      await productoRef.update({
        stock: Math.max(0, stockActual - cantidad),
        actualizadoEn: new Date().toISOString(),
      });
    }

    // Actualizar métricas. `increment` acumula: antes se sobrescribían y las
    // ventas anteriores desaparecían del panel.
    const stockAnterior = productoSnap.exists
      ? Number((productoSnap.data() as Record<string, unknown>).stock ?? 0)
      : 0;
    await db
      .collection("metricas")
      .doc(productoId)
      .set(
        {
          productoId,
          ventas: FieldValue.increment(cantidad),
          ingresosTotales: FieldValue.increment(precioTotal),
          stock: Math.max(0, stockAnterior - cantidad),
          actualizadoEn: new Date().toISOString(),
        },
        { merge: true },
      );

    res.status(200).json({ ok: true, id: ventaId });
  } catch (error) {
    res.status(500).json({
      error: "No se pudo registrar la venta",
      detalle: error instanceof Error ? error.message : String(error),
    });
  }
}
