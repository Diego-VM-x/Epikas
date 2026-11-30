import type { Metadata } from "next";
import Link from "next/link";
import WhatsAppCTA from "../../components/WhatsAppCTA";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  const title = "Envíos y devoluciones";
  const description =
    "Información sobre envíos y devoluciones de Epikas. Consulta por WhatsApp los datos que aún están pendientes de confirmar.";
  const url = `${SITE_URL}/envios-y-devoluciones`;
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

export default function EnviosYDevolucionesPage() {
  return (
    <div className="container section">
      <h1>Envíos y devoluciones</h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
        Esta página está en preparación. Los datos que todavía no han sido confirmados por el taller
        aparecen marcados como <strong>[TODO: confirmar]</strong>. No publicamos plazos ni
        condiciones de devolución sin verificar.
      </p>

      <section
        className="section"
        aria-labelledby="envios-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="envios-titulo">Envíos</h2>
        <ul style={{ color: "var(--muted)", lineHeight: 1.8 }}>
          <li>
            Para conocer envíos y plazos, escríbenos por WhatsApp. No publicamos plazos de entrega
            estimados.
          </li>
          <li>Zonas a las que enviamos: [TODO: confirmar].</li>
          <li>Costo de envío: [TODO: confirmar].</li>
          <li>Empresa o método de envío: [TODO: confirmar].</li>
          <li>Forma de cálculo del costo según ubicación: [TODO: confirmar].</li>
        </ul>
      </section>

      <section
        className="section"
        aria-labelledby="devoluciones-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="devoluciones-titulo">Devoluciones</h2>
        <ul style={{ color: "var(--muted)", lineHeight: 1.8 }}>
          <li>Plazo para solicitar una devolución: [TODO: confirmar].</li>
          <li>Condiciones de devolución o cambio: [TODO: confirmar].</li>
          <li>Piezas personalizadas o por encargo: [TODO: confirmar].</li>
          <li>Procedimiento para solicitar una devolución: [TODO: confirmar].</li>
          <li>Reembolso o cambio por otra pieza: [TODO: confirmar].</li>
        </ul>
      </section>

      <section
        className="section"
        style={{ background: "var(--wine-950)", color: "var(--ivory)" }}
        aria-labelledby="consultar-titulo"
      >
        <h2 id="consultar-titulo" style={{ color: "var(--ivory)" }}>
          Consulta directa
        </h2>
        <p style={{ color: "rgba(253, 251, 247, 0.85)" }}>
          Mientras completamos esta información, puedes escribirnos para preguntar por una pieza
          concreta.
        </p>
        <div className="cta-row">
          <WhatsAppCTA
            texto="Hola Epikas, quisiera consultar envíos y plazos de una pieza."
            etiqueta="Consultar por WhatsApp"
          />
          <Link
            href="/preguntas-frecuentes"
            className="btn"
            style={{ borderColor: "rgba(253, 251, 247, 0.5)", color: "var(--ivory)" }}
          >
            Ver preguntas frecuentes
          </Link>
        </div>
      </section>
    </div>
  );
}
