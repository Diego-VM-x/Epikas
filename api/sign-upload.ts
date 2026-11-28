import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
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

interface Cuerpo {
  productoId?: string;
  fileName?: string;
  contentType?: string;
  size?: number;
}

const MAXIMO = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = new Set(["image/jpeg", "image/png", "image/webp"]);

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

    const { productoId, fileName, contentType, size } = (req.body ?? {}) as Cuerpo;
    if (
      !productoId ||
      !fileName ||
      !contentType ||
      !size ||
      size > MAXIMO ||
      !TIPOS_PERMITIDOS.has(contentType)
    ) {
      res.status(400).json({ error: "Archivo inválido" });
      return;
    }

    const extension = (fileName.split(".").pop() ?? "webp")
      .replace(/[^a-z0-9]/gi, "")
      .toLowerCase();
    const key = `catalogo/${productoId}/${Date.now()}.${extension || "webp"}`;

    const client = new S3Client({
      endpoint: process.env.TIGRIS_ENDPOINT,
      region: "auto",
      credentials: {
        accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.TIGRIS_SECRET_ACCESS_KEY ?? "",
      },
    });

    const url = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: process.env.TIGRIS_BUCKET,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 300 },
    );

    res.status(200).json({
      url,
      key,
      publicUrl: `${process.env.TIGRIS_PUBLIC_BASE_URL}/${key}`,
    });
  } catch {
    res.status(401).json({ error: "No autorizado" });
  }
}
