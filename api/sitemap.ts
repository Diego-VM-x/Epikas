import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "../src/lib/_firebaseAdmin";

interface SolicitudAPI {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface RespuestaAPI {
  status(code: number): RespuestaAPI;
  setHeader?(nombre: string, valor: string): void;
  send(body: unknown): void;
}

/** Forma mínima de un documento de Firestore; evita depender de la versión de typings. */
interface DocumentoProducto {
  id: string;
  data(): Record<string, unknown>;
}

const SITE_URL_POR_DEFECTO = "https://epikas.vercel.app";
const LIMITE_PRODUCTOS = 1000;
/** Slugs del catálogo local de ejemplo (src/data/products) cuando Firestore está vacío. */
const SLUGS_EJEMPLO = [
  "rosario-cuentas-acero",
  "medalla-comunion-acero",
  "manta-bautizo-bordada",
  "lazo-ceremonial-tela",
  "arras-de-cuentas",
  "bolsa-recuerdos-tela",
];
const TIPO_XML = "application/xml; charset=utf-8";

/** Escapa texto para usarlo dentro de un documento XML. */
function escaparXml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Acepta ISO string, Date o Timestamp de Firestore; devuelve YYYY-MM-DD. */
function fechaISO(valor: unknown): string | undefined {
  let fecha: Date | undefined;
  if (typeof valor === "string" || valor instanceof Date) {
    fecha = new Date(valor);
  } else if (valor && typeof (valor as { toDate?: unknown }).toDate === "function") {
    fecha = (valor as { toDate: () => Date }).toDate();
  }
  if (!fecha || Number.isNaN(fecha.getTime())) return undefined;
  return fecha.toISOString().slice(0, 10);
}

function sitemapXml(urls: { loc: string; lastmod?: string }[]): string {
  const entradas = urls
    .map(({ loc, lastmod }) =>
      [
        "  <url>",
        `    <loc>${escaparXml(loc)}</loc>`,
        lastmod ? `    <lastmod>${escaparXml(lastmod)}</lastmod>` : undefined,
        "  </url>",
      ]
        .filter((linea): linea is string => Boolean(linea))
        .join("\n"),
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entradas}\n</urlset>\n`;
}

/**
 * Sitemap dinámico de Vercel. Solo lee datos públicos: productos con
 * `activo == true`. No requiere autenticación de usuarios.
 */
export default async function handler(req: SolicitudAPI, res: RespuestaAPI): Promise<void> {
  // Se lee en cada petición: las variables de entorno pueden inyectarse tarde.
  const siteUrl = (process.env.VITE_SITE_URL || SITE_URL_POR_DEFECTO).replace(/\/$/, "");
  const cabeceras = () => {
    res.setHeader?.("Content-Type", TIPO_XML);
    res.setHeader?.("Cache-Control", "public, max-age=0, must-revalidate");
  };

  try {
    const cuenta = credencialesCrudas();
    const app =
      getApps()[0] ?? initializeApp(cuenta ? { credential: cert(cuentaDesde(cuenta)) } : undefined);
    const db = getFirestore(app);
    const consulta = db.collection("productos").where("activo", "==", true);
    const instantanea = await consulta.limit(LIMITE_PRODUCTOS).get();

    const productos = instantanea.docs.map((documento: DocumentoProducto) => {
      const datos = (documento.data() ?? {}) as Record<string, unknown>;
      const slug = typeof datos.slug === "string" ? datos.slug.trim() : "";
      return { slug: slug || documento.id, lastmod: fechaISO(datos.actualizadoEn) };
    });

    const urls: { loc: string; lastmod?: string }[] = [
      { loc: `${siteUrl}/` },
      { loc: `${siteUrl}/catalogo` },
      { loc: `${siteUrl}/privacidad` },
      { loc: `${siteUrl}/terminos` },
      // Sin datos remotos, la web pública muestra los 6 ejemplos locales.
      ...(productos.length
        ? productos
        : SLUGS_EJEMPLO.map((slug) => ({ slug, lastmod: undefined }))
      ).map(({ slug, lastmod }) => ({
        loc: `${siteUrl}/catalogo/${slug}`,
        lastmod,
      })),
    ];

    cabeceras();
    res.status(200).send(sitemapXml(urls));
  } catch {
    cabeceras();
    res
      .status(500)
      .send(
        '<?xml version="1.0" encoding="UTF-8"?>\n<error>No se pudo generar el sitemap</error>\n',
      );
  }
}
