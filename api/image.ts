import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "./_credenciales.js";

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

const CLAVE_CATALOGO = /^catalogo\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_.-]+)+$/;
const CACHE_CADUCIDAD_MS = 5 * 60 * 1000;
const CACHE_MAXIMO = 200;
const CACHE_PRODUCTOS = new Map<string, { id: string | null; expira: number }>();

/** Caché en memoria de imágenes ya procesadas (clave original + ancho + calidad). */
const CACHE_IMAGENES = new Map<string, { bytes: Buffer; tipo: string; expira: number }>();
const CACHE_IMAGENES_MAXIMO = 300;
const CACHE_IMAGENES_CADUCIDAD_MS = 10 * 60 * 1000;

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
    const cuenta = credencialesCrudas();
    if (cuenta) {
      const app = getApps()[0] ?? initializeApp({ credential: cert(cuentaDesde(cuenta)) });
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

/**
 * Redimensiona y comprime una imagen a WebP. Si `ancho` se indica, la imagen se
 * ajusta manteniendo la proporción. La calidad por defecto es 80.
 */
async function optimizarImagen(
  bytes: Buffer,
  ancho?: number,
  calidad = 80,
  tipoOriginal = "image/jpeg",
): Promise<{ bytes: Buffer; tipo: string }> {
  try {
    const { default: sharp } = await import("sharp");
    let pipeline = sharp(bytes);

    if (ancho && ancho > 0) {
      pipeline = pipeline.resize(ancho, undefined, {
        withoutEnlargement: true,
        fit: "inside",
      });
    }

    const resultado = await pipeline
      .webp({ quality: Math.min(100, Math.max(1, calidad)), effort: 6 })
      .toBuffer();

    return { bytes: resultado, tipo: "image/webp" };
  } catch {
    return { bytes, tipo: tipoOriginal };
  }
}

function claveCacheImagen(key: string, ancho?: string, calidad?: string): string {
  return `${key}|w=${ancho ?? "original"}|q=${calidad ?? "80"}`;
}

function obtenerDeCacheImagen(clave: string): { bytes: Buffer; tipo: string } | null {
  const entrada = CACHE_IMAGENES.get(clave);
  if (!entrada || entrada.expira <= Date.now()) {
    CACHE_IMAGENES.delete(clave);
    return null;
  }
  return entrada;
}

function guardarEnCacheImagen(clave: string, bytes: Buffer, tipo: string): void {
  if (CACHE_IMAGENES.size >= CACHE_IMAGENES_MAXIMO) {
    const masAntigua = CACHE_IMAGENES.keys().next().value;
    if (masAntigua !== undefined) CACHE_IMAGENES.delete(masAntigua);
  }
  CACHE_IMAGENES.set(clave, {
    bytes,
    tipo,
    expira: Date.now() + CACHE_IMAGENES_CADUCIDAD_MS,
  });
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

  const ancho = req.query?.w;
  const anchoStr = Array.isArray(ancho) ? ancho[0] : ancho;
  const calidad = req.query?.q;
  const calidadStr = Array.isArray(calidad) ? calidad[0] : calidad;

  const anchoNumerico = anchoStr ? Number.parseInt(anchoStr, 10) : undefined;
  if (
    anchoStr &&
    (!Number.isFinite(anchoNumerico!) || anchoNumerico! <= 0 || anchoNumerico! > 2000)
  ) {
    res.status(400).json({ error: "Ancho inválido" });
    return;
  }

  const calidadNumerica = calidadStr ? Number.parseInt(calidadStr, 10) : 80;
  if (!Number.isFinite(calidadNumerica) || calidadNumerica < 1 || calidadNumerica > 100) {
    res.status(400).json({ error: "Calidad inválida" });
    return;
  }

  const cacheKey = claveCacheImagen(key, anchoStr, calidadStr);
  const cacheado = obtenerDeCacheImagen(cacheKey);
  if (cacheado) {
    res.setHeader?.("Content-Type", cacheado.tipo);
    res.setHeader?.("Cache-Control", "public, max-age=86400, immutable");
    res.status(200).send(cacheado.bytes);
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
    const bytesOriginales = await objeto.Body?.transformToByteArray();
    if (!bytesOriginales) {
      res.status(404).json({ error: "Sin contenido" });
      return;
    }

    const { bytes, tipo } = await optimizarImagen(
      Buffer.from(bytesOriginales),
      anchoNumerico,
      calidadNumerica,
      objeto.ContentType ?? "image/jpeg",
    );

    guardarEnCacheImagen(cacheKey, bytes, tipo);

    res.setHeader?.("Content-Type", tipo);
    res.setHeader?.("Cache-Control", "public, max-age=86400, immutable");
    res.status(200).send(bytes);
    return;
  } catch {
    // Solo las claves de subida antigua (producto/archivo) justifican consultar Firestore.
    const segmentos = key.slice("catalogo/".length).split("/").filter(Boolean);

    // La clave antigua puede no existir: buscamos otra foto del mismo producto.
    try {
      const idProducto = segmentos.length >= 2 ? await productoDeClave(key) : null;
      const alternativa =
        bucket && idProducto ? await otraImagenDelProducto(client, bucket, idProducto) : null;
      if (alternativa?.Body) {
        const bytesAlternativa = await alternativa.Body.transformToByteArray();
        if (bytesAlternativa) {
          const { bytes, tipo } = await optimizarImagen(
            Buffer.from(bytesAlternativa),
            anchoNumerico,
            calidadNumerica,
            alternativa.ContentType ?? "image/jpeg",
          );
          res.setHeader?.("Content-Type", tipo);
          res.setHeader?.("Cache-Control", "public, max-age=86400, immutable");
          res.setHeader?.("X-Imagen-Reparada", "1");
          res.status(200).send(bytes);
          return;
        }
      }
    } catch {
      // Sin alternativa: se sirve el marcador visual.
    }
    res.setHeader?.("Content-Type", "image/svg+xml");
    res.setHeader?.("Cache-Control", "public, max-age=86400, immutable");
    res.status(200).send(Buffer.from(marcador()));
  }
}
