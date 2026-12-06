import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";
import ValoracionesProducto from "./ValoracionesProducto";
import { useProductos } from "../hooks/useProductos";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { slugDe } from "../lib/catalogo";
import { urlImagen, urlImagenOptimizada, srcSetImagen } from "../lib/galeria";
import { incrementarMetrica, incrementarMetricaUsuario } from "../lib/metricas";
import { enlaceWhatsApp, nombreCategoria } from "../types";
import { mensajeDetalle } from "../lib/whatsappMensajes";
import { SITE_URL } from "../lib/config";
import { useCurrency, formatearPrecioMoneda } from "../contexts/CurrencyContext";
import Footer from "./Footer";
import { BotonPrincipal, EnlaceWhatsApp } from "./Botones";
import { IconoBolsa, IconoWhatsApp } from "./icons";

/** Estrellas de la ficha: filled refleja la media real, sin emojis. */
function Estrellas({ valor }: { valor: number }) {
  const llenas = Math.round(valor);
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
          className={`h-4 w-4 ${
            i < llenas ? "fill-current text-oro-400" : "fill-current text-oro-400/25"
          }`}
          aria-hidden="true"
        >
          <path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45l-5.8 3.05 1.1-6.45-4.7-4.6 6.5-.95L12 2.6Z" />
        </svg>
      ))}
    </span>
  );
}

/**
 * Ficha de producto: /catalogo/:slug
 *
 * Estructura por zonas (inspirada en las fichas de producto tipo Amazon):
 * galería a la izquierda, información completa en el centro y caja de compra
 * a la derecha. Toda la información (materiales, medidas, cuidados, entrega y
 * descripción) se muestra ampliada, sin bloques plegados.
 *
 * `conChrome=false` la incrusta bajo la cabecera y el pie compartidos de la app
 * (mismo panel superior en todas las vistas).
 */
