/** Helpers puros de JSON-LD. Solo usan datos confirmados del negocio. */
import type { ProductoWeb } from "./productos";

export const SITE_URL = (process.env.VITE_SITE_URL || "https://epikas.vercel.app").replace(
  /\/$/,
  "",
);

export function organizationSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Epikas",
    url: SITE_URL,
    description:
      "Bisutería artesanal católica hecha a mano con piedras naturales y acero inoxidable.",
  };
}

export function websiteSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Epikas · Bisutería Artesanal Católica",
    url: SITE_URL,
    inLanguage: "es-VE",
  };
}

export function productoSchema(p: ProductoWeb): Record<string, unknown> {
  const imagenes = [p.imagen, ...p.imagenes].filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nombre,
    ...(p.descripcion ? { description: p.descripcion } : {}),
    sku: p.id,
    ...(imagenes.length > 0 ? { image: imagenes } : {}),
    ...(p.categoria ? { category: p.categoria } : {}),
    ...(p.material ? { material: p.material } : {}),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/productos/${p.slug}`,
      priceCurrency: "VES",
      price: p.precio,
      availability: p.disponible ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
}

export function breadcrumbSchema(
  items: { nombre: string; url: string }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, indice) => {
      const url = /^https?:\/\//.test(item.url)
        ? item.url
        : `${SITE_URL}${item.url.startsWith("/") ? item.url : `/${item.url}`}`;
      return {
        "@type": "ListItem",
        position: indice + 1,
        name: item.nombre,
        item: url,
      };
    }),
  };
}
