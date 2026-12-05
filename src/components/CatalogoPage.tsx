import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Catalogo from "./Catalogo";
import Footer from "./Footer";
import { useProductos } from "../hooks/useProductos";
import { getProductosLocales, slugDe } from "../lib/catalogo";
import { CATEGORIAS, OCASIONES, type Categoria, type Ocasion, type Producto } from "../types";
import { OPCIONES_ORDEN, type TipoOrden } from "../lib/utils";

/**
 * Página de catálogo navegable: /catalogo?categoria=...&q=...
 * `conChrome=false` la incrusta bajo la cabecera y el pie compartidos de la app.
 */
export default function CatalogoPage({ conChrome = true }: { conChrome?: boolean }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { productos: remotos } = useProductos();

  const productos = remotos.length ? remotos : getProductosLocales();
  const categoriaParam = params.get("categoria") || "todos";
  const busqueda = params.get("q") || "";
  const ordenParam = params.get("orden") || "";
  const orden: TipoOrden = OPCIONES_ORDEN.some((o) => o.id === ordenParam)
    ? (ordenParam as TipoOrden)
    : "nuevos";

  // `categoria` acepta tanto tipos de pieza (rosarios, medallas...) como
  // ocasiones (bautizo, comunion, boda) para que las URLs del plan funcionen.
  const esCategoria = CATEGORIAS.some((c) => c.id === categoriaParam);
  const ocasionActiva = OCASIONES.find((o) => o.id === categoriaParam)?.id ?? null;
  const categoria: Categoria | "todos" = esCategoria ? (categoriaParam as Categoria) : "todos";

  const productosPorCategoria = useMemo(() => {
    if (ocasionActiva) {
      return productos.filter((p) => (p.ocasion ?? []).includes(ocasionActiva as Ocasion));
    }
    if (categoria === "todos") return productos;
    return productos.filter((p) => p.categoria === categoria);
  }, [productos, categoria, ocasionActiva]);

  function actualizarParams(clave: string, valor: string) {
    const nuevos = new URLSearchParams(params);
    if (valor && valor !== "todos") nuevos.set(clave, valor);
    else nuevos.delete(clave);
    setParams(nuevos, { replace: true });
  }

  return (
    <div
      className={`min-h-screen bg-marfil-50 ${conChrome ? "" : "pt-16 sm:pt-20 lg:pt-[5.5rem]"}`}
    >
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
              <Link className="foco-oro text-marfil-100 hover:text-oro-300" to="/">
                Inicio
              </Link>
              <Link className="foco-oro text-oro-300" to="/catalogo" aria-current="page">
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
        <span className="text-stone-600">Catálogo</span>
      </nav>

      {ocasionActiva && (
        <div className="mx-auto flex w-full max-w-[1240px] items-center gap-2 px-5 pt-4 text-xs sm:px-8 lg:px-10">
          <span className="rounded-full bg-vino-900 px-3 py-1 font-semibold text-white">
            Ocasión: {OCASIONES.find((o) => o.id === ocasionActiva)?.label}
          </span>
          <button
            type="button"
            onClick={() => actualizarParams("categoria", "")}
            className="foco-oro rounded-full border border-stone-300 px-3 py-1 text-stone-600 hover:bg-stone-100"
          >
            Quitar filtro
          </button>
        </div>
      )}

      <main>
        <Catalogo
          productos={productosPorCategoria}
          categoria={categoria}
          onCategoria={(c) => actualizarParams("categoria", c)}
          busqueda={busqueda}
          onBusqueda={(q) => actualizarParams("q", q)}
          ordenInicial={orden}
          onOrden={(o) => actualizarParams("orden", o)}
          onVer={(p: Producto) => navigate(`/catalogo/${slugDe(p)}`)}
          esAdmin={false}
          onEditar={() => undefined}
          onEliminar={() => undefined}
          favoritos={[]}
          onToggleFavorito={() => undefined}
          esFavorito={() => false}
        />
      </main>

      {conChrome && (
        <Footer
          esAdmin={false}
          onCategoria={(c) => navigate(`/catalogo?categoria=${c}`)}
          onAdmin={() => navigate("/admin")}
          onVerLegal={(pagina) => navigate(`/${pagina}`)}
        />
      )}
    </div>
  );
}