export default function ProductoPage({ conChrome = true }: { conChrome?: boolean }) {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { productos: remotos } = useProductos();
  const { addItem } = useCart();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { moneda, tasa } = useCurrency();
  const [indice, setIndice] = useState(0);
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const [varianteId, setVarianteId] = useState<string | null>(null);

  const productos = remotos;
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
    if (producto?.id) {
      void incrementarMetrica(producto.id, "vistas");
      if (uid) void incrementarMetricaUsuario(uid, producto.id, "vistas");
    }
  }, [slug, producto?.id, uid]);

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
  const stock = variante?.stock ?? producto.stock;
  const promedio = producto.valoraciones?.length
    ? producto.valoraciones.reduce((s, v) => s + (Number(v.estrellas) || 0), 0) /
      producto.valoraciones.length
    : 0;
  const relacionados = productos
    .filter((p) => p.id !== producto.id && p.categoria === producto.categoria)
    .slice(0, 4);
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
      priceCurrency: moneda,
      availability:
        producto.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${SITE_URL}/catalogo/${slug}`,
    },
  };

  // Ficha completa: todos los bloques se muestran de entrada, sin plegar.
  const ficha: { titulo: string; texto: string }[] = [
    { titulo: "Materiales", texto: producto.materiales || producto.material },
    {
      titulo: "Medidas",
      texto: producto.medidas || "Consúltanos las medidas exactas por WhatsApp.",
    },
    {
      titulo: "Cuidados",
      texto: producto.cuidados || "Limpia con un paño suave y seco. Guarda en un lugar protegido.",
    },
    {
      titulo: "Entrega y cuidado",
      texto: producto.envio || "Coordinamos la entrega contigo por WhatsApp.",
    },
  ];

  const anadirAlCarrito = () => {
    void incrementarMetrica(producto.id, "enCarrito");
    if (uid) void incrementarMetricaUsuario(uid, producto.id, "enCarrito");
    for (let i = 0; i < cantidad; i++) addItem(producto);
    setAgregado(true);
    window.setTimeout(() => setAgregado(false), 2000);
  };

  return (
    <div
      className={`min-h-screen bg-marfil-50 pb-28 sm:pb-0 ${
        conChrome ? "" : "pt-16 sm:pt-20 lg:pt-[5.5rem]"
      }`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      {conChrome && (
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
      )}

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

      <main className="mx-auto w-full max-w-[1240px] px-5 pb-16 sm:px-8 lg:px-10">
        {/* Tres zonas: galería | información | caja de compra */}
        <div className="ficha-producto grid gap-6 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-8">
          {/* Galería: foto más pequeña para que quepa todo el contenido */}
          <section
            aria-label="Galería de imágenes"
            className="lg:col-start-1 lg:row-start-1 lg:row-span-2 ficha-galeria"
          >
            <div className="relative mx-auto w-full max-w-[320px] rounded-lg border border-oro-400/60 bg-white p-1.5">
              <ImagenSegura
                src={urlImagenOptimizada(imagenes[indice] ?? "", 1000)}
                srcSet={srcSetImagen(imagenes[indice] ?? "")}
                sizes="(max-width: 640px) 100vw, 50vw"
                alt={`${producto.nombre} - imagen ${indice + 1}`}
                loading={indice === 0 ? "eager" : "lazy"}
                decoding="async"
                width={600}
                height={750}
                className="aspect-[3/4] h-auto w-full rounded-md object-contain"
                data-testid="imagen-ficha"
              />
              {imagenes.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setIndice((i) => (i - 1 + imagenes.length) % imagenes.length)}
                    aria-label="Imagen anterior"
                    className="absolute left-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-oro-400/40 bg-vino-950/85 text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5 rotate-180"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndice((i) => (i + 1) % imagenes.length)}
                    aria-label="Imagen siguiente"
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-oro-400/40 bg-vino-950/85 text-oro-300 transition hover:bg-oro-400 hover:text-vino-950"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </>
              )}
            </div>
            {imagenes.length > 1 && (
              <div
                className="mx-auto mt-3 flex w-full max-w-[320px] flex-wrap justify-center gap-2"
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

          {/* Información de la pieza */}
          <section
            aria-label="Detalles de la pieza"
            className="flex flex-col gap-4 lg:col-start-2 lg:row-start-1"
          >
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

            <h1 className="font-display text-2xl uppercase leading-tight text-vino-900 sm:text-3xl lg:text-4xl">
              {producto.nombre}
            </h1>

            {promedio > 0 && (
              <div className="flex items-center gap-2">
                <Estrellas valor={promedio} />
                <span className="text-xs text-stone-600">{promedio.toFixed(1)}</span>
              </div>
            )}

            <PrecioDual precioUSD={precio} className="text-2xl font-semibold text-vino-900" />

            <p className="text-sm leading-relaxed text-stone-600">
              {producto.descripcionCorta || producto.descripcion}
            </p>

            <p className="text-xs font-semibold text-stone-600">
              {stock > 0 ? `${stock} disponibles` : "Agotado"}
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
                            {formatearPrecioMoneda(Math.abs(extra), moneda, tasa)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {/* Ficha completa: toda la información visible, sin bloques plegados */}
            <section aria-labelledby="titulo-ficha" className="mt-2">
              <h2
                id="titulo-ficha"
                className="font-display text-base uppercase tracking-wide text-vino-900"
              >
                Detalles de la pieza
              </h2>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                {ficha.map(({ titulo, texto }) => (
                  <div
                    key={titulo}
                    className="rounded-xl border border-stone-200 bg-white px-4 py-3"
                    data-testid="detalle-ficha"
                  >
                    <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-oro-700">
                      {titulo}
                    </dt>
                    <dd className="mt-1 text-sm leading-relaxed text-stone-700">{texto}</dd>
                  </div>
                ))}
              </dl>

              {producto.descripcionLarga && (
                <div
                  className="mt-3 rounded-xl border border-stone-200 bg-white px-4 py-3"
                  data-testid="descripcion-completa"
                >
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-oro-700">
                    Sobre esta pieza
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-700">
                    {producto.descripcionLarga}
                  </p>
                </div>
              )}
            </section>
          </section>

          {/* Caja de compra */}
          <aside
            aria-label="Comprar esta pieza"
            className="lg:col-start-2 lg:row-start-2 ficha-compra"
          >
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm ficha-compra-inner">
              <PrecioDual
                precioUSD={precio}
                className="text-2xl font-semibold text-vino-900"
                classNamePequeno="text-stone-500"
              />

              <p className="mt-2 text-xs font-semibold text-stone-600">
                {stock > 0 ? `${stock} disponibles` : "Agotado"}
              </p>
              <p className="mt-1 text-xs text-stone-500">Vendido y enviado por Epikas.</p>

              <div className="mt-4">
                <label
                  htmlFor="cantidad-ficha"
                  className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500"
                >
                  Cantidad
                </label>
                <select
                  id="cantidad-ficha"
                  value={cantidad}
                  disabled={stock <= 0}
                  onChange={(e) => setCantidad(Number(e.target.value))}
                  aria-label="Cantidad"
                  className="foco-oro min-h-11 w-full cursor-pointer rounded-xl border border-stone-200 bg-marfil-50 py-2.5 pl-3 pr-3 text-xs font-medium text-stone-700 transition-colors hover:border-oro-400 focus:border-oro-500 focus:ring-1 focus:ring-oro-500 disabled:opacity-50"
                >
                  {Array.from({ length: Math.max(1, stock) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 flex flex-col gap-2.5">
                <BotonPrincipal
                  onClick={anadirAlCarrito}
                  disabled={stock <= 0}
                  ariaLabel="Añadir al carrito"
                  className="w-full"
                >
                  <IconoBolsa className="h-4 w-4 shrink-0" />
                  {agregado ? "¡Agregado!" : "Añadir al carrito"}
                </BotonPrincipal>
                <EnlaceWhatsApp
                  href={enlaceWhatsApp(
                    mensajeDetalle(
                      producto.nombre,
                      formatearPrecioMoneda(precio, moneda, tasa),
                      cantidad,
                    ),
                  )}
                  className="w-full"
                >
                  <IconoWhatsApp className="h-4 w-4 shrink-0" />
                  Pedir por WhatsApp
                </EnlaceWhatsApp>
              </div>

              <ul className="mt-4 space-y-1.5 border-t border-stone-100 pt-4 text-xs text-stone-600">
                <li>Incluye bolsita de tela y una tarjeta con oración.</li>
                <li>{producto.envio || "Coordinamos la entrega contigo por WhatsApp."}</li>
                <li>Ajustes, medidas y encargos especiales se coordinan por WhatsApp.</li>
              </ul>
            </div>
          </aside>
        </div>

        {/* Opiniones de los clientes */}
        <ValoracionesProducto productoId={producto.id} iniciales={producto.valoraciones ?? []} />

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
                    src={urlImagenOptimizada(p.imagenes?.[0] ?? p.imagen, 300)}
                    srcSet={srcSetImagen(p.imagenes?.[0] ?? p.imagen)}
                    sizes="(max-width: 640px) 100vw, 25vw"
                    alt={p.nombre}
                    loading="lazy"
                    decoding="async"
                    width={300}
                    height={400}
                    className="aspect-[3/4] w-full rounded-md object-cover transition group-hover:scale-[1.02]"
                  />
                  <p className="mt-2 truncate text-sm font-semibold text-vino-900">{p.nombre}</p>
                  <p className="text-xs text-stone-600">
                    {formatearPrecioMoneda(p.precio, moneda, tasa)}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {conChrome && (
        <Footer
          esAdmin={false}
          onCategoria={(c) => navigate(`/catalogo?categoria=${c}`)}
          onAdmin={() => navigate("/admin")}
          onVerLegal={(pagina) => navigate(`/${pagina}`)}
        />
      )}

      {/* Barra de compra fija en móvil: precio, carrito y WhatsApp siempre a mano */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-2 border-t border-oro-400/30 bg-white/95 px-4 py-3 backdrop-blur sm:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <span className="text-sm font-semibold text-vino-900">
          {formatearPrecioMoneda(precio, moneda, tasa)}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={anadirAlCarrito}
            disabled={stock <= 0}
            className="foco-oro inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-oro-400 px-4 text-xs font-bold uppercase tracking-[0.12em] text-vino-950 disabled:opacity-50"
          >
            <IconoBolsa className="h-4 w-4" />
            Añadir
          </button>
          <a
            href={enlaceWhatsApp(
              mensajeDetalle(
                producto.nombre,
                formatearPrecioMoneda(precio, moneda, tasa),
                cantidad,
              ),
            )}
            target="_blank"
            rel="noreferrer"
            className="foco-oro inline-flex min-h-11 items-center justify-center rounded-full bg-emerald-700 px-4 text-xs font-bold uppercase tracking-[0.12em] text-white"
          >
            Pedir
          </a>
        </div>
      </div>
    </div>
  );
}
