import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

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

const CLAVE_CATALOGO = /^catalogo\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_.-]+)+$/;
const CACHE_CADUCIDAD_MS = 5 * 60 * 1000;
const CACHE_MAXIMO = 200;
const CACHE_PRODUCTOS = new Map<string, { id: string | null; expira: number }>();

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

/**
 * Las piezas creadas con versiones anteriores guardaron una URL pública directa
 * de Tigris. Si esa clave ya no existe, localizamos el producto por la URL
 * guardada para poder servir otra foto suya.
 */
async function productoDeClave(clave: string): Promise<string | null> {
  const ahora = Date.now();
  const guardado = CACHE_PRODUCTOS.get(clave);
  if (guardado && guardado.expira > ahora) return guardado.id;

  let id: string | null = null;
  try {
    const cuenta = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (cuenta) {
      const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(cuenta)) });
      const consulta = getFirestore(app).collection("productos").where("activo", "==", true);
      const instantanea = await (
        typeof consulta.limit === "function" ? consulta.limit(200) : consulta
      ).get();
      const aguja = `/${clave}`;
      for (const documento of instantanea.docs) {
        const datos = documento.data();
        const urls = [
          datos.imagen,
          ...(Array.isArray(datos.imagenes) ? datos.imagenes : []),
        ].filter((url): url is string => typeof url === "string" && url.length > 0);
        if (urls.some((url) => url.includes(aguja))) {
          id = documento.id;
          break;
        }
      }
    }
  } catch {
    // Sin acceso a Firestore seguimos con el marcador visual.
  }

  // Las respuestas (incluidos los fallos) se cachean para no repetir la consulta.
  CACHE_PRODUCTOS.delete(clave);
  CACHE_PRODUCTOS.set(clave, { id, expira: ahora + CACHE_CADUCIDAD_MS });
  if (CACHE_PRODUCTOS.size > CACHE_MAXIMO) {
    const masAntigua = CACHE_PRODUCTOS.keys().next().value;
    if (masAntigua !== undefined) CACHE_PRODUCTOS.delete(masAntigua);
  }
  return id;
}

async function otraImagenDelProducto(
  cliente: S3Client,
  bucket: string,
  idProducto: string,
): Promise<GetObjectCommandOutput | null> {
  const lista = (await cliente.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: `catalogo/${idProducto}/`,
      MaxKeys: 50,
    }),
  )) as { Contents?: { Key?: string }[] };
  const clave = (lista.Contents ?? [])
    .map((objeto) => objeto.Key)
    .find(
      (valor): valor is string => typeof valor === "string" && /\.(jpe?g|png|webp)$/i.test(valor),
    );
  if (!clave) return null;
  return (await cliente.send(
    new GetObjectCommand({ Bucket: bucket, Key: clave }),
  )) as GetObjectCommandOutput;
}

/** Nunca mostramos el icono roto del navegador: sirve un marcador sobrio en dorado. */
function marcador(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#1F1018"/><circle cx="200" cy="230" r="62" fill="none" stroke="#D4AF37" stroke-opacity="0.55" stroke-width="2"/><path d="M200 196v68M166 230h68" stroke="#D4AF37" stroke-opacity="0.75" stroke-width="3"/><text x="200" y="340" fill="#FDFBF7" fill-opacity="0.7" font-family="Georgia,serif" font-size="18" text-anchor="middle">Imagen no disponible</text></svg>`;
}

export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  const valor = req.query?.key;
  const key = Array.isArray(valor) ? valor[0] : valor;
  if (!claveValida(key)) {
    res.status(400).json({ error: "Imagen no válida" });
    return;
  }

  const bucket = process.env.TIGRIS_BUCKET;
  const client = new S3Client({
    endpoint: process.env.TIGRIS_ENDPOINT,
    region: "auto",
    credentials: {
      accessKeyId: process.env.TIGRIS_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.TIGRIS_SECRET_ACCESS_KEY ?? "",
    },
  });

  try {
    const objeto = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const extension = key.split(".").pop()?.toLowerCase() ?? "";
    const tipo = objeto.ContentType ?? TIPOS[extension] ?? "application/octet-stream";

    res.setHeader?.("Content-Type", tipo);
    res.setHeader?.("Cache-Control", "public, max-age=0, must-revalidate");
    const bytes = await objeto.Body?.transformToByteArray();
    if (!bytes) {
      res.status(404).json({ error: "Sin contenido" });
      return;
    }
    res.status(200).send(Buffer.from(bytes));
  } catch {
    // Solo las claves de subida antigua (producto/archivo) justifican consultar Firestore.
    const segmentos = key.slice("catalogo/".length).split("/").filter(Boolean);

    // La clave antigua puede no existir: buscamos otra foto del mismo producto.
    try {
      const idProducto = segmentos.length >= 2 ? await productoDeClave(key) : null;
      const alternativa =
        bucket && idProducto ? await otraImagenDelProducto(client, bucket, idProducto) : null;
      if (alternativa?.Body) {
        const bytes = await alternativa.Body.transformToByteArray();
        if (bytes) {
          res.setHeader?.("Content-Type", alternativa.ContentType ?? "image/jpeg");
          res.setHeader?.("Cache-Control", "public, max-age=0, must-revalidate");
          res.setHeader?.("X-Imagen-Reparada", "1");
          res.status(200).send(Buffer.from(bytes));
          return;
        }
      }
    } catch {
      // Sin alternativa: se sirve el marcador visual.
    }
    res.setHeader?.("Content-Type", "image/svg+xml");
    res.setHeader?.("Cache-Control", "public, max-age=0, must-revalidate");
    res.status(200).send(Buffer.from(marcador()));
  }
}
