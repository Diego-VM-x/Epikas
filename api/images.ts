import { DeleteObjectCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { verificarAdmin, type RespuestaAPI, type SolicitudAPI } from "../lib/api/adminAuth";

interface CuerpoEliminar {
  key?: string;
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
          url: `${base}/${o.Key}`,
          size: o.Size ?? 0,
          actualizado: o.LastModified?.toISOString() ?? null,
        }))
        .sort((a, b) => (b.actualizado ?? "").localeCompare(a.actualizado ?? ""));

      res.status(200).json({ imagenes });
      return;
    }

    if (req.method === "DELETE") {
      const { key } = (req.body ?? {}) as CuerpoEliminar;
      if (!key || !key.startsWith("catalogo/") || key.includes("..")) {
        res.status(400).json({ error: "Clave inválida" });
        return;
      }
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ error: "Método no permitido" });
  } catch {
    res.status(500).json({ error: "No se pudo gestionar las imágenes" });
  }
}
