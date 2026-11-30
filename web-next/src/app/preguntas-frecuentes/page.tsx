import type { Metadata } from "next";
import Link from "next/link";
import WhatsAppCTA from "../../components/WhatsAppCTA";

const SITE_URL = (process.env.VITE_SITE_URL ?? "https://epikas.vercel.app").replace(/\/$/, "");

export async function generateMetadata(): Promise<Metadata> {
  const title = "Preguntas frecuentes";
  const description =
    "Respuestas sobre materiales, cuidado general, disponibilidad y envíos de la bisutería artesanal Epikas.";
  const url = `${SITE_URL}/preguntas-frecuentes`;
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

/** Solo preguntas cuyas respuestas están confirmadas en el brief de marca. */
const FAQ_CONFIRMADA = [
  {
    pregunta: "¿De qué materiales son las piezas de Epikas?",
    respuesta:
      "Nuestras piezas son de bisutería artesanal: están hechas con piedras naturales y acero inoxidable. No trabajamos oro, plata ni piedras preciosas.",
  },
  {
    pregunta: "¿Cómo cuido una pieza de bisutería artesanal?",
    respuesta:
      "Como cuidado general, te recomendamos evitar el contacto con agua, perfumes y productos químicos, y guardar la pieza en un lugar seco. Son recomendaciones de cuidado, no una garantía.",
  },
  {
    pregunta: "¿Las piezas del catálogo están disponibles?",
    respuesta:
      "Mostramos las piezas publicadas en el catálogo. La disponibilidad puede variar porque trabajamos en pequeñas cantidades; escríbenos por WhatsApp para confirmar si una pieza está disponible.",
  },
  {
    pregunta: "¿Hacen envíos y cuánto tardan?",
    respuesta:
      "Escríbenos para conocer envíos y plazos. No publicamos plazos de entrega hasta confirmarlos con el taller.",
  },
];

/** Preguntas adicionales en el HTML; se omiten del JSON-LD por no estar confirmadas. */
const FAQ_ADICIONAL = [
  {
    pregunta: "¿Puedo pedir una pieza personalizada?",
    respuesta:
      "Puedes consultarnos por WhatsApp qué encargos personalizados aceptamos en ese momento.",
  },
  {
    pregunta: "¿Cuál es la política de devoluciones?",
    respuesta:
      "Consulta nuestra página de envíos y devoluciones; la información aún está en revisión.",
  },
];

export default function PreguntasFrecuentesPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_CONFIRMADA.map((item) => ({
      "@type": "Question",
      name: item.pregunta,
      acceptedAnswer: { "@type": "Answer", text: item.respuesta },
    })),
  };
  const todas = [...FAQ_CONFIRMADA, ...FAQ_ADICIONAL];

  return (
    <div className="container section">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }}
      />

      <h1>Preguntas frecuentes</h1>
      <p style={{ color: "var(--muted)", maxWidth: "44rem" }}>
        Aquí respondemos las dudas más comunes sobre materiales, cuidado general, disponibilidad y
        envíos de nuestra bisutería artesanal.
      </p>

      <section
        className="section"
        aria-labelledby="respuestas-titulo"
        style={{ paddingBottom: "1rem" }}
      >
        <h2 id="respuestas-titulo">Respuestas</h2>
        <dl style={{ display: "grid", gap: "1rem", margin: "1.5rem 0 0" }}>
          {todas.map((item) => (
            <div
              key={item.pregunta}
              className="card rounded-lg"
              style={{ display: "grid", gap: "0.45rem" }}
            >
              <dt style={{ fontWeight: 700 }}>{item.pregunta}</dt>
              <dd style={{ color: "var(--muted)", margin: 0 }}>{item.respuesta}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        className="section"
        style={{ background: "var(--wine-950)", color: "var(--ivory)" }}
        aria-labelledby="mas-dudas-titulo"
      >
        <h2 id="mas-dudas-titulo" style={{ color: "var(--ivory)" }}>
          ¿Tienes otra duda?
        </h2>
        <p style={{ color: "rgba(253, 251, 247, 0.85)" }}>
          Escríbenos y te respondemos directamente. También puedes leer la información sobre envíos
          y devoluciones.
        </p>
        <div className="cta-row">
          <WhatsAppCTA
            texto="Hola Epikas, tengo una pregunta sobre sus piezas."
            etiqueta="Consultar por WhatsApp"
          />
          <Link
            href="/envios-y-devoluciones"
            className="btn"
            style={{ borderColor: "rgba(253, 251, 247, 0.5)", color: "var(--ivory)" }}
          >
            Envíos y devoluciones
          </Link>
        </div>
      </section>
    </div>
  );
}
