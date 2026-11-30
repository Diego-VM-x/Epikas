import type { Metadata } from "next";
import Link from "next/link";
import WhatsAppCTA from "../../components/WhatsAppCTA";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  const title = "Contacto";
  const description =
    "Contacta con Epikas por WhatsApp para consultar disponibilidad, precios y envíos de bisutería artesanal.";
  const url = `${SITE_URL}/contacto`;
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

export default function ContactoPage() {
  return (
    <div className="container section">
      <h1>Contacto</h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
        Atendemos las consultas de disponibilidad, precios y envíos por WhatsApp. Escríbenos y te
        respondemos directamente desde el taller.
      </p>

      <section
        className="section"
        aria-labelledby="whatsapp-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <div className="card rounded-lg">
          <h2 id="whatsapp-titulo" style={{ marginTop: 0 }}>
            WhatsApp
          </h2>
          <p style={{ color: "var(--muted)" }}>
            Número confirmado: <strong>+58 424 530 7377</strong>
          </p>
          <div className="cta-row">
            <WhatsAppCTA
              texto="Hola Epikas, quisiera hacer una consulta."
              etiqueta="Abrir WhatsApp"
            />
          </div>
        </div>
      </section>

      <section
        className="section"
        aria-labelledby="otros-datos-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="otros-datos-titulo">Otros datos de contacto</h2>
        <ul style={{ color: "var(--muted)", lineHeight: 1.8 }}>
          <li>Correo electrónico: [TODO: confirmar]</li>
          <li>Teléfono fijo: [TODO: confirmar]</li>
          <li>Horario de atención: [TODO: confirmar]</li>
          <li>Dirección del taller: [TODO: confirmar]</li>
        </ul>
      </section>

      <nav className="section" aria-labelledby="enlaces-titulo" style={{ paddingBottom: 0 }}>
        <h2 id="enlaces-titulo" style={{ fontSize: "1.15rem" }}>
          Páginas útiles
        </h2>
        <ul
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1rem",
            margin: "1rem 0 0",
            padding: 0,
            listStyle: "none",
          }}
        >
          <li>
            <Link href="/tienda">Tienda</Link>
          </li>
          <li>
            <Link href="/preguntas-frecuentes">Preguntas frecuentes</Link>
          </li>
          <li>
            <Link href="/envios-y-devoluciones">Envíos y devoluciones</Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
