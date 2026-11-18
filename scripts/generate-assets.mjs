// Genera los assets raster del sitio a partir de SVG, sin depender de servicios externos.
// Uso: npm run assets
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");

const ogImageSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2A0E1A"/><stop offset="1" stop-color="#14050B"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="30%" r="65%">
      <stop offset="0" stop-color="#D4AF37" stop-opacity="0.20"/><stop offset="1" stop-color="#D4AF37" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F7E7AE"/><stop offset="0.5" stop-color="#D4AF37"/><stop offset="1" stop-color="#9A7522"/>
    </linearGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#D4AF37" stop-opacity="0"/><stop offset="0.5" stop-color="#D4AF37"/><stop offset="1" stop-color="#D4AF37" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect x="28" y="28" width="1144" height="574" fill="none" stroke="#D4AF37" stroke-opacity="0.55" stroke-width="2"/>
  <rect x="38" y="38" width="1124" height="554" fill="none" stroke="#D4AF37" stroke-opacity="0.16"/>
  <path d="M470 470 V215 A130 130 0 0 1 730 215 V470" fill="none" stroke="#D4AF37" stroke-opacity="0.14" stroke-width="2"/>
  <g fill="url(#gold)">
    <rect x="590" y="92" width="20" height="92" rx="2"/>
    <rect x="562" y="122" width="76" height="20" rx="2"/>
  </g>
  <g fill="none" stroke="#D4AF37" stroke-opacity="0.7" stroke-width="3">
    <circle cx="240" cy="315" r="46"/><circle cx="960" cy="315" r="46"/>
    <circle cx="240" cy="315" r="8" fill="#D4AF37"/><circle cx="960" cy="315" r="8" fill="#D4AF37"/>
  </g>
  <text x="600" y="330" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="100" letter-spacing="16" fill="url(#gold)">EPIKAS</text>
  <text x="600" y="380" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="24" letter-spacing="9" fill="#FDFBF7">BISUTERÍA CATÓLICA</text>
  <rect x="480" y="408" width="240" height="2" fill="url(#fade)"/>
  <text x="600" y="460" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="34" font-style="italic" fill="#E5C878">Hecho a mano con fe</text>
  <text x="600" y="540" text-anchor="middle" font-family="Jost, Arial, sans-serif" font-size="17" letter-spacing="3" fill="#C9B8A0">ROSARIOS · MEDALLAS · COLLARES · ANILLOS · PULSERAS</text>
</svg>`;

const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#33101D"/><stop offset="1" stop-color="#14050B"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F7E7AE"/><stop offset="0.5" stop-color="#D4AF37"/><stop offset="1" stop-color="#9A7522"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="96" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="196" fill="none" stroke="#D4AF37" stroke-opacity="0.55" stroke-width="3"/>
  <circle cx="256" cy="256" r="180" fill="none" stroke="#D4AF37" stroke-opacity="0.18"/>
  <g fill="url(#gold)">
    <rect x="246" y="120" width="20" height="118" rx="3"/>
    <rect x="213" y="154" width="86" height="20" rx="3"/>
  </g>
  <text x="256" y="322" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="52" letter-spacing="7" fill="url(#gold)">EPIKAS</text>
  <text x="256" y="360" text-anchor="middle" font-family="Jost, Arial, sans-serif" font-size="14" letter-spacing="5" fill="#E5C878">ATELIER SACRO</text>
</svg>`;

await Promise.all([
  writeFile(path.join(publicDir, "og-image.svg"), ogImageSvg, "utf8"),
  writeFile(path.join(publicDir, "logo.svg"), logoSvg, "utf8"),
  sharp(Buffer.from(ogImageSvg)).png().toFile(path.join(publicDir, "og-image.png")),
  sharp(Buffer.from(logoSvg)).png().toFile(path.join(publicDir, "logo.png")),
]);

console.log("Assets generados: public/og-image.png, public/logo.png (y sus SVG)");
