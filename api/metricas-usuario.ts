import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "./_credenciales";

interface SolicitudAPI {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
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

function obtenerFirestore() {
  const serviceAccount = credencialesCrudas() as string;
  const app = getApps()[0] ?? initializeApp({ credential: cert(cuentaDesde(serviceAccount)) });
  return getFirestore(app);
}

/**
 * Verifica el token de Firebase y devuelve el uid real.
 * El uid nunca se toma del cuerpo: el cliente podría falsearlo.
 */
async function verificarUsuario(req: SolicitudAPI, res: RespuestaAPI): Promise<string | null> {
  const authorization = req.headers?.authorization;
  if (typeof authorization !== "string" || !authorization.startsWith("Bearer ")) {
    res.status(401).json({ error: "Inicia sesión para registrar métricas" });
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

  try {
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
    if (!payload.sub) {
      res.status(401).json({ error: "Token inválido" });
      return null;
    }
    return payload.sub;
  } catch {
    res.status(401).json({ error: "Token inválido" });
    return null;
  }
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  const uid = await verificarUsuario(req, res);
  if (!uid) return;

  try {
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

    const ref = obtenerFirestore()
      .collection("usuarios")
      .doc(uid)
      .collection("metricas")
      .doc(productoId);

    await ref.set(
      {
        productoId,
        [tipo]: FieldValue.increment(normalizarCantidad(cantidad, tipo)),
        actualizadoEn: new Date().toISOString(),
      },
      { merge: true },
    );

    res.status(200).json({ ok: true });
  } catch (error) {
    console.error("No se pudo registrar la métrica de usuario:", error);
    res
      .status(500)
      .json({
        error: "No se pudo registrar la métrica de usuario",
        detalle: error instanceof Error ? error.message : String(error),
      });
  }
}
