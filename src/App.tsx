import { lazy, Suspense, useState, useEffect, useMemo } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { CurrencyProvider } from "./contexts/CurrencyContext";
import DetalleModal from "./components/DetalleModal";
import FavoritosModal from "./components/FavoritosModal";
import Footer from "./components/Footer";
import Header from "./components/Header";
import AuthModal from "./components/AuthModal";
import SchemaMarkup from "./components/SchemaMarkup";
import PageMeta from "./components/PageMeta";
import ScrollProgress from "./components/ScrollProgress";
import Toast, { type AvisoToast } from "./components/Toast";
import EpikasDynamicPage from "./components/EpikasDynamicPage";
import CatalogoPage from "./components/CatalogoPage";
import ProductoPage from "./components/ProductoPage";
import { useProductos } from "./hooks/useProductos";
import { useFavoritosSupabase } from "./hooks/useFavoritosSupabase";
import { useCartSupabase } from "./hooks/useCartSupabase";
import { useEpikasTheme } from "./hooks/useEpikasTheme";
import { usePageSections } from "./hooks/usePageSections";
import type { Categoria, Producto } from "./types";
import { enlaceWhatsApp } from "./types";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./lib/config";
import { getProductosLocales } from "./lib/catalogo";
import { mensajeAsesor } from "./lib/whatsappMensajes";
import { trackEvent } from "./lib/analytics";
import { IconoWhatsApp } from "./components/icons";

