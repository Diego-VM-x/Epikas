import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { verificarAdmin, type RespuestaAPI, type SolicitudAPI } from "../lib/api/adminAuth";

interface Cuerpo {
  productoId?: string;
  fileName?: string;
  contentType?: string;
  size?: number;
}

const MAXIMO = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = new Set(["image/jpeg", "image/png", "image/webp"]);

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
