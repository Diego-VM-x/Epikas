import type { CartItem } from "../../contexts/CartContext";
import type { Producto } from "../../types";
import { enlaceWhatsApp } from "../../types";
import { mensajeCarrito } from "../../lib/whatsappMensajes";
import { urlImagenOptimizada, srcSetImagen } from "../../lib/galeria";
import { useCurrency, formatearPrecioMoneda } from "../../contexts/CurrencyContext";
import { IconoBolsa, IconoExplorar, IconoWhatsApp } from "../icons";
import ImagenSegura from "../ImagenSegura";
import PrecioDual from "../PrecioDual";

interface CarritoPanelProps {
  items: CartItem[];
  onUpdateQuantity: (productoId: string, cantidad: number) => void;
  onRemove: (productoId: string) => void;
  onMoveToSaved: (productoId: string) => void;
  onVerProducto: (producto: Producto) => void;
  onExplorar: () => void;
}

/** Carrito de la vista /mi-seleccion. Componente puro: el estado vive en CartContext. */
export default function CarritoPanel({
  items,
  onUpdateQuantity,
  onRemove,
  onMoveToSaved,
  onVerProducto,
  onExplorar,
}: CarritoPanelProps) {
  const { moneda, tasa } = useCurrency();
  const stockDe = (producto: Producto) => Math.max(0, Number(producto.stock) || 0);
  // Las piezas agotadas se muestran para poder quitarlas, pero no entran al
  // pedido ni al total: el stock puede haber cambiado después de agregarlas.
  const disponibles = items.filter((item) => stockDe(item.producto) > 0);
  const totalUnidades = disponibles.reduce((suma, item) => suma + item.cantidad, 0);
  const totalDisponible = disponibles.reduce(
    (suma, item) => suma + item.producto.precio * item.cantidad,
    0,
  );

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center sm:py-20">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-oro-400/10">
          <IconoBolsa className="h-10 w-10 text-oro-400/60" />
        </div>
        <p className="font-display text-lg font-bold text-vino-900">Tu carrito está vacío</p>
        <p className="mt-2 max-w-[280px] text-sm text-stone-500">
          Agrega piezas del catálogo para comenzar tu pedido.
        </p>
        <button
          type="button"
          onClick={onExplorar}
          className="control-suave foco-oro mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-vino-900 px-8 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-oro-200 hover:bg-vino-800"
        >
          <IconoExplorar className="h-4 w-4" />
          Explorar catálogo
        </button>
      </div>
    );
  }

  const mensajeWhatsApp = mensajeCarrito(
    disponibles.map((i) => ({
      producto: i.producto,
      cantidad: i.cantidad,
      precio: formatearPrecioMoneda(i.producto.precio * i.cantidad, moneda, tasa),
    })),
    formatearPrecioMoneda(totalDisponible, moneda, tasa),
  );

  return (
    <div>
      <ul className="divide-y divide-stone-200">
        {items.map((item, i) => {
          const stock = stockDe(item.producto);
          return (
            <li
              key={item.producto.id}
              className="animar-entrada transicion-suave rounded-lg py-4 first:pt-0 last:pb-0 hover:bg-marfil-50/70"
              style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}
            >
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => onVerProducto(item.producto)}
                  className="foco-oro group h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100"
                  aria-label={`Ver ${item.producto.nombre}`}
                >
                  {item.producto.imagen ? (
                    <ImagenSegura
                      src={urlImagenOptimizada(
                        item.producto.imagenes?.[0] ?? item.producto.imagen,
                        200,
                      )}
                      srcSet={srcSetImagen(item.producto.imagenes?.[0] ?? item.producto.imagen)}
                      sizes="(max-width: 640px) 100vw, 20vw"
                      alt={item.producto.nombre}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105 motion-reduce:transform-none"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-stone-300">
                      <IconoBolsa className="h-7 w-7" />
                    </span>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onVerProducto(item.producto)}
                        className="control-suave foco-oro block text-left font-display text-sm font-semibold text-vino-900 hover:text-oro-600"
                      >
                        {item.producto.nombre}
                      </button>
                      <p className="mt-0.5 text-xs text-stone-500">{item.producto.material}</p>
                    </div>
                    <PrecioDual
                      precioUSD={item.producto.precio * item.cantidad}
                      className="flex-shrink-0 text-sm text-stone-900"
                    />
                  </div>

                  <span
                    className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      stock > 0
                        ? "border-vino-900/20 bg-marfil-100 text-vino-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {stock > 0 ? `Stock disponible: ${stock}` : "Agotado"}
                  </span>

                  <p className="mt-1.5 text-xs text-stone-500">
                    {formatearPrecioMoneda(item.producto.precio, moneda, tasa)} / pieza
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`cantidad-${item.producto.id}`}
                        className="text-xs font-medium text-stone-500"
                      >
                        Cantidad:
                      </label>
                      <select
                        id={`cantidad-${item.producto.id}`}
                        value={item.cantidad}
                        onChange={(e) => onUpdateQuantity(item.producto.id, Number(e.target.value))}
                        className="min-h-9 rounded-lg border border-stone-200 bg-white px-2 py-1 text-sm text-stone-900 transition focus:border-oro-400 focus:outline-none focus:ring-1 focus:ring-oro-400"
                      >
                        {Array.from(
                          { length: Math.max(stock, item.cantidad, 1) },
                          (_, n) => n + 1,
                        ).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => onMoveToSaved(item.producto.id)}
                        className="control-suave foco-oro rounded-full border border-vino-900/20 px-3 py-1.5 text-[11px] font-semibold text-vino-800 hover:border-oro-500 hover:bg-oro-500/10"
                      >
                        Guardar para después
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(item.producto.id)}
                        className="control-suave foco-oro text-[11px] font-semibold uppercase tracking-wider text-vino-700 hover:text-red-600"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-dashed border-stone-200 pt-2">
                    <span className="text-[11px] text-stone-500">
                      Subtotal ({item.cantidad} {item.cantidad === 1 ? "pieza" : "piezas"})
                    </span>
                    <PrecioDual
                      precioUSD={item.producto.precio * item.cantidad}
                      className="text-xs text-stone-900"
                    />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div
        data-testid="carrito-resumen"
        className="mt-5 rounded-xl border border-stone-200 bg-marfil-50 px-4 py-4 sm:px-5 md:sticky md:bottom-6"
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-stone-700">
            Subtotal ({totalUnidades} {totalUnidades === 1 ? "artículo" : "artículos"})
          </span>
          <PrecioDual precioUSD={totalDisponible} className="text-lg text-stone-900" />
        </div>
        <p className="mt-1 text-[11px] text-stone-500">Coordinamos entrega y pago por WhatsApp</p>
        {disponibles.length === 0 ? (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-center text-sm font-medium text-amber-800">
            No hay piezas disponibles para pedir. Revisa el stock o elimínalas del carrito.
          </p>
        ) : (
          <a
            href={enlaceWhatsApp(mensajeWhatsApp)}
            target="_blank"
            rel="noopener noreferrer"
            className="control-suave foco-oro mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-4 text-sm font-bold uppercase tracking-[0.14em] text-white shadow-lg shadow-emerald-700/25 hover:-translate-y-0.5 hover:bg-emerald-800 motion-reduce:hover:translate-y-0"
          >
            <IconoWhatsApp className="h-5 w-5 shrink-0" />
            Pedir por WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
