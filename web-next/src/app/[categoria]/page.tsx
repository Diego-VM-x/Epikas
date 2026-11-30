import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "../../components/ProductCard";
import WhatsAppCTA from "../../components/WhatsAppCTA";
import { CATEGORIAS_WEB, obtenerProductos } from "../../lib/productos";
import { breadcrumbSchema } from "../../lib/schema";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

interface CategoriaPageProps {
  params: Promise<{ categoria: string }>;
}

export async function generateStaticParams(): Promise<{ categoria: string }[]> {
  return CATEGORIAS_WEB.map((categoria) => ({ categoria: categoria.id }));
}

export async function generateMetadata({ params }: CategoriaPageProps): Promise<Metadata> {
  const { categoria: id } = await params;
  const categoria = CATEGORIAS_WEB.find((c) => c.id === id);
  const url = `${SITE_URL}/${id}`;

  if (!categoria) {
    return {
      title: "Categoría no encontrada",
      description: "No encontramos la categoría que buscas en Epikas.",
      alternates: { canonical: url },
      robots: { index: false, follow: true },
    };
  }

  const title = `${categoria.nombre} artesanales · Bisutería con piedras naturales`;
  const description = `${categoria.descripcion} Piezas de bisutería artesanal con piedras naturales y acero inoxidable.`;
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

const enlaces: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.6rem",
  margin: "1rem 0 0",
  padding: 0,
  listStyle: "none",
};

export default async function CategoriaPage({ params }: CategoriaPageProps) {
  const { categoria: id } = await params;
  const categoria = CATEGORIAS_WEB.find((c) => c.id === id);

  if (!categoria) {
    notFound();
  }

  const productos = (await obtenerProductos()).filter((producto) => producto.categoria === id);
  const otras = CATEGORIAS_WEB.filter((c) => c.id !== id);
  const migas = breadcrumbSchema([
    { nombre: "Inicio", url: `${SITE_URL}/` },
    { nombre: "Tienda", url: `${SITE_URL}/tienda` },
    { nombre: categoria.nombre, url: `${SITE_URL}/${categoria.id}` },
  ]);

  return (
    <div className="container section">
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
          <li>
            <Link href="/tienda">Tienda</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{categoria.nombre}</li>
        </ol>
      </nav>

      <h1 style={{ marginTop: "1.5rem" }}>{categoria.nombre}</h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
        {categoria.descripcion} Todas nuestras piezas son de bisutería artesanal, hechas con piedras
        naturales y acero inoxidable.
      </p>

      <section
        className="section"
        aria-labelledby="piezas-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="piezas-titulo">Piezas de {categoria.nombre}</h2>
        {productos.length > 0 ? (
          <ul style={rejilla}>
            {productos.map((producto) => (
              <li key={producto.id}>
                <ProductCard producto={producto} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="card rounded-lg">
            <p style={{ fontWeight: 600, fontSize: "1.1rem" }}>
              Todavía no tenemos piezas publicadas
            </p>
            <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
              No hay piezas de {categoria.nombre} publicadas en este momento. Escríbenos para
              consultar disponibilidad.
            </p>
            <div className="cta-row">
              <WhatsAppCTA
                texto={`Hola Epikas, ¿tienen ${categoria.nombre} disponibles?`}
                etiqueta="Consultar por WhatsApp"
              />
            </div>
          </div>
        )}
      </section>

      <nav
        className="section"
        aria-labelledby="navegar-titulo"
        style={{ borderTop: "1px solid var(--line)", paddingBottom: 0 }}
      >
        <h2 id="navegar-titulo" style={{ fontSize: "1.15rem" }}>
          Seguir explorando
        </h2>
        <ul style={enlaces}>
          <li>
            <Link href="/tienda" className="btn" style={{ borderColor: "var(--stone)" }}>
              Ver toda la tienda
            </Link>
          </li>
          {otras.map((otra) => (
            <li key={otra.id}>
              <Link
                href={`/${otra.id}`}
                className="btn"
                style={{ borderColor: "rgba(138, 109, 31, 0.4)" }}
              >
                {otra.nombre}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
