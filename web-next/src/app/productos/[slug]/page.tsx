import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "../../../components/ProductCard";
import WhatsAppCTA from "../../../components/WhatsAppCTA";
import { CATEGORIAS_WEB, obtenerProductos, urlImagen } from "../../../lib/productos";
import { breadcrumbSchema, productoSchema } from "../../../lib/schema";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

interface ProductoPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const productos = await obtenerProductos();
  return productos.map((producto) => ({ slug: producto.slug }));
}

export async function generateMetadata({ params }: ProductoPageProps): Promise<Metadata> {
  const { slug } = await params;
  const productos = await obtenerProductos();
  const producto = productos.find((p) => p.slug === slug);

  if (!producto) {
    const url = `${SITE_URL}/productos/${slug}`;
    return {
      title: "Pieza no encontrada",
      description: "No encontramos la pieza que buscas en el catálogo de Epikas.",
      alternates: { canonical: url },
      robots: { index: false, follow: true },
    };
  }

  const title = `${producto.nombre} · Bisutería artesanal`;
  const description =
    `${producto.nombre}: ${producto.material}. ${producto.descripcion || "Pieza artesanal de la colección de Epikas."}`.slice(
      0,
      160,
    );
  const url = `${SITE_URL}/productos/${producto.slug}`;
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

const detalle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(19rem, 1fr))",
  gap: "2.5rem",
  marginTop: "2rem",
};

const migasLista: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.5rem",
  margin: 0,
  padding: 0,
  listStyle: "none",
};

export default async function ProductoPage({ params }: ProductoPageProps) {
  const { slug } = await params;
  const productos = await obtenerProductos();
  const producto = productos.find((p) => p.slug === slug);

  if (!producto) {
    notFound();
  }

  const categoria = CATEGORIAS_WEB.find((c) => c.id === producto.categoria);
  const imagenes = producto.imagenes?.length
    ? producto.imagenes
    : producto.imagen
      ? [producto.imagen]
      : [];
  const precio = `Bs. ${producto.precio.toLocaleString("es-VE")}`;
  const agotado = producto.stock <= 0 || !producto.disponible;
  const relacionados = productos
    .filter((p) => p.categoria === producto.categoria && p.slug !== producto.slug)
    .slice(0, 4);
  const migas = breadcrumbSchema([
    { nombre: "Inicio", url: `${SITE_URL}/` },
    { nombre: "Tienda", url: `${SITE_URL}/tienda` },
    {
      nombre: categoria?.nombre ?? producto.categoria,
      url: `${SITE_URL}/${producto.categoria}`,
    },
    { nombre: producto.nombre, url: `${SITE_URL}/productos/${producto.slug}` },
  ]);

  return (
    <div className="container section">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productoSchema(producto)).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(migas).replace(/</g, "\\u003c") }}
      />

      <nav aria-label="Ruta de navegación" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
        <ol style={migasLista}>
          <li>
            <Link href="/">Inicio</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/tienda">Tienda</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/${producto.categoria}`}>{categoria?.nombre ?? producto.categoria}</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{producto.nombre}</li>
        </ol>
      </nav>

      <div style={detalle}>
        <section aria-labelledby="galeria-titulo">
          <h2 id="galeria-titulo" style={{ position: "absolute", left: "-9999px" }}>
            Imágenes de {producto.nombre}
          </h2>
          {imagenes.length > 0 ? (
            <ul style={rejilla}>
              {imagenes.map((imagen, indice) => {
                const src = urlImagen(imagen);
                const sinOptimizar = src.startsWith("/api/image") || !src.startsWith("/");
                return (
                  <li
                    key={`${imagen}-${indice}`}
                    className="rounded-lg"
                    style={{ overflow: "hidden", border: "1px solid rgba(138, 109, 31, 0.3)" }}
                  >
                    <Image
                      src={src}
                      alt={`${producto.nombre} - vista ${indice + 1}`}
                      width={800}
                      height={800}
                      unoptimized={sinOptimizar}
                      style={{
                        width: "100%",
                        height: 320,
                        objectFit: "cover",
                        background: "var(--ivory)",
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="card rounded-lg" style={{ color: "var(--muted)" }}>
              Esta pieza todavía no tiene imagen publicada.
            </p>
          )}
        </section>

        <section aria-labelledby="producto-titulo">
          <span
            style={{
              display: "inline-block",
              padding: "0.3rem 0.7rem",
              borderRadius: "0.5rem",
              background: "rgba(138, 109, 31, 0.12)",
              color: "var(--wine-900)",
              fontSize: "0.9rem",
              fontWeight: 600,
            }}
          >
            {producto.material || "Material por confirmar"}
          </span>
          <h1 id="producto-titulo" style={{ marginTop: "1rem" }}>
            {producto.nombre}
          </h1>
          <p style={{ color: "var(--muted)" }}>
            {producto.descripcion || "Pieza artesanal de la colección de Epikas."}
          </p>
          <p style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--wine-950)" }}>{precio}</p>
          <p style={{ fontSize: "0.92rem", color: agotado ? "var(--wine-950)" : "var(--muted)" }}>
            {agotado ? <strong>Agotado</strong> : "Disponible para consulta"}
          </p>

          <div className="cta-row">
            <WhatsAppCTA
              texto={`Hola Epikas, me interesa ${producto.nombre}. ¿Está disponible?`}
              etiqueta="Consultar disponibilidad por WhatsApp"
            />
            <Link href="/tienda" className="btn" style={{ borderColor: "var(--stone)" }}>
              Volver a la tienda
            </Link>
          </div>

          <p
            className="card rounded-lg"
            style={{ color: "var(--muted)", fontSize: "0.92rem", marginTop: "1.5rem" }}
          >
            Escríbenos para conocer envíos y plazos.
          </p>
        </section>
      </div>

      <section
        className="section"
        aria-labelledby="relacionados-titulo"
        style={{ paddingBottom: 0 }}
      >
        <h2 id="relacionados-titulo">Más piezas de {categoria?.nombre ?? producto.categoria}</h2>
        {relacionados.length > 0 ? (
          <ul style={rejilla}>
            {relacionados.map((relacionado) => (
              <li key={relacionado.id}>
                <ProductCard producto={relacionado} />
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ color: "var(--muted)" }}>
            No hay más piezas de esta categoría publicadas por ahora.{" "}
            <Link href="/tienda" style={{ fontWeight: 600 }}>
              Explorar toda la tienda
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
