import Link from "next/link";
import { CATEGORIAS_WEB } from "@/lib/productos";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-col">
          <p className="footer-brand">Epikas</p>
          <p>Bisutería artesanal católica hecha a mano con piedras naturales y acero inoxidable.</p>
        </div>

        <div className="footer-col">
          <h2 className="footer-title">Categorías</h2>
          <ul className="footer-links">
            {CATEGORIAS_WEB.map((categoria) => (
              <li key={categoria.id}>
                <Link href={`/${categoria.id}`}>{categoria.nombre}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-title">Información</h2>
          <ul className="footer-links">
            <li>
              <Link href="/tienda">Tienda</Link>
            </li>
            <li>
              <Link href="/sobre-epikas">Sobre Epikas</Link>
            </li>
            <li>
              <Link href="/preguntas-frecuentes">Preguntas frecuentes</Link>
            </li>
            <li>
              <Link href="/envios-y-devoluciones">Envíos y devoluciones</Link>
            </li>
            <li>
              <Link href="/contacto">Contacto</Link>
            </li>
            <li>
              <Link href="/admin">Panel de administración</Link>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2 className="footer-title">Legal</h2>
          <ul className="footer-links">
            <li>
              <Link href="/privacidad">Privacidad</Link>
            </li>
            <li>
              <Link href="/terminos">Términos</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} Epikas. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
