import { DeleteObjectCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "./_credenciales";

interface SolicitudAPI {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface RespuestaAPI {
  status(code: number): RespuestaAPI;
  json(body: unknown): void;
}

interface CuerpoEliminar {
  key?: string;
}

const CLAVE_CATALOGO = /^catalogo\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_.-]+)+$/;
function tieneControl(valor: string): boolean {
  for (const caracter of valor) {
    const codigo = caracter.charCodeAt(0);
    if (codigo <= 0x1f || codigo === 0x7f) return true;
  }
  return false;
}

function claveValida(key: unknown): key is string {
  return (
    typeof key === "string" &&
    key.length <= 200 &&
    CLAVE_CATALOGO.test(key) &&
    !key.includes("..") &&
    !key.includes("\\") &&
    !tieneControl(key)
  );
}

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

function crearCliente(): S3Client {
  return new S3Client({
    endpoint: process.env.TIGRIS_ENDPOINT,
    region: "auto",
    credentials: {
      accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.TIGRIS_SECRET_ACCESS_KEY ?? "",
    },
  });
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  const uid = await verificarAdmin(req, res);
  if (!uid) return;

  const bucket = process.env.TIGRIS_BUCKET;
  const base = process.env.TIGRIS_PUBLIC_BASE_URL;
  if (!bucket || !base) {
    res.status(500).json({ error: "Falta configuración de Tigris" });
    return;
  }

  const client = crearCliente();

  try {
    if (req.method === "GET") {
      const respuesta = await client.send(
        new ListObjectsV2Command({ Bucket: bucket, Prefix: "catalogo/", MaxKeys: 200 }),
      );
      const imagenes = (respuesta.Contents ?? [])
        .filter((o) => o.Key && (o.Size ?? 0) > 0)
        .map((o) => ({
          key: o.Key as string,
          url: `/api/image?key=${encodeURIComponent(o.Key as string)}`,
          size: o.Size ?? 0,
          actualizado: o.LastModified?.toISOString() ?? null,
        }))
        .sort((a, b) => (b.actualizado ?? "").localeCompare(a.actualizado ?? ""));

      res.status(200).json({ imagenes });
      return;
    }

    if (req.method === "DELETE") {
      const { key } = (req.body ?? {}) as CuerpoEliminar;
      if (!claveValida(key)) {
        res.status(400).json({ error: "Clave inválida" });
        return;
      }
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ error: "Método no permitido" });
  } catch (error) {
    res
      .status(500)
      .json({
        error: "No se pudo gestionar las imágenes",
        detalle: error instanceof Error ? error.message : String(error),
      });
  }
}
