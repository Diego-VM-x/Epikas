import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "./_credenciales";

interface SolicitudAPI {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

interface RespuestaAPI {
  status(code: number): RespuestaAPI;
  json(body: unknown): void;
}

const TIPOS = ["vistas", "clicks", "favoritos", "enCarrito", "ventas"] as const;
type TipoMetrica = (typeof TIPOS)[number];

const ID_PRODUCTO = /^[A-Za-z0-9_-]{1,128}$/;
const CANTIDAD_MAXIMA = 50;

function esTipo(valor: unknown): valor is TipoMetrica {
  return typeof valor === "string" && (TIPOS as readonly string[]).includes(valor);
}

/**
 * Normaliza la cantidad a un entero dentro de un rango seguro.
 * Solo "favoritos" admite -1 (quitar un favorito); el resto suma.
 */
function normalizarCantidad(valor: unknown, tipo: TipoMetrica): number {
  const numero = Number(valor ?? 1);
  if (!Number.isFinite(numero)) return 1;
  const minimo = tipo === "favoritos" ? -1 : 1;
  return Math.min(CANTIDAD_MAXIMA, Math.max(minimo, Math.trunc(numero)));
}

/** Lee un parámetro tanto de `req.query` (Vercel) como de la URL. */
function parametro(req: SolicitudAPI, nombre: string): string {
  const desdeQuery = req.query?.[nombre];
  let valor = Array.isArray(desdeQuery) ? desdeQuery[0] : desdeQuery;
  if (!valor && req.url) {
    try {
      valor = new URL(req.url, "http://localhost").searchParams.get(nombre) ?? undefined;
    } catch {
      // URL relativa sin base: se ignora.
    }
  }
  return typeof valor === "string" ? valor.trim() : "";
}

function metricaVacia(productoId: string): Record<string, unknown> {
  return {
    productoId,
    vistas: 0,
    clicks: 0,
    favoritos: 0,
    enCarrito: 0,
    ventas: 0,
    ingresosTotales: 0,
    stock: 0,
    actualizadoEn: null,
  };
}

function obtenerFirestore() {
  const serviceAccount = credencialesCrudas() as string;
  const app = getApps()[0] ?? initializeApp({ credential: cert(cuentaDesde(serviceAccount)) });
  return getFirestore(app);
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method === "GET") {
    try {
      const serviceAccount = credencialesCrudas();
      if (!serviceAccount) {
        res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
        return;
      }

      const productoId = parametro(req, "productoId") || parametro(req, "producto");
      if (productoId && !ID_PRODUCTO.test(productoId)) {
        res.status(400).json({ error: "Producto inválido" });
        return;
      }

      const db = obtenerFirestore();
      if (productoId) {
        const snap = await db.collection("metricas").doc(productoId).get();
        const datos = snap.exists ? { productoId, ...snap.data() } : metricaVacia(productoId);
        res.status(200).json({ ok: true, ...datos });
        return;
      }

      const snap = await db.collection("metricas").get();
      const metricas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      res.status(200).json({ ok: true, metricas, total: metricas.length });
      return;
    } catch (error) {
      console.error("No se pudieron leer las métricas:", error);
      res
        .status(500)
        .json({
          error: "No se pudieron leer las métricas",
          detalle: error instanceof Error ? error.message : String(error),
        });
      return;
    }
  }

  if (req.method === "POST") {
    try {
      const serviceAccount = credencialesCrudas();
      if (!serviceAccount) {
        res.status(500).json({ error: "Falta FIREBASE_SERVICE_ACCOUNT_JSON" });
        return;
      }

      const { productoId, tipo, cantidad } = (req.body ?? {}) as {
        productoId?: unknown;
        tipo?: unknown;
        cantidad?: unknown;
      };

      if (typeof productoId !== "string" || !ID_PRODUCTO.test(productoId)) {
        res.status(400).json({ error: "productoId es obligatorio" });
        return;
      }
      if (!esTipo(tipo)) {
        res
          .status(400)
          .json({ error: "tipo debe ser vistas, clicks, favoritos, enCarrito o ventas" });
        return;
      }

      const db = obtenerFirestore();
      const incremento = normalizarCantidad(cantidad, tipo);

      // Una sola escritura atómica: `increment` crea el campo si aún no existe.
      await db
        .collection("metricas")
        .doc(productoId)
        .set(
          {
            productoId,
            [tipo]: FieldValue.increment(incremento),
            actualizadoEn: new Date().toISOString(),
          },
          { merge: true },
        );

      res.status(200).json({ ok: true });
      return;
    } catch (error) {
      console.error("No se pudo registrar la métrica:", error);
      res
        .status(500)
        .json({
          error: "No se pudo registrar la métrica",
          detalle: error instanceof Error ? error.message : String(error),
        });
      return;
    }
  }

  res.status(405).json({ error: "Método no permitido" });
}
