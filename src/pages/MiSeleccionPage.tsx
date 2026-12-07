import { useCart } from "../contexts/CartContext";
import type { Producto } from "../types";
import CarritoPanel from "../components/seleccion/CarritoPanel";
import FavoritosPanel from "../components/seleccion/FavoritosPanel";
import { IconoBolsa, IconoCorazonFill } from "../components/icons";

type Pestana = "favoritos" | "carrito";

export interface MiSeleccionPageProps {
  pestana: Pestana;
  productos: Producto[];
  favoritos: string[];
  esFavorito: (id: string) => boolean;
  onToggleFavorito: (id: string) => void;
  onVerProducto: (p: Producto) => void;
  onNavegar: (tab: Pestana) => void;
  onExplorar: () => void;
}

const BASE_PESTANA =
  "control-suave foco-oro relative inline-flex min-h-12 items-center gap-2 rounded-t-xl border px-4 py-3 text-sm font-semibold transition-colors sm:px-5";
const PESTANA_ACTIVA =
  "-mb-px border-stone-200 border-b-white bg-white text-vino-900 before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full before:bg-oro-400";
const PESTANA_INACTIVA =
  "border-transparent bg-stone-100/80 text-stone-500 hover:bg-stone-100 hover:text-vino-800";

function Contador({ cantidad }: { cantidad: number }) {
  if (cantidad <= 0) return null;
  return (
    <span className="min-w-5 rounded-full bg-oro-400 px-1.5 py-0.5 text-center text-[11px] font-bold leading-none text-vino-950">
      {cantidad}
    </span>
  );
}

/**
 * Vista fusionada de favoritos y carrito. La pestaña activa vive en la URL
 * (?tab=...), así que atrás/adelante y los enlaces directos funcionan.
 */
export default function MiSeleccionPage({
  pestana,
  productos,
  favoritos,
  esFavorito,
  onToggleFavorito,
  onVerProducto,
  onNavegar,
  onExplorar,
}: MiSeleccionPageProps) {
  const {
    items,
    saved,
    addItem,
    removeItem,
    updateQuantity,
    moveToSaved,
    moveToCart,
    deleteSaved,
    totalItems,
  } = useCart();

  // Reconciliar la foto guardada en el carrito con el catálogo vivo: el stock
  // y el precio pueden haber cambiado desde que se agregó la pieza.
  const itemsActualizados = items.map((item) => {
    const vivo = productos.find((p) => p.id === item.producto.id);
    return vivo
      ? { ...item, producto: { ...item.producto, stock: vivo.stock, precio: vivo.precio } }
      : item;
  });

  const favoritosProductos = productos.filter((p) => esFavorito(p.id));
  const totalFavoritos = favoritos.length;

  const cambiar = (tab: Pestana) => {
    if (tab !== pestana) onNavegar(tab);
  };

  const botonPestana = (tab: Pestana, id: string) => {
    const activa = pestana === tab;
    const esFavoritos = tab === "favoritos";
    return (
      <button
        key={id}
        type="button"
        role="tab"
        id={id}
        aria-selected={activa}
        aria-controls={esFavoritos ? "panel-favoritos" : "panel-carrito"}
        onClick={() => cambiar(tab)}
        className={`${BASE_PESTANA} ${activa ? PESTANA_ACTIVA : PESTANA_INACTIVA}`}
      >
        {esFavoritos ? (
          <IconoCorazonFill className="h-4 w-4" />
        ) : (
          <IconoBolsa className="h-4 w-4" />
        )}
        {esFavoritos ? "Favoritos" : "Carrito"}
        <Contador cantidad={esFavoritos ? totalFavoritos : totalItems} />
      </button>
    );
  };

  return (
    <>
      {/* El header es fijo: reservar su altura (4rem/5rem/5.5rem) + aire. */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-40 pt-24 sm:px-6 sm:pt-28 md:pb-14 lg:px-8 lg:pt-32">
        <header className="mb-6 max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-oro-600">
            Mi selección
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-vino-900 sm:text-4xl">
            Lo que elegiste
          </h1>
          <p className="mt-2 text-sm text-stone-600 sm:text-base">
            Tus favoritos y las piezas listas para pedir, en un solo lugar.
          </p>
        </header>

        {/* Pestañas de escritorio, estilo pestaña de navegador. */}
        <div
          role="tablist"
          aria-label="Favoritos y carrito"
          className="hidden items-end gap-1 border-b border-stone-200 md:flex"
        >
          {botonPestana("favoritos", "tab-favoritos")}
          {botonPestana("carrito", "tab-carrito")}
        </div>

        <div
          role="tabpanel"
          id={pestana === "favoritos" ? "panel-favoritos" : "panel-carrito"}
          aria-labelledby={pestana === "favoritos" ? "tab-favoritos" : "tab-carrito"}
          className="rounded-xl border border-stone-200 bg-white p-4 shadow-[0_18px_40px_rgba(20,5,11,0.06)] sm:p-6 md:rounded-t-none md:border-t-0"
        >
          {pestana === "carrito" ? (
            <CarritoPanel
              items={itemsActualizados}
              onUpdateQuantity={updateQuantity}
              onRemove={removeItem}
              onMoveToSaved={moveToSaved}
              onVerProducto={onVerProducto}
              onExplorar={onExplorar}
            />
          ) : (
            <FavoritosPanel
              favoritos={favoritosProductos}
              guardados={saved}
              onToggleFavorito={onToggleFavorito}
              onAgregarAlCarrito={addItem}
              onMoverAlCarrito={moveToCart}
              onEliminarGuardado={deleteSaved}
              onVerProducto={onVerProducto}
              onExplorar={onExplorar}
            />
          )}
        </div>
      </section>

      {/* Barra inferior de móvil: dos destinos, área táctil completa. */}
      <nav
        role="tablist"
        aria-label="Favoritos y carrito"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-lg">
          {(["favoritos", "carrito"] as const).map((tab) => {
            const activa = pestana === tab;
            const esFavoritos = tab === "favoritos";
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                id={`tab-${tab}-movil`}
                aria-selected={activa}
                aria-controls={esFavoritos ? "panel-favoritos" : "panel-carrito"}
                onClick={() => cambiar(tab)}
                className={`foco-oro flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 border-t-2 px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                  activa
                    ? "border-oro-400 bg-oro-400/5 text-vino-900"
                    : "border-transparent text-stone-500"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {esFavoritos ? (
                    <IconoCorazonFill className="h-5 w-5" />
                  ) : (
                    <IconoBolsa className="h-5 w-5" />
                  )}
                  {esFavoritos ? "Favoritos" : "Carrito"}
                  <Contador cantidad={esFavoritos ? totalFavoritos : totalItems} />
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
