import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import WhatsAppCTA from "../components/WhatsAppCTA";
import ProductCard from "../components/ProductCard";
import { CATEGORIAS_WEB, obtenerProductos } from "../lib/productos";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");
const SITE_NAME = "Epikas · Bisutería Artesanal Católica";

export async function generateMetadata(): Promise<Metadata> {
  const title = "Epikas · Bisutería artesanal con piedras naturales y acero";
  const description =
    "Bisutería artesanal católica hecha a mano con piedras naturales y acero inoxidable. Conoce rosarios, medallas, anillos, pulseras y collares.";
  const url = `${SITE_URL}/`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "es_VE",
      url,
      siteName: SITE_NAME,
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

const PASOS = [
  {
    titulo: "Selección de materiales",
    texto:
      "Elegimos piedras naturales y acero inoxidable para cada diseño, pensando en su uso diario.",
  },
  {
    titulo: "Armado a mano",
    texto: "Ensartamos las cuentas y armamos cada pieza de forma artesanal, una a una.",
  },
  {
    titulo: "Revisión final",
    texto: "Revisamos el acabado de la pieza antes de prepararla para entregarte.",
  },
];

const rejilla: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))",
  gap: "1.25rem",
  margin: "1.75rem 0 0",
  padding: 0,
  listStyle: "none",
};

export default async function HomePage() {
  const productos = await obtenerProductos();
  const destacados = productos.slice(0, 4);

  return (
    <div>
      <section className="section" style={{ background: "var(--wine-950)", color: "var(--ivory)" }}>
        <div className="container">
          <p
            style={{
              color: "#c2a558",
              fontSize: "0.8rem",
              fontWeight: 700,
              letterSpacing: "0.14em",
            }}
          >
            Hecho a mano · Inspiración católica
          </p>
          <h1 style={{ color: "var(--ivory)", maxWidth: "46rem" }}>
            Bisutería artesanal con piedras naturales y acero
          </h1>
          <p style={{ color: "rgba(253, 251, 247, 0.85)", maxWidth: "44rem", fontSize: "1.1rem" }}>
            Piezas sencillas para el día a día y para regalar en bautizos, primeras comuniones y
            bodas. Trabajamos con piedras naturales y acero inoxidable, sin prometer propiedades
            especiales.
          </p>
          <div className="cta-row">
            <Link
              href="/tienda"
              className="btn"
              style={{ background: "var(--ivory)", color: "var(--wine-950)" }}
            >
              Ver la tienda
            </Link>
            <WhatsAppCTA
              texto="Hola Epikas, quisiera conocer más sobre sus piezas artesanales."
              etiqueta="Consultar por WhatsApp"
            />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="categorias-titulo">
        <div className="container">
          <h2 id="categorias-titulo">Nuestras categorías</h2>
          <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
            Explora las piezas publicadas por categoría. El catálogo se actualiza a medida que el
            taller prepara nuevas piezas.
          </p>
          <ul style={rejilla}>
            {CATEGORIAS_WEB.map((categoria) => (
              <li key={categoria.id}>
                <Link
                  href={`/${categoria.id}`}
                  className="card rounded-lg"
                  style={{
                    display: "block",
                    height: "100%",
                    textDecoration: "none",
                    borderColor: "rgba(138, 109, 31, 0.35)",
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>{categoria.nombre}</h3>
                  <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
                    {categoria.descripcion}
                  </p>
                  <span style={{ color: "var(--stone)", fontWeight: 600, fontSize: "0.9rem" }}>
                    Ver piezas
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        className="section"
        style={{ background: "var(--wine-900)", color: "var(--ivory)" }}
        aria-labelledby="proceso-titulo"
      >
        <div className="container">
          <h2 id="proceso-titulo" style={{ color: "var(--ivory)" }}>
            Cómo trabajamos
          </h2>
          <ol style={rejilla}>
            {PASOS.map((paso, indice) => (
              <li
                key={paso.titulo}
                className="rounded-lg"
                style={{ border: "1px solid rgba(194, 165, 88, 0.3)", padding: "1.25rem" }}
              >
                <span style={{ color: "#c2a558", fontSize: "0.85rem", fontWeight: 700 }}>
                  0{indice + 1}
                </span>
                <h3 style={{ color: "var(--ivory)", margin: "0.75rem 0 0" }}>{paso.titulo}</h3>
                <p
                  style={{
                    color: "rgba(253, 251, 247, 0.82)",
                    fontSize: "0.92rem",
                    margin: "0.6rem 0 0",
                  }}
                >
                  {paso.texto}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="confianza-titulo">
        <div className="container">
          <h2 id="confianza-titulo">Por qué elegir Epikas</h2>
          <ul style={rejilla}>
            <li className="card rounded-lg">
              <h3 style={{ marginTop: 0 }}>Materiales honestos</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
                Usamos piedras naturales y acero inoxidable. No trabajamos oro, plata ni piedras
                preciosas.
              </p>
            </li>
            <li className="card rounded-lg">
              <h3 style={{ marginTop: 0 }}>Producción artesanal</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
                Cada pieza se arma a mano en pequeñas cantidades; por eso la disponibilidad puede
                variar.
              </p>
            </li>
            <li className="card rounded-lg">
              <h3 style={{ marginTop: 0 }}>Trato directo</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
                Puedes consultar disponibilidad, precios y envíos escribiéndonos por WhatsApp.
              </p>
            </li>
          </ul>
        </div>
      </section>

      <section
        className="section"
        aria-labelledby="destacados-titulo"
        style={{ background: "#fff" }}
      >
        <div className="container">
          <h2 id="destacados-titulo">Piezas publicadas</h2>
          {destacados.length > 0 ? (
            <>
              <p style={{ color: "var(--muted)" }}>
                Una muestra de las piezas que tenemos publicadas ahora mismo.
              </p>
              <ul style={rejilla}>
                {destacados.map((producto) => (
                  <li key={producto.id}>
                    <ProductCard producto={producto} />
                  </li>
                ))}
              </ul>
              <div className="cta-row">
                <Link href="/tienda" className="btn" style={{ borderColor: "var(--stone)" }}>
                  Ver todo el catálogo
                </Link>
              </div>
            </>
          ) : (
            <div className="card rounded-lg">
              <p style={{ fontWeight: 600 }}>Todavía no tenemos piezas publicadas.</p>
              <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
                Estamos preparando el catálogo. Escríbenos y te contamos qué piezas tenemos
                disponibles.
              </p>
              <div className="cta-row">
                <Link href="/tienda" className="btn" style={{ borderColor: "var(--stone)" }}>
                  Ir a la tienda
                </Link>
                <WhatsAppCTA
                  texto="Hola Epikas, ¿qué piezas tienen disponibles?"
                  etiqueta="Preguntar por WhatsApp"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <section
        className="section"
        style={{ background: "var(--wine-900)", color: "var(--ivory)" }}
        aria-labelledby="faq-titulo"
      >
        <div className="container">
          <h2 id="faq-titulo" style={{ color: "var(--ivory)" }}>
            Preguntas frecuentes
          </h2>
          <p style={{ color: "rgba(253, 251, 247, 0.85)", maxWidth: "42rem" }}>
            Respondemos sobre materiales, cuidado general, disponibilidad y envíos. Si tienes otra
            duda, escríbenos por WhatsApp.
          </p>
          <div className="cta-row">
            <Link
              href="/preguntas-frecuentes"
              className="btn"
              style={{ background: "var(--ivory)", color: "var(--wine-950)" }}
            >
              Leer las respuestas
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
