import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";

/** Proxy público de imágenes: el bucket de Tigris es privado, se firma con AWS SigV4. */

const CLAVE_CATALOGO = /^catalogo\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_.-]+)+$/;

const TIPOS: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

const MARCADOR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#1F1018"/><path d="M200 195v70M165 230h70" stroke="#8a6d1f" stroke-width="2"/><text x="200" y="340" fill="#FDFBF7" fill-opacity="0.7" font-family="Georgia,serif" font-size="18" text-anchor="middle">Imagen no disponible</text></svg>`;

function claveValida(key: unknown): key is string {
  if (typeof key !== "string" || key.length === 0 || key.length > 200) return false;
  if (key.includes("..") || key.includes("\\")) return false;
  for (const caracter of key) {
    const codigo = caracter.charCodeAt(0);
    if (codigo <= 0x1f || codigo === 0x7f) return false;
  }
  return CLAVE_CATALOGO.test(key);
}

function cliente(): S3Client {
  return new S3Client({
    endpoint: process.env.TIGRIS_ENDPOINT,
    region: "auto",
    credentials: {
      accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.TIGRIS_SECRET_ACCESS_KEY ?? "",
    },
  });
}

function respuestaImagen(bytes: Uint8Array, contentType: string): Response {
  return new Response(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  const key = new URL(request.url).searchParams.get("key");
  if (!claveValida(key)) {
    return Response.json({ error: "Imagen no válida" }, { status: 400 });
  }

  try {
    const objeto = await cliente().send(
      new GetObjectCommand({ Bucket: process.env.TIGRIS_BUCKET, Key: key }),
    );
    const bytes = await objeto.Body?.transformToByteArray();
    if (!bytes) throw new Error("Sin contenido");
    const extension = key.split(".").pop()?.toLowerCase() ?? "";
    return respuestaImagen(
      bytes,
      objeto.ContentType ?? TIPOS[extension] ?? "application/octet-stream",
    );
  } catch {
    // Nunca mostramos el icono roto del navegador.
    return respuestaImagen(new TextEncoder().encode(MARCADOR), "image/svg+xml");
  }
}
