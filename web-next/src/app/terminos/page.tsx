import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  const title = "Términos y condiciones";
  const description =
    "Términos de uso de la tienda de Epikas. Los datos legales y comerciales pendientes están marcados para su confirmación.";
  const url = `${SITE_URL}/terminos`;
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

export default function TerminosPage() {
  return (
    <div className="container section">
      <h1>Términos y condiciones</h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
        Estos términos explican cómo funciona la tienda de Epikas. Son un resumen provisional: los
        puntos que necesitan validación legal aparecen marcados como{" "}
        <strong>[TODO: confirmar]</strong>. No ofrecemos garantías que no hayamos confirmado.
      </p>

      <section
        className="section"
        aria-labelledby="productos-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="productos-titulo">Productos y precios</h2>
        <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
          Publicamos bisutería artesanal hecha con piedras naturales y acero inoxidable. Los precios
          mostrados son los publicados en el catálogo y la disponibilidad se confirma al
          escribirnos. Moneda y vigencia de precios: [TODO: confirmar].
        </p>
      </section>

      <section
        className="section"
        aria-labelledby="compras-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="compras-titulo">Consultas y pedidos</h2>
        <ul style={{ color: "var(--muted)", lineHeight: 1.8 }}>
          <li>Forma de confirmar un pedido: [TODO: confirmar].</li>
          <li>Medios de pago aceptados: [TODO: confirmar].</li>
          <li>Condiciones de entrega: [TODO: confirmar].</li>
          <li>Devoluciones y cambios: [TODO: confirmar].</li>
        </ul>
        <p style={{ color: "var(--muted)", fontSize: "0.92rem" }}>
          Para conocer envíos y plazos, escríbenos por WhatsApp.
        </p>
      </section>

      <section
        className="section"
        aria-labelledby="responsabilidad-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="responsabilidad-titulo">Responsabilidad</h2>
        <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
          Las piezas son artesanales y pueden presentar variaciones propias del trabajo a mano. No
          atribuimos propiedades espirituales ni medicinales a los materiales. Limitación de
          responsabilidad y ley aplicable: [TODO: confirmar].
        </p>
      </section>

      <section className="section" aria-labelledby="privacidad-titulo" style={{ paddingBottom: 0 }}>
        <h2 id="privacidad-titulo" style={{ fontSize: "1.15rem" }}>
          Privacidad
        </h2>
        <p style={{ color: "var(--muted)" }}>
          Consulta la{" "}
          <Link href="/privacidad" style={{ fontWeight: 600 }}>
            política de privacidad
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
