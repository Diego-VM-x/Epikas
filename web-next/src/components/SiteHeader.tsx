"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import WhatsAppCTA from "./WhatsAppCTA";

const NAVEGACION = [
  { href: "/", etiqueta: "Inicio" },
  { href: "/tienda", etiqueta: "Tienda" },
  { href: "/sobre-epikas", etiqueta: "Sobre Epikas" },
  { href: "/preguntas-frecuentes", etiqueta: "Preguntas frecuentes" },
  { href: "/contacto", etiqueta: "Contacto" },
];

export default function SiteHeader() {
  const pathname = usePathname() ?? "/";

  function esActivo(href: string): boolean {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="Epikas, ir al inicio">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M12 2.5 14.4 9.6 21.5 12l-7.1 2.4L12 21.5 9.6 14.4 2.5 12l7.1-2.4L12 2.5Z" />
          </svg>
          <span>Epikas</span>
        </Link>

        <nav className="site-nav" aria-label="Navegación principal">
          <ul>
            {NAVEGACION.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="nav-link"
                  aria-current={esActivo(item.href) ? "page" : undefined}
                >
                  {item.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <WhatsAppCTA
            texto="Hola, quiero información sobre la bisutería artesanal de Epikas."
            etiqueta="Consultar por WhatsApp"
            className="whatsapp-cta--header"
          />
        </div>
      </div>
    </header>
  );
}
