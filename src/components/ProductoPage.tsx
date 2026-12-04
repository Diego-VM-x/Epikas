import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";
import { useProductos } from "../hooks/useProductos";
import { useCart } from "../contexts/CartContext";
import { getProductosLocales, getProductosRelacionados, slugDe } from "../lib/catalogo";
import { urlImagen } from "../lib/galeria";
import { enlaceWhatsApp, formatearPrecio, nombreCategoria } from "../types";
import { mensajeDetalle } from "../lib/whatsappMensajes";
import { SITE_URL } from "../lib/config";
import Footer from "./Footer";
import type { Producto } from "../types";

function Estrellas({ valor }: { valor: number }) {
  return (
    <span
      className="flex items-center gap-0.5"
      role="img"
      aria-label={`${valor.toFixed(1)} de 5 estrellas`}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="h-4 w-4 fill-current text-oro-400"
          aria-hidden="true"
        >
          <path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45l-5.8 3.05 1.1-6.45-4.7-4.6 6.5-.95L12 2.6Z" />
        </svg>
      ))}
    </span>
  );
}

/** Ficha navegable: /catalogo/:slug */
export default function ProductoPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { productos: remotos } = useProductos();
  const { addItem } = useCart();
  const [indice, setIndice] = useState(0);
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const [varianteId, setVarianteId] = useState<string | null>(null);

  const productos = remotos.length ? remotos : getProductosLocales();
  const producto = productos.find((p) => slugDe(p) === slug);
  const imagenes = useMemo(
    () => (producto ? (producto.imagenes?.length ? producto.imagenes : [producto.imagen]) : []),
    [producto],
  );

  useEffect(() => {
    setIndice(0);
    setCantidad(1);
    setAgregado(false);
    setVarianteId(null);
  }, [slug]);

  if (!producto) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-marfil-50 px-4 text-center">
        <h1 className="font-display text-3xl text-vino-900">No encontramos esta pieza</h1>
        <p className="text-sm text-stone-600">Es posible que ya no esté disponible.</p>
        <Link
          to="/catalogo"
          className="foco-oro rounded-full bg-oro-400 px-6 py-3 text-sm font-semibold text-vino-950"
        >
          Ver catálogo
        </Link>
      </main>
    );
  }

  const variante = producto.variantes?.find((v) => v.id === varianteId) ?? null;
  const precioUnitario = producto.precio + (variante?.precio ?? 0);
  const precio = precioUnitario * cantidad;
  const promedio = producto.valoraciones?.length
    ? producto.valoraciones.reduce((s, v) => s + (Number(v.estrellas) || 0), 0) /
      producto.valoraciones.length
    : 0;
  const relacionados = getProductosRelacionados(slug).filter((p) => p.id !== producto.id);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: producto.nombre,
    image: imagenes.map((url) => urlImagen(url)),
    description: producto.descripcion,
    brand: { "@type": "Brand", name: "Epikas" },
    offers: {
      "@type": "Offer",
      price: precioUnitario,
      priceCurrency: "VES",
      availability:
        producto.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${SITE_URL}/catalogo/${slug}`,
    },
  };

  return (
    <div className="min-h-screen bg-marfil-50 pb-24 sm:pb-0">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <header className="sticky top-0 z-40 border-b border-oro-400/25 bg-vino-900/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <Link
            to="/"
            className="foco-oro font-display text-xl uppercase tracking-[0.14em] text-white"
          >
            Epikas
          </Link>
          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-4 text-xs sm:text-sm"
          >
            <Link to="/" className="foco-oro text-marfil-100 hover:text-oro-300">
              Inicio
            </Link>
            <Link to="/catalogo" className="foco-oro text-marfil-100 hover:text-oro-300">
              Catálogo
            </Link>
          </nav>
        </div>
      </header>

      <nav
        aria-label="Migas de pan"
        className="mx-auto w-full max-w-[1240px] px-5 py-3 text-xs sm:px-8 lg:px-10"
      >
        <Link to="/" className="text-oro-700 underline underline-offset-2 hover:text-oro-600">
          Inicio
        </Link>
        <span aria-hidden="true" className="mx-2 text-stone-400">
          /
        </span>
        <Link
          to="/catalogo"
          className="text-oro-700 underline underline-offset-2 hover:text-oro-600"
        >
          Catálogo
        </Link>
        <span aria-hidden="true" className="mx-2 text-stone-400">
          /
        </span>
        <span className="text-stone-600">{producto.nombre}</span>
      </nav>

      <main className="mx-auto w-full max-w-[1240px] px-5 pb-24 sm:px-8 lg:px-10">
        <div className="grid gap-6 md:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] md:gap-10">
          <section aria-label="Galería de imágenes">
            <div className="rounded-lg border border-oro-400/60 bg-white p-1.5">
              <ImagenSegura
                src={urlImagen(imagenes[indice] ?? "")}
                alt={`${producto.nombre} - imagen ${indice + 1}`}
                loading={indice === 0 ? "eager" : "lazy"}
                decoding="async"
                width={600}
                height={750}
                className="aspect-[3/4] h-auto w-full rounded-md object-contain"
                data-testid="imagen-ficha"
              />
            </div>
            {imagenes.length > 1 && (
              <div
                className="mt-3 flex flex-wrap justify-center gap-2"
                data-testid="miniaturas-ficha"
              >
                {imagenes.map((url, i) => (
                  <button
                    key={`${url}-${i}`}
                    type="button"
                    onClick={() => setIndice(i)}
                    aria-label={`Ver imagen ${i + 1} de ${imagenes.length}`}
                    aria-pressed={i === indice}
                    className={`h-14 w-14 overflow-hidden rounded-lg border-2 p-0.5 ${
                      i === indice ? "border-oro-400" : "border-stone-200"
                    }`}
                  >
                    <ImagenSegura
                      src={urlImagen(url)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={56}
                      height={56}
                      className="h-full w-full rounded-md object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section aria-label="Detalles de la pieza" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-fit rounded-full border border-oro-500/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-oro-700">
                {nombreCategoria(producto.categoria)}
              </span>
              {producto.destacado && (
                <span className="w-fit rounded-full bg-oro-400 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-vino-950">
                  Destacado
                </span>
              )}
              {producto.esEjemplo && (
                <span className="w-fit rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600">
                  Ejemplo
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl uppercase leading-tight text-vino-900 sm:text-4xl">
              {producto.nombre}
            </h1>
            <PrecioDual precioUSD={precio} className="text-2xl font-semibold text-vino-900" />
            {promedio > 0 && (
              <div className="flex items-center gap-2">
                <Estrellas valor={promedio} />
                <span className="text-xs text-stone-600">{promedio.toFixed(1)}</span>
              </div>
            )}
            <p className="text-sm leading-relaxed text-stone-600">
              {producto.descripcionCorta || producto.descripcion}
            </p>
            <p className="text-xs font-semibold text-stone-600">
              {(variante?.stock ?? producto.stock) > 0
                ? `${variante?.stock ?? producto.stock} disponibles`
                : "Agotado"}
            </p>

            {producto.variantes && producto.variantes.length > 0 && (
              <fieldset className="rounded-lg border border-stone-200 bg-white p-3">
                <legend className="px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-600">
                  Elige una opción
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {producto.variantes.map((v) => {
                    const activa = (varianteId ?? producto.variantes?.[0]?.id) === v.id;
                    const extra = v.precio ?? 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVarianteId(v.id)}
                        aria-pressed={activa}
                        className={`foco-oro min-h-11 rounded-lg border px-3 text-xs font-semibold transition ${
                          activa
                            ? "border-oro-500 bg-oro-400/15 text-vino-900"
                            : "border-stone-200 text-stone-600 hover:border-oro-400"
                        }`}
                      >
                        {v.nombre}
                        {extra !== 0 && (
                          <span className="ml-1 font-normal text-stone-500">
                            {extra > 0 ? "+" : "−"}
                            {formatearPrecio(Math.abs(extra))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-lg border border-oro-400/50">
                <button
                  type="button"
                  onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                  aria-label="Quitar una pieza"
                  className="h-11 w-11 text-oro-700"
                >
                  −
                </button>
                <span className="w-8 text-center text-sm">{cantidad}</span>
                <button
                  type="button"
                  onClick={() => setCantidad((c) => Math.min(10, c + 1))}
                  aria-label="Agregar una pieza"
                  className="h-11 w-11 text-oro-700"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  for (let i = 0; i < cantidad; i++) addItem(producto);
                  setAgregado(true);
                  window.setTimeout(() => setAgregado(false), 2000);
                }}
                disabled={producto.stock === 0}
                className="foco-oro min-h-11 rounded-full bg-oro-400 px-6 text-sm font-semibold uppercase tracking-wider text-vino-950 disabled:opacity-50"
              >
                {agregado ? "¡Agregado!" : "Añadir al carrito"}
              </button>
              <a
                href={enlaceWhatsApp(
                  mensajeDetalle(producto.nombre, formatearPrecio(precio), cantidad),
                )}
                target="_blank"
                rel="noreferrer"
                className="foco-oro inline-flex min-h-11 items-center rounded-full bg-emerald-700 px-6 text-sm font-semibold uppercase tracking-wider text-white"
              >
                Pedir por WhatsApp
              </a>
            </div>

            <div className="mt-2 space-y-2 border-t border-oro-400/25 pt-4">
              {[
                ["Materiales", producto.materiales || producto.material],
                ["Medidas", producto.medidas || "Consúltanos las medidas exactas por WhatsApp."],
                [
                  "Cuidados",
                  producto.cuidados ||
                    "Limpia con un paño suave y seco. Guarda en un lugar protegido.",
                ],
                [
                  "Entrega y cuidado",
                  producto.envio || "Coordinamos la entrega contigo por WhatsApp.",
                ],
                ...(producto.descripcionLarga
                  ? [["Descripción completa", producto.descripcionLarga] as [string, string]]
                  : []),
              ].map(([titulo, texto]) => (
                <details
                  key={titulo}
                  className="rounded-lg border border-stone-200 bg-white px-4 py-3"
                >
                  <summary className="cursor-pointer text-sm font-semibold text-vino-900">
                    {titulo}
                  </summary>
                  <p className="mt-2 text-sm text-stone-600">{texto}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        {relacionados.length > 0 && (
          <section className="mt-12" aria-label="También te puede gustar">
            <h2 className="mb-4 font-display text-2xl text-vino-900">También te puede gustar</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {relacionados.map((p) => (
                <Link
                  key={p.id}
                  to={`/catalogo/${slugDe(p)}`}
                  className="group rounded-lg border border-oro-400/25 bg-white p-2"
                >
                  <ImagenSegura
                    src={urlImagen(p.imagenes?.[0] ?? p.imagen)}
                    alt={p.nombre}
                    loading="lazy"
                    decoding="async"
                    width={300}
                    height={400}
                    className="aspect-[3/4] w-full rounded-md object-cover transition group-hover:scale-[1.02]"
                  />
                  <p className="mt-2 truncate text-sm font-semibold text-vino-900">{p.nombre}</p>
                  <p className="text-xs text-stone-600">{formatearPrecio(p.precio)}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer
        esAdmin={false}
        onCategoria={(c) => navigate(`/catalogo?categoria=${c}`)}
        onAdmin={() => navigate("/admin")}
        onVerLegal={(pagina) => navigate(`/${pagina}`)}
      />

      <div
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-oro-400/30 bg-white/95 px-4 py-3 backdrop-blur sm:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <span className="text-sm font-semibold text-vino-900">{formatearPrecio(precio)}</span>
        <a
          href={enlaceWhatsApp(mensajeDetalle(producto.nombre, formatearPrecio(precio), cantidad))}
          target="_blank"
          rel="noreferrer"
          className="foco-oro min-h-11 rounded-full bg-oro-400 px-5 text-xs font-bold uppercase text-vino-950"
        >
          Pedir
        </a>
      </div>
    </div>
  );
}
