import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "../src/lib/_firebaseAdmin";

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
const ID_PRODUCTO = /^[A-Za-z0-9_-]{1,64}$/;
function tieneControl(valor: string): boolean {
  for (const caracter of valor) {
    const codigo = caracter.charCodeAt(0);
    if (codigo <= 0x1f || codigo === 0x7f) return true;
  }
  return false;
}
/** La extensión depende del tipo MIME verificado, nunca del nombre enviado por el cliente. */
const EXTENSIONES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function nombreValido(nombre: string): boolean {
  return (
    nombre.length > 0 &&
    nombre.length <= 200 &&
    !nombre.includes("/") &&
    !nombre.includes("\\") &&
    !tieneControl(nombre)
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

  let uid: string | undefined;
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
    uid = payload.sub;
  } catch (error) {
    console.error("[sign-upload] token inválido:", error);
    res.status(401).json({ error: "Token inválido o expirado" });
    return null;
  }
  if (!uid) {
    res.status(401).json({ error: "Token inválido" });
    return null;
  }

  // Fallo de credenciales del servidor: es un 500, no un 401 (antes se confundían).
  try {
    const app = getApps()[0] ?? initializeApp({ credential: cert(cuentaDesde(serviceAccount)) });
    const perfil = await getFirestore(app).collection("perfiles").doc(uid).get();
    if (perfil.data()?.role !== "admin") {
      res.status(403).json({ error: "Solo administradores" });
      return null;
    }
  } catch (error) {
    console.error("[sign-upload] credenciales del servidor:", error);
    res.status(500).json({
      error: "Credenciales del servidor no válidas (revisa FIREBASE_SERVICE_ACCOUNT_JSON)",
    });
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
      typeof productoId !== "string" ||
      !ID_PRODUCTO.test(productoId) ||
      typeof fileName !== "string" ||
      !nombreValido(fileName) ||
      typeof contentType !== "string" ||
      !TIPOS_PERMITIDOS.has(contentType) ||
      typeof size !== "number" ||
      !Number.isInteger(size) ||
      size <= 0 ||
      size > MAXIMO
    ) {
      res.status(400).json({ error: "Archivo inválido" });
      return;
    }

    const key = `catalogo/${productoId}/${Date.now()}.${EXTENSIONES[contentType] ?? "webp"}`;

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
      publicUrl: `/api/image?key=${encodeURIComponent(key)}`,
    });
  } catch (error) {
    // Antes cualquier fallo (incluidas credenciales rotas) se reportaba como 401.
    console.error("[sign-upload] error firmando la subida:", error);
    res.status(500).json({ error: "No se pudo firmar la subida" });
  }
}
