import type { Producto } from "../types";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, WHATSAPP_NUMBER } from "../lib/config";
import { generarSlug } from "../lib/utils";

interface SchemaMarkupProps {
  productos: Producto[];
  productoActual?: Producto | null;
}

const urlProducto = (producto: Producto) =>
  `${SITE_URL}/producto/${producto.slug || generarSlug(producto.nombre)}`;

const priceValidUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export default function SchemaMarkup({ productos, productoActual }: SchemaMarkupProps) {
  const productSchemas = productos.map((producto) => ({
    "@type": "Product",
    "@id": `${urlProducto(producto)}#producto`,
    name: producto.nombre,
    description: producto.descripcion || undefined,
    image: producto.imagen || undefined,
    sku: producto.id,
    category: producto.categoria,
    material: producto.material || undefined,
    brand: { "@type": "Brand", name: "Epikas" },
    offers: {
      "@type": "Offer",
      url: urlProducto(producto),
      price: producto.precio,
      priceCurrency: "VES",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      priceValidUntil,
      seller: { "@id": `${SITE_URL}#tienda` },
    },
  }));

  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}#tienda`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
      contactPoint: {
        "@type": "ContactPoint",
        telephone: `+${WHATSAPP_NUMBER}`,
        contactType: "customer service",
        availableLanguage: ["es"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}#web`,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "es-VE",
      publisher: { "@id": `${SITE_URL}#tienda` },
    },
    {
      "@type": "ItemList",
      name: "Catálogo de Bisutería Católica",
      numberOfItems: productos.length,
      itemListElement: productos.slice(0, 20).map((producto, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: urlProducto(producto),
        name: producto.nombre,
      })),
    },
    ...productSchemas,
  ];

  if (productoActual) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Catálogo", item: `${SITE_URL}/#catalogo` },
        {
          "@type": "ListItem",
          position: 3,
          name: productoActual.nombre,
          item: urlProducto(productoActual),
        },
      ],
    });
  }

  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
    /</g,
    "\\u003c",
  );

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
