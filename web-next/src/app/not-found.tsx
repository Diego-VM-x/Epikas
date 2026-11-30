import Link from "next/link";
import WhatsAppCTA from "@/components/WhatsAppCTA";

export default function NotFound() {
  return (
    <section className="container section">
      <h1>Página no encontrada</h1>
      <p>La página que buscas no existe o ya no está disponible.</p>
      <p>Puedes volver a la tienda para ver las piezas disponibles o escribirnos por WhatsApp.</p>
      <div className="cta-row">
        <Link href="/tienda" className="btn btn-primary">
          Ir a la tienda
        </Link>
        <WhatsAppCTA
          texto="Hola, necesito ayuda para encontrar una pieza de Epikas."
          etiqueta="Consultar por WhatsApp"
        />
      </div>
    </section>
  );
}
