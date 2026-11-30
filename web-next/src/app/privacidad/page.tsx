import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  const title = "Política de privacidad";
  const description =
    "Información sobre el tratamiento de datos personales en Epikas. Los datos legales pendientes están marcados para su confirmación.";
  const url = `${SITE_URL}/privacidad`;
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

export default function PrivacidadPage() {
  return (
    <div className="container section">
      <h1>Política de privacidad</h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
        En Epikas usamos los datos que nos compartes únicamente para responder tus consultas y
        coordinar lo que hayas acordado con el taller. Esta página es un resumen; los datos
        pendientes de validación aparecen marcados como <strong>[TODO: confirmar]</strong>.
      </p>

      <section className="section" aria-labelledby="datos-titulo" style={{ paddingBottom: "1rem" }}>
        <h2 id="datos-titulo">Qué datos recopilamos</h2>
        <ul style={{ color: "var(--muted)", lineHeight: 1.8 }}>
          <li>Los datos que nos envías al escribirnos por WhatsApp: [TODO: confirmar].</li>
          <li>
            Datos de contacto y envío que acordes directamente con el taller: [TODO: confirmar].
          </li>
          <li>Datos de navegación o analítica: [TODO: confirmar].</li>
        </ul>
      </section>

      <section className="section" aria-labelledby="uso-titulo" style={{ paddingBottom: "1rem" }}>
        <h2 id="uso-titulo">Cómo usamos tus datos</h2>
        <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
          Usamos la información para responder consultas y coordinar pedidos. No vendemos datos
          personales. Finalidad adicional, bases legales y conservación: [TODO: confirmar].
        </p>
      </section>

      <section className="section" aria-labelledby="derechos-titulo" style={{ paddingBottom: 0 }}>
        <h2 id="derechos-titulo">Tus derechos y contacto</h2>
        <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
          Puedes pedirnos acceso, corrección o eliminación de tus datos escribiéndonos por WhatsApp.
          El procedimiento y los plazos de respuesta: [TODO: confirmar]. Responsable del tratamiento
          y datos registrales: [TODO: confirmar].
        </p>
        <div className="cta-row">
          <Link href="/contacto" className="btn" style={{ borderColor: "var(--stone)" }}>
            Ir a contacto
          </Link>
        </div>
      </section>
    </div>
  );
}
