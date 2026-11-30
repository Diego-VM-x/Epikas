import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import ProductCard from "../../components/ProductCard";
import WhatsAppCTA from "../../components/WhatsAppCTA";
import { CATEGORIAS_WEB, obtenerProductos } from "../../lib/productos";
import { breadcrumbSchema } from "../../lib/schema";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

interface TiendaPageProps {
  searchParams: Promise<{ categoria?: string | string[] }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const title = "Tienda · Bisutería artesanal católica";
  const description =
    "Catálogo de bisutería artesanal con piedras naturales y acero inoxidable: rosarios, medallas, anillos, pulseras y collares.";
  const url = `${SITE_URL}/tienda`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "es_VE",
      url,
      siteName: "Epikas · Bisutería Artesanal Católica",
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

const rejilla: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))",
  gap: "1.25rem",
  margin: "1.5rem 0 0",
  padding: 0,
  listStyle: "none",
};

const filtros: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.6rem",
  margin: "1rem 0 0",
  padding: 0,
  listStyle: "none",
};

export default async function TiendaPage({ searchParams }: TiendaPageProps) {
  const consulta = await searchParams;
  const valor = Array.isArray(consulta.categoria) ? consulta.categoria[0] : consulta.categoria;
  const categoriaActiva = CATEGORIAS_WEB.find((c) => c.id === valor)?.id ?? "";

  const todos = await obtenerProductos();
  const productos = categoriaActiva
    ? todos.filter((producto) => producto.categoria === categoriaActiva)
    : todos;
  const nombreCategoria = CATEGORIAS_WEB.find((c) => c.id === categoriaActiva)?.nombre;

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: nombreCategoria ? `Catálogo de ${nombreCategoria} · Epikas` : "Catálogo de Epikas",
    numberOfItems: productos.length,
    itemListElement: productos.map((producto, indice) => ({
      "@type": "ListItem",
      position: indice + 1,
      name: producto.nombre,
      url: `${SITE_URL}/productos/${producto.slug}`,
    })),
  };
  const migas = breadcrumbSchema([
    { nombre: "Inicio", url: `${SITE_URL}/` },
    { nombre: "Tienda", url: `${SITE_URL}/tienda` },
  ]);

  return (
    <div className="container section">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(migas).replace(/</g, "\\u003c") }}
      />

      <nav aria-label="Ruta de navegación" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
        <ol
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.5rem",
            margin: 0,
            padding: 0,
            listStyle: "none",
          }}
        >
          <li>
            <Link href="/">Inicio</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">Tienda</li>
        </ol>
      </nav>

      <h1 style={{ marginTop: "1.5rem" }}>
        {nombreCategoria ? `Piezas de ${nombreCategoria}` : "Nuestra tienda"}
      </h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
        Bisutería artesanal hecha a mano con piedras naturales y acero inoxidable. Consulta la
        disponibilidad de cada pieza escribiéndonos por WhatsApp.
      </p>

      <h2 style={{ marginTop: "2.5rem", fontSize: "1.15rem" }}>Filtrar por categoría</h2>
      <nav aria-label="Filtros por categoría">
        <ul style={filtros}>
          <li>
            <Link
              href="/tienda"
              aria-current={!categoriaActiva ? "page" : undefined}
              className="btn"
              style={
                !categoriaActiva
                  ? {
                      background: "var(--wine-900)",
                      color: "var(--ivory)",
                      borderColor: "var(--wine-900)",
                    }
                  : { borderColor: "rgba(138, 109, 31, 0.4)" }
              }
            >
              Todas
            </Link>
          </li>
          {CATEGORIAS_WEB.map((categoria) => {
            const activa = categoria.id === categoriaActiva;
            return (
              <li key={categoria.id}>
                <Link
                  href={`/tienda?categoria=${categoria.id}`}
                  aria-current={activa ? "page" : undefined}
                  className="btn"
                  style={
                    activa
                      ? {
                          background: "var(--wine-900)",
                          color: "var(--ivory)",
                          borderColor: "var(--wine-900)",
                        }
                      : { borderColor: "rgba(138, 109, 31, 0.4)" }
                  }
                >
                  {categoria.nombre}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <h2 style={{ marginTop: "2.5rem" }}>
        {nombreCategoria ? `Catálogo de ${nombreCategoria}` : "Catálogo completo"}
      </h2>
      {productos.length > 0 ? (
        <>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            {productos.length} {productos.length === 1 ? "pieza publicada" : "piezas publicadas"}
          </p>
          <ul style={rejilla}>
            {productos.map((producto) => (
              <li key={producto.id}>
                <ProductCard producto={producto} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="card rounded-lg">
          <p style={{ fontWeight: 600, fontSize: "1.1rem" }}>
            Todavía no tenemos piezas publicadas
          </p>
          <p style={{ color: "var(--muted)", fontSize: "0.92rem", maxWidth: "42rem" }}>
            {nombreCategoria
              ? `No hay piezas de ${nombreCategoria} publicadas en este momento.`
              : "Estamos preparando el catálogo."}{" "}
            Escríbenos por WhatsApp para consultar disponibilidad.
          </p>
          <div className="cta-row">
            <WhatsAppCTA
              texto="Hola Epikas, ¿tienen piezas disponibles? Me gustaría consultar."
              etiqueta="Consultar disponibilidad por WhatsApp"
            />
            <Link href="/" className="btn" style={{ borderColor: "var(--stone)" }}>
              Volver al inicio
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
