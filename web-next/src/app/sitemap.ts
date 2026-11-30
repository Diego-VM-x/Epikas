import type { MetadataRoute } from "next";
import { CATEGORIAS_WEB, obtenerProductos } from "@/lib/productos";
import { SITE_URL } from "@/lib/schema";

const PAGINAS = [
  "/",
  "/tienda",
  "/sobre-epikas",
  "/preguntas-frecuentes",
  "/envios-y-devoluciones",
  "/contacto",
  "/privacidad",
  "/terminos",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hoy = new Date();
  const productos = await obtenerProductos();

  const entradas: MetadataRoute.Sitemap = PAGINAS.map((ruta) => ({
    url: `${SITE_URL}${ruta}`,
    lastModified: hoy,
    changeFrequency: "weekly",
    priority: ruta === "/" ? 1 : 0.6,
  }));

  for (const categoria of CATEGORIAS_WEB) {
    entradas.push({
      url: `${SITE_URL}/${categoria.id}`,
      lastModified: hoy,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const producto of productos) {
    entradas.push({
      url: `${SITE_URL}/productos/${producto.slug}`,
      lastModified: hoy,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entradas;
}
