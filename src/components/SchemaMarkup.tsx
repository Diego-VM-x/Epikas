import type { Producto } from "../types";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, WHATSAPP_NUMBER } from "../lib/config";
import { generarSlug } from "../lib/utils";

interface SchemaMarkupProps {
  productos: Producto[];
  productoActual?: Producto | null;
}

const urlProducto = (producto: Producto) =>
  `${SITE_URL}/producto/${producto.slug || generarSlug(producto.nombre)}`;

// `src/lib/config.ts` aún no expone la moneda; se define aquí para no tocar ese
// archivo y se centraliza en una sola constante.
const PRICE_CURRENCY = "VES";

export default function SchemaMarkup({ productos, productoActual }: SchemaMarkupProps) {
  // Día en que se verificó la oferta: es una fecha real, no una fecha futura
  // inventada. Solo se publica si hay existencias disponibles.
  const ofertaVerificadaEn = new Date().toISOString().slice(0, 10);

  const productSchemas = productos.map((producto) => {
    const hayStock = producto.stock > 0;
    return {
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
        priceCurrency: PRICE_CURRENCY,
        availability: `https://schema.org/${hayStock ? "InStock" : "OutOfStock"}`,
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@id": `${SITE_URL}#tienda` },
        ...(hayStock ? { priceValidUntil: ofertaVerificadaEn } : {}),
      },
    };
  });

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

  graph.push({
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Catálogo", item: `${SITE_URL}/#catalogo` },
      ...(productoActual
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: productoActual.nombre,
              item: urlProducto(productoActual),
            },
          ]
        : []),
    ],
  });

  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
    /</g,
    "\\u003c",
  );

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
