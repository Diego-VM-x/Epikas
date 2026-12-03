import { useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Catalogo from "./Catalogo";
import { useProductos } from "../hooks/useProductos";
import { getProductosLocales, slugDe } from "../lib/catalogo";
import type { Categoria, Producto } from "../types";

/** Página de catálogo navegable: /catalogo?categoria=...&q=... */
export default function CatalogoPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { productos: remotos } = useProductos();

  const productos = remotos.length ? remotos : getProductosLocales();
  const categoria = (params.get("categoria") || "todos") as Categoria | "todos";
  const busqueda = params.get("q") || "";

  const productosPorCategoria = useMemo(() => {
    if (categoria === "todos") return productos;
    return productos.filter((p) => p.categoria === categoria);
  }, [productos, categoria]);

  function actualizarParams(clave: string, valor: string) {
    const nuevos = new URLSearchParams(params);
    if (valor && valor !== "todos") nuevos.set(clave, valor);
    else nuevos.delete(clave);
    setParams(nuevos, { replace: true });
  }

  return (
    <div className="min-h-screen bg-marfil-50">
      <header className="sticky top-0 z-40 border-b border-oro-400/25 bg-vino-900/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1760px] items-center justify-between gap-4 px-4 sm:px-6">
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

      <nav aria-label="Migas de pan" className="mx-auto max-w-[1760px] px-4 py-3 text-xs sm:px-6">
        <Link to="/" className="text-oro-700 hover:underline">
          Inicio
        </Link>
        <span aria-hidden="true" className="mx-2 text-stone-400">
          /
        </span>
        <span className="text-stone-600">Catálogo</span>
      </nav>

      <main>
        <Catalogo
          productos={productosPorCategoria}
          categoria={categoria}
          onCategoria={(c) => actualizarParams("categoria", c)}
          busqueda={busqueda}
          onBusqueda={(q) => actualizarParams("q", q)}
          onVer={(p: Producto) => navigate(`/catalogo/${slugDe(p)}`)}
          esAdmin={false}
          onEditar={() => undefined}
          onEliminar={() => undefined}
          favoritos={[]}
          onToggleFavorito={() => undefined}
          esFavorito={() => false}
        />
      </main>

      <footer className="border-t border-oro-400/20 bg-vino-950 px-4 py-10 text-center text-xs text-marfil-100/60">
        <p>Epikas · Bisutería artesanal católica</p>
        <Link to="/" className="mt-2 inline-block text-oro-300 hover:underline">
          Volver al inicio
        </Link>
      </footer>
    </div>
  );
}
