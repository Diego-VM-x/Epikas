import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import WhatsAppCTA from "../../components/WhatsAppCTA";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  const title = "Sobre Epikas · Bisutería artesanal católica";
  const description =
    "Conoce el proceso artesanal de Epikas: piezas hechas a mano con piedras naturales y acero inoxidable, con inspiración católica.";
  const url = `${SITE_URL}/sobre-epikas`;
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

const PROCESO = [
  {
    titulo: "Elegimos los materiales",
    texto:
      "Trabajamos con piedras naturales y acero inoxidable. No usamos oro, plata ni piedras preciosas.",
  },
  {
    titulo: "Armamos cada pieza a mano",
    texto: "Ensartamos cuentas y montamos los componentes uno por uno, en pequeñas cantidades.",
  },
  {
    titulo: "Revisamos el acabado",
    texto: "Antes de publicar una pieza revisamos que el armado y el acabado estén en orden.",
  },
];

const rejilla: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(15rem, 1fr))",
  gap: "1.25rem",
  margin: "1.5rem 0 0",
  padding: 0,
  listStyle: "none",
};

export default function SobreEpikasPage() {
  return (
    <div className="container section">
      <h1>Sobre Epikas</h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem", fontSize: "1.1rem" }}>
        Epikas es un taller de bisutería artesanal católica. Hacemos piezas sencillas con piedras
        naturales y acero inoxidable, pensadas para acompañar el día a día y para regalar en
        bautizos, primeras comuniones y bodas.
      </p>

      <section
        className="section"
        aria-labelledby="proceso-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="proceso-titulo">Nuestro proceso artesanal</h2>
        <ol style={rejilla}>
          {PROCESO.map((paso, indice) => (
            <li key={paso.titulo} className="card rounded-lg">
              <span style={{ color: "var(--stone)", fontSize: "0.85rem", fontWeight: 700 }}>
                Paso {indice + 1}
              </span>
              <h3 style={{ margin: "0.6rem 0" }}>{paso.titulo}</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>{paso.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="section"
        aria-labelledby="materiales-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="materiales-titulo">Materiales honestos</h2>
        <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
          Cada pieza está hecha con piedras naturales y acero inoxidable. Elegimos estos materiales
          por su apariencia y resistencia en el uso cotidiano. No presentamos nuestras piezas como
          alta joyería ni como artículos de inversión.
        </p>
      </section>

      <section
        className="section"
        aria-labelledby="inspiracion-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="inspiracion-titulo">Inspiración católica</h2>
        <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
          Nuestros diseños se inspiran en la devoción católica y en ocasiones como bautizos,
          comuniones y bodas. Son objetos artesanales: no prometemos bendiciones, propiedades
          espirituales ni efectos medicinales.
        </p>
      </section>

      <section
        className="section"
        style={{ background: "var(--wine-950)", color: "var(--ivory)" }}
        aria-labelledby="contacto-titulo"
      >
        <h2 id="contacto-titulo" style={{ color: "var(--ivory)" }}>
          ¿Quieres conocer las piezas?
        </h2>
        <p style={{ color: "rgba(253, 251, 247, 0.85)" }}>
          Puedes ver el catálogo publicado o escribirnos para consultar disponibilidad.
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
            texto="Hola Epikas, me gustaría saber más sobre su taller y sus piezas."
            etiqueta="Escribir por WhatsApp"
          />
        </div>
      </section>
    </div>
  );
}
