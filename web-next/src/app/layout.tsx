import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { organizationSchema, websiteSchema, SITE_URL } from "@/lib/schema";

const DESCRIPCION =
  "Bisutería artesanal católica hecha a mano con piedras naturales y acero inoxidable. Piezas sencillas para el día a día.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Epikas · Bisutería Artesanal Católica",
    template: "%s | Epikas",
  },
  description: DESCRIPCION,
  openGraph: {
    type: "website",
    locale: "es_VE",
    url: "/",
    siteName: "Epikas",
    title: "Epikas · Bisutería Artesanal Católica",
    description: DESCRIPCION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Epikas · Bisutería Artesanal Católica",
    description: DESCRIPCION,
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#14050B",
};

/** Inserta JSON-LD de forma segura (escape de "<" para evitar inyección). */
function JsonLd({ data }: { data: Record<string, unknown> }) {
  const contenido = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: contenido }} />;
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es-VE">
      <body>
        <a className="skip-link" href="#contenido">
          Saltar al contenido
        </a>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [organizationSchema(), websiteSchema()],
          }}
        />
        <SiteHeader />
        <main id="contenido" className="main-content">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
