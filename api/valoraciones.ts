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

interface CuerpoValoracion {
  productoId?: string;
  autor?: string;
  estrellas?: number;
  comentario?: string;
}

/** Forma mínima de un documento de Firestore; evita depender de la versión de typings. */
interface DocumentoValoracion {
  id: string;
  data(): Record<string, unknown>;
}

const ID_PRODUCTO = /^[A-Za-z0-9_-]{1,128}$/;
function tieneControl(valor: string): boolean {
  for (const caracter of valor) {
    const codigo = caracter.charCodeAt(0);
    if (codigo <= 0x1f || codigo === 0x7f) return true;
  }
  return false;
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

/** Convierte el valor de fecha de Firestore a ISO string para el cliente. */
function aISO(fecha: unknown): string {
  if (typeof fecha === "string") return fecha;
  if (fecha && typeof (fecha as { toDate?: () => Date }).toDate === "function") {
    try {
      return (fecha as { toDate: () => Date }).toDate().toISOString();
    } catch {
      // falls through
    }
  }
  return new Date().toISOString();
}

/**
 * Verifica el token de Firebase (cualquier usuario autenticado, sin rol de admin).
 * Devuelve el uid verificado; nunca se confía en un uid enviado por el cliente.
 */
async function verificarUsuario(req: SolicitudAPI, res: RespuestaAPI): Promise<string | null> {
  const authorization = req.headers?.authorization;
  if (typeof authorization !== "string" || !authorization.startsWith("Bearer ")) {
    res.status(401).json({ error: "Inicia sesión para valorar" });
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

function obtenerFirestore() {
  const serviceAccount = credencialesCrudas() as string;
  const app = getApps()[0] ?? initializeApp({ credential: cert(cuentaDesde(serviceAccount)) });
  return getFirestore(app);
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  try {
    if (req.method === "GET") {
      const productoId = parametro(req, "producto");
      // Sin parámetro se listan todas las valoraciones para el catálogo.
      if (productoId && !ID_PRODUCTO.test(productoId)) {
        res.status(400).json({ error: "Producto inválido" });
        return;
      }

      const coleccion = obtenerFirestore().collection("valoraciones");
      const consulta = productoId
        ? coleccion.where("productoId", "==", productoId).limit(200)
        : coleccion.limit(500);
      const snap = await consulta.get();
      const valoraciones = snap.docs.map((doc: DocumentoValoracion) => {
        const data = doc.data();
        return {
          id: doc.id,
          autor: typeof data.autor === "string" ? data.autor : "",
          estrellas: Number(data.estrellas) || 0,
          comentario: typeof data.comentario === "string" ? data.comentario : "",
          fecha: aISO(data.fecha),
          uid: typeof data.uid === "string" ? data.uid : "",
        };
      });

      res.status(200).json({ valoraciones });
      return;
    }

    if (req.method === "POST") {
      const uid = await verificarUsuario(req, res);
      if (!uid) return;

      const { productoId, autor, estrellas, comentario } = (req.body ?? {}) as CuerpoValoracion;
      const id = typeof productoId === "string" ? productoId.trim() : "";
      const nombre = typeof autor === "string" ? autor.trim() : "";
      const texto = typeof comentario === "string" ? comentario.trim() : "";

      if (!id || !ID_PRODUCTO.test(id)) {
        res.status(400).json({ error: "Producto inválido" });
        return;
      }
      if (!nombre || nombre.length > 60 || tieneControl(nombre)) {
        res.status(400).json({ error: "Nombre inválido" });
        return;
      }
      if (
        typeof estrellas !== "number" ||
        !Number.isInteger(estrellas) ||
        estrellas < 1 ||
        estrellas > 5
      ) {
        res.status(400).json({ error: "Las estrellas deben estar entre 1 y 5" });
        return;
      }
      if (texto.length > 500 || tieneControl(texto)) {
        res.status(400).json({ error: "El comentario es demasiado largo" });
        return;
      }

      const coleccion = obtenerFirestore().collection("valoraciones");
      const existentes = await coleccion.where("productoId", "==", id).limit(200).get();
      if (existentes.docs.some((doc: DocumentoValoracion) => doc.data().uid === uid)) {
        res.status(409).json({ error: "Ya valoraste esta pieza" });
        return;
      }

      const fecha = new Date().toISOString();
      const referencia = await coleccion.add({
        productoId: id,
        uid,
        autor: nombre,
        estrellas,
        comentario: texto,
        fecha: FieldValue.serverTimestamp(),
      });

      res.status(200).json({
        id: referencia.id,
        uid,
        autor: nombre,
        estrellas,
        comentario: texto,
        fecha,
      });
      return;
    }

    if (req.method === "DELETE") {
      const uid = await verificarUsuario(req, res);
      if (!uid) return;

      const desdeCuerpo = (req.body as CuerpoValoracion | undefined)?.productoId;
      const productoId =
        parametro(req, "producto") || (typeof desdeCuerpo === "string" ? desdeCuerpo.trim() : "");
      if (!ID_PRODUCTO.test(productoId)) {
        res.status(400).json({ error: "Producto inválido" });
        return;
      }

      const coleccion = obtenerFirestore().collection("valoraciones");
      const existentes = await coleccion.where("productoId", "==", productoId).limit(200).get();
      const propia = existentes.docs.find((doc: DocumentoValoracion) => doc.data().uid === uid);
      if (!propia) {
        res.status(404).json({ error: "No encontramos tu valoración" });
        return;
      }

      await coleccion.doc(propia.id).delete();
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ error: "Método no permitido" });
  } catch (error) {
    res
      .status(500)
      .json({
        error: "No se pudo gestionar la valoración",
        detalle: error instanceof Error ? error.message : String(error),
      });
  }
}
