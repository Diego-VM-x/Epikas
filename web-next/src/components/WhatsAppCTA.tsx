export interface WhatsAppCTAProps {
  texto: string;
  etiqueta?: string;
  className?: string;
}

const WHATSAPP_NUMBER = "584245307377";

export default function WhatsAppCTA({
  texto,
  etiqueta = "Consultar por WhatsApp",
  className = "",
}: WhatsAppCTAProps) {
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;
  const clases = ["btn", "whatsapp-cta", "bg-emerald-700", className].filter(Boolean).join(" ");

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={clases}
      aria-label={`${etiqueta} (abrir WhatsApp)`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.28-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.92Z" />
      </svg>
      <span>{etiqueta}</span>
    </a>
  );
}
