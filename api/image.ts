import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";

interface SolicitudAPI {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface RespuestaAPI {
  status(code: number): RespuestaAPI;
  setHeader?(nombre: string, valor: string): void;
  send(body: unknown): void;
  json(body: unknown): void;
  end?(): void;
}

const TIPOS: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  const valor = req.query?.key;
  const key = Array.isArray(valor) ? valor[0] : valor;
  if (!key || !key.startsWith("catalogo/") || key.includes("..")) {
    res.status(400).json({ error: "Imagen no válida" });
    return;
  }

  try {
    const client = new S3Client({
      endpoint: process.env.TIGRIS_ENDPOINT,
      region: "auto",
      credentials: {
        accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.TIGRIS_SECRET_ACCESS_KEY ?? "",
      },
    });

    const objeto = await client.send(
      new GetObjectCommand({ Bucket: process.env.TIGRIS_BUCKET, Key: key }),
    );
    const extension = key.split(".").pop()?.toLowerCase() ?? "";
    const tipo = objeto.ContentType ?? TIPOS[extension] ?? "application/octet-stream";

    res.setHeader?.("Content-Type", tipo);
    res.setHeader?.("Cache-Control", "public, max-age=31536000, immutable");
    const bytes = await objeto.Body?.transformToByteArray();
    if (!bytes) {
      res.status(404).json({ error: "Sin contenido" });
      return;
    }
    res.status(200).send(Buffer.from(bytes));
  } catch {
    res.status(404).json({ error: "Imagen no encontrada" });
  }
}
