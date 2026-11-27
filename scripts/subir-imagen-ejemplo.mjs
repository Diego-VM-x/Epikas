/**
 * Sube una imagen de ejemplo a Tigris para el producto de demostración.
 * Uso: node --env-file=.env scripts/subir-imagen-ejemplo.mjs
 */
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";

const endpoint = process.env.TIGRIS_ENDPOINT;
const bucket = process.env.TIGRIS_BUCKET;
const accessKeyId = process.env.TIGRIS_ACCESS_KEY_ID;
const secretAccessKey = process.env.TIGRIS_SECRET_ACCESS_KEY;
const publicBase = process.env.TIGRIS_PUBLIC_BASE_URL;

if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicBase) {
  console.error("Faltan variables TIGRIS_* en .env");
  process.exit(1);
}

const svg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1125" viewBox="0 0 900 1125">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#33101D"/>
      <stop offset="1" stop-color="#14050B"/>
    </linearGradient>
    <linearGradient id="oro" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F3E5AB"/>
      <stop offset="0.5" stop-color="#D4AF37"/>
      <stop offset="1" stop-color="#9A7522"/>
    </linearGradient>
  </defs>
  <rect width="900" height="1125" fill="url(#fondo)"/>
  <circle cx="450" cy="470" r="300" fill="none" stroke="#D4AF37" stroke-opacity="0.35" stroke-width="3"/>
  <g fill="url(#oro)">
    <rect x="432" y="250" width="36" height="220" rx="6"/>
    <rect x="372" y="312" width="156" height="36" rx="6"/>
  </g>
  <text x="450" y="830" text-anchor="middle" font-family="Georgia, serif" font-size="42" letter-spacing="10" fill="#D4AF37">EPIKAS</text>
  <text x="450" y="890" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" letter-spacing="6" fill="#E5C878">ATELIER SACRO</text>
</svg>`);

const webp = await sharp(svg).webp({ quality: 88 }).toBuffer();
const key = `catalogo/ejemplo/rosario.webp`;

const client = new S3Client({
  endpoint,
  region: "auto",
  credentials: { accessKeyId, secretAccessKey },
});

await client.send(
  new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: webp,
    ContentType: "image/webp",
  }),
);

console.log(`Imagen de ejemplo subida: ${publicBase}/${key}`);