const AdminPanel = lazy(() => import("./components/AdminPanel"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const PoliticaPrivacidad = lazy(() => import("./pages/PoliticaPrivacidad"));
const TerminosCondiciones = lazy(() => import("./pages/TerminosCondiciones"));
import CarritoModal from "./components/CarritoModal";

const META_POR_DEFECTO = {
  titulo: SITE_NAME,
  descripcion: SITE_DESCRIPTION,
  canonical: `${SITE_URL}/`,
};

export interface OpcionesMetaRuta {
  slugRuta?: string | null;
  /** Slug cuando la ficha vive en /catalogo/:slug (canonico real de la tienda). */
  slugCatalogo?: string | null;
  rutaLegal?: "privacidad" | "terminos" | null;
  producto?: Producto | null;
}

/**
 * Aplica título, descripción, canonical y metadatos sociales de la ruta activa.
 * Se exporta para poder verificarlo sin montar toda la aplicación. Devuelve
 * una función que restaura los valores sensibles por defecto.
 */
export function aplicarMetaRuta({
  slugRuta = null,
  slugCatalogo = null,
  rutaLegal = null,
  producto = null,
}: OpcionesMetaRuta): () => void {
  const productoDeRuta = slugRuta || slugCatalogo ? producto : null;
  const titulo = productoDeRuta ? `${productoDeRuta.nombre} | Epikas` : META_POR_DEFECTO.titulo;
  const descripcion = productoDeRuta?.descripcion?.slice(0, 160) || META_POR_DEFECTO.descripcion;
  const canonical = slugCatalogo
    ? `${SITE_URL}/catalogo/${slugCatalogo}`
    : slugRuta
      ? `${SITE_URL}/producto/${slugRuta}`
      : rutaLegal
        ? `${SITE_URL}/${rutaLegal}`
        : `${SITE_URL}/`;

  const establecerMeta = (selector: string, atributo: "name" | "property", valor: string) => {
    let elemento = document.querySelector<HTMLMetaElement>(selector);
    if (!elemento) {
      elemento = document.createElement("meta");
      elemento.setAttribute(atributo, selector.replace(/^meta\[(?:name|property)="|"\]$/g, ""));
      document.head.appendChild(elemento);
    }
    elemento.setAttribute("content", valor);
  };

  const aplicar = (tituloAplicado: string, desc: string, url: string) => {
    document.title = tituloAplicado;
    establecerMeta('meta[name="description"]', "name", desc);
    establecerMeta('meta[property="og:title"]', "property", tituloAplicado);
    establecerMeta('meta[property="og:description"]', "property", desc);
    establecerMeta('meta[property="og:url"]', "property", url);
    establecerMeta('meta[name="twitter:title"]', "name", tituloAplicado);
    establecerMeta('meta[name="twitter:description"]', "name", desc);
    establecerMeta('meta[name="twitter:card"]', "name", "summary");

    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;
  };

  aplicar(titulo, descripcion, canonical);

  return () => {
    aplicar(META_POR_DEFECTO.titulo, META_POR_DEFECTO.descripcion, META_POR_DEFECTO.canonical);
  };
}

function AppContent() {
  const { user, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    productos,
    loading: loadingProductos,
    error: errorProductos,
    agregarProducto,
    actualizarProducto,
    eliminarProducto,
    refetch,
  } = useProductos();
  const { favoritos, toggle: toggleFavorito, esFavorito } = useFavoritosSupabase();
  useCartSupabase();
  useEpikasTheme();
  const { sections, toggleSection, reorderSections, updateSectionConfig } = usePageSections();
  // La home y /catalogo deben mostrar lo mismo: si Firestore está vacío,
  // ambas usan el catálogo local de ejemplo.
  const productosVisibles = useMemo(
    () => (productos.length ? productos : getProductosLocales()),
    [productos],
  );

  const [categoria, setCategoria] = useState<Categoria | "todos">("todos");
  const [busqueda, setBusqueda] = useState("");
  const [detalle, setDetalle] = useState<Producto | null>(null);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [editando, setEditando] = useState<Producto | null>(null);
  const [aviso, setAviso] = useState<AvisoToast | null>(null);
  const [authModalAbierto, setAuthModalAbierto] = useState(false);
  const [favoritosModalAbierto, setFavoritosModalAbierto] = useState(false);
  const [carritoModalAbierto, setCarritoModalAbierto] = useState(false);
  const [paginaLegal, setPaginaLegal] = useState<"privacidad" | "terminos" | null>(null);

  // Rutas reales para producto y páginas legales (mejora de indexación).
  const slugRuta = location.pathname.startsWith("/producto/")
    ? decodeURIComponent(location.pathname.split("/")[2] || "")
    : null;
  // /catalogo y /catalogo/:slug comparten la misma plantilla (cabecera y pie únicos).
  const esRutaCatalogo = location.pathname === "/catalogo";
  const slugCatalogo = location.pathname.startsWith("/catalogo/")
    ? decodeURIComponent(location.pathname.split("/")[2] || "")
    : null;
  const rutaLegal =
    location.pathname === "/privacidad"
      ? "privacidad"
      : location.pathname === "/terminos"
        ? "terminos"
        : null;

  useEffect(() => {
    const slugActivo = slugRuta || slugCatalogo;
    if (!slugActivo) {
      setDetalle(null);
      return;
    }
    if (!loadingProductos) {
      const encontrado = productosVisibles.find((p) => (p.slug || p.id) === slugActivo);
      if (encontrado) setDetalle(encontrado);
    }
  }, [slugRuta, slugCatalogo, productosVisibles, loadingProductos]);

  useEffect(() => {
    setPaginaLegal(rutaLegal);
  }, [rutaLegal]);

  useEffect(
    () =>
      aplicarMetaRuta({
        slugRuta,
        slugCatalogo,
        rutaLegal,
        producto: slugRuta || slugCatalogo ? detalle : null,
      }),
    [slugRuta, slugCatalogo, rutaLegal, detalle],
  );

  const metaTitulo = slugRuta && detalle ? detalle.nombre : undefined;
  const metaDescripcion = slugRuta && detalle ? detalle.descripcion?.slice(0, 160) : undefined;
  const metaPath = slugCatalogo
    ? `/catalogo/${slugCatalogo}`
    : slugRuta
      ? `/producto/${slugRuta}`
      : rutaLegal
        ? `/${rutaLegal}`
        : "/";

  const notificar = (texto: string) => setAviso({ id: Date.now(), texto });

  const irA = (id: string) => {
    if (id === "catalogo") {
      if (!esRutaCatalogo) {
        navigate("/catalogo");
        return;
      }
      document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (location.pathname !== "/") {
      navigate(`/#${id}`);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Llegadas a /#seccion desde otras vistas: desplazar cuando ya montó la home.
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const temporizador = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(temporizador);
  }, [location.hash]);

  async function manejarLogout() {
    await signOut();
    notificar("Sesión cerrada");
  }

  async function guardarProducto(p: Producto) {
    try {
      if (!p.id) {
        await agregarProducto(p);
      } else {
        await actualizarProducto(p.id, p);
      }
      await refetch();
      notificar("Pieza guardada");
    } catch {
      notificar("Error al guardar");
    }
  }

  async function manejarEliminarProducto(id: string) {
    try {
      await eliminarProducto(id);
      await refetch();
      notificar("Pieza eliminada");
    } catch {
      notificar("Error al eliminar");
    }
  }

  function editarDesdeTarjeta(p: Producto) {
    if (!isAdmin) {
      setAuthModalAbierto(true);
      return;
    }
    setEditando(p);
    setPanelAbierto(true);
  }

  function handleToggleFavorito(productoId: string) {
    if (!user) {
      setAuthModalAbierto(true);
      return;
    }
    toggleFavorito(productoId);
  }

  function handleAdminClick() {
    if (!user) {
      setAuthModalAbierto(true);
      return;
    }
    if (!isAdmin) {
      notificar("Solo administradores pueden acceder al panel");
      return;
    }
    setPanelAbierto(true);
  }

  function handleFavoritosClick() {
    if (!user) {
      setAuthModalAbierto(true);
      return;
    }
    setFavoritosModalAbierto(true);
  }

  function handleCarritoClick() {
    setCarritoModalAbierto(true);
  }

  return (
    <div className="relative min-h-screen">
      <div className="ruido pointer-events-none fixed inset-0 z-[95]" aria-hidden="true" />

      <PageMeta title={metaTitulo} description={metaDescripcion} path={metaPath} />
      <SchemaMarkup productos={productos} productoActual={slugRuta ? detalle : null} />
      <ScrollProgress />

      <Header
        user={user}
        esAdmin={isAdmin}
        onAdmin={handleAdminClick}
        irA={irA}
        favoritos={favoritos}
        onToggleFavorito={handleToggleFavorito}
        onAuthClick={() => setAuthModalAbierto(true)}
        onLogout={manejarLogout}
        onFavoritosClick={handleFavoritosClick}
        onCarritoClick={handleCarritoClick}
      />

      <main>
        {errorProductos && (
          <p role="alert" className="mx-auto max-w-3xl px-4 py-3 text-center text-sm text-vino-700">
            No pudimos cargar el catálogo en este momento. Intenta recargar la página.
          </p>
        )}
        {slugCatalogo ? (
          <ProductoPage conChrome={false} />
        ) : esRutaCatalogo ? (
          <CatalogoPage conChrome={false} />
        ) : (
          <EpikasDynamicPage
            sections={sections}
            onExplorar={() => navigate("/catalogo")}
            onVerCatalogo={(c) =>
              navigate(c && c !== "todos" ? `/catalogo?categoria=${c}` : "/catalogo")
            }
            esAdmin={isAdmin}
            productos={productosVisibles}
            categoria={categoria}
            onCategoria={setCategoria}
            busqueda={busqueda}
            onBusqueda={setBusqueda}
            onVer={setDetalle}
            onEditar={editarDesdeTarjeta}
            onEliminar={manejarEliminarProducto}
            favoritos={favoritos}
            onToggleFavorito={handleToggleFavorito}
            esFavorito={esFavorito}
            irA={irA}
          />
        )}
      </main>

      <Footer
        esAdmin={isAdmin}
        onCategoria={(c) => navigate(`/catalogo?categoria=${c}`)}
        onAdmin={handleAdminClick}
        onVerLegal={(pagina) => navigate(`/${pagina}`)}
      />

      <DetalleModal
        producto={detalle}
        onClose={() => {
          setDetalle(null);
          if (slugRuta) navigate("/", { replace: true });
        }}
        onAuthClick={() => setAuthModalAbierto(true)}
      />

      <Suspense fallback={null}>
        <AdminPanel
          abierto={panelAbierto}
          esAdmin={isAdmin}
          productos={productos}
          editando={editando}
          onClose={() => {
            setPanelAbierto(false);
            setEditando(null);
          }}
          onLogout={manejarLogout}
          onSave={guardarProducto}
          onDelete={manejarEliminarProducto}
          onEditandoListo={() => setEditando(null)}
          sections={sections}
          onSectionToggle={toggleSection}
          onSectionReorder={reorderSections}
          onSectionUpdateConfig={updateSectionConfig}
        />
      </Suspense>

      <AuthModal abierto={authModalAbierto} onClose={() => setAuthModalAbierto(false)} />

      <FavoritosModal
        abierto={favoritosModalAbierto}
        productos={productosVisibles}
        favoritos={favoritos}
        esFavorito={esFavorito}
        onToggle={handleToggleFavorito}
        onVerDetalle={setDetalle}
        onClose={() => setFavoritosModalAbierto(false)}
      />

      <CarritoModal abierto={carritoModalAbierto} onClose={() => setCarritoModalAbierto(false)} />

      <Suspense fallback={null}>
        {paginaLegal === "privacidad" && (
          <PoliticaPrivacidad onClose={() => navigate("/", { replace: Boolean(rutaLegal) })} />
        )}
        {paginaLegal === "terminos" && (
          <TerminosCondiciones onClose={() => navigate("/", { replace: Boolean(rutaLegal) })} />
        )}
      </Suspense>

      {/* WhatsApp siempre a un toque: burbuja fija en toda la tienda. */}
      <a
        href={enlaceWhatsApp(mensajeAsesor())}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("WhatsApp flotante")}
        aria-label="Escríbenos por WhatsApp"
        title="Escríbenos por WhatsApp"
        className="control-suave foco-oro fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-xl shadow-emerald-900/40 ring-1 ring-emerald-300/50 transition hover:-translate-y-0.5 hover:bg-emerald-800 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:bottom-6 sm:right-6"
      >
        <IconoWhatsApp className="h-6 w-6" />
      </a>

      <Toast aviso={aviso} />
    </div>
  );
}

export default function App() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<AppContent />} />
            <Route path="/producto/:slug" element={<AppContent />} />
            <Route path="/privacidad" element={<AppContent />} />
            <Route path="/terminos" element={<AppContent />} />
            <Route path="/catalogo" element={<AppContent />} />
            <Route path="/catalogo/:slug" element={<AppContent />} />
            <Route
              path="/admin"
              element={
                <Suspense fallback={null}>
                  <AdminPage />
                </Suspense>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </CartProvider>
    </CurrencyProvider>
  );
}
