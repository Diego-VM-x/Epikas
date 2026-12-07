import { useState, useEffect, useCallback } from "react";
import { useCart } from "../contexts/CartContext";
import { enlaceWhatsApp } from "../types";
import { mensajeCarrito } from "../lib/whatsappMensajes";
import { urlImagenOptimizada, srcSetImagen } from "../lib/galeria";
import { useCurrency, formatearPrecioMoneda } from "../contexts/CurrencyContext";
import { IconoCerrar, IconoBolsa, IconoExplorar, IconoWhatsApp } from "./icons";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";

interface CarritoModalProps {
  abierto: boolean;
  onClose: () => void;
}

interface Toast {
  id: number;
  mensaje: string;
}

let toastId = 0;

export default function CarritoModal({ abierto, onClose }: CarritoModalProps) {
  const {
    items,
    saved,
    removeItem,
    updateQuantity,
    moveToSaved,
    moveToCart,
    deleteSaved,
    totalItems,
    totalPrice,
    savedCount,
  } = useCart();
  const { moneda, tasa } = useCurrency();

  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((mensaje: string) => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, mensaje }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2200);
  }, []);

  const handleRemove = useCallback(
    (nombre: string, id: string) => {
      removeItem(id);
      showToast(`${nombre} eliminado del carrito`);
    },
    [removeItem, showToast],
  );

  const handleMoveToSaved = useCallback(
    (nombre: string, id: string) => {
      moveToSaved(id);
      showToast(`${nombre} guardado para después`);
    },
    [moveToSaved, showToast],
  );

  const handleMoveToCart = useCallback(
    (nombre: string, id: string) => {
      moveToCart(id);
      showToast(`${nombre} agregado al carrito`);
    },
    [moveToCart, showToast],
  );

  const handleDeleteSaved = useCallback(
    (nombre: string, id: string) => {
      deleteSaved(id);
      showToast(`${nombre} eliminado`);
    },
    [deleteSaved, showToast],
  );

  useEffect(() => {
    if (!abierto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [abierto, onClose]);

  if (!abierto) return null;

  const mensajeWhatsApp = mensajeCarrito(
    items.map((i) => ({
      producto: i.producto,
      cantidad: i.cantidad,
      precio: formatearPrecioMoneda(i.producto.precio * i.cantidad, moneda, tasa),
    })),
    formatearPrecioMoneda(totalPrice, moneda, tasa),
  );

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden p-4">
      {/* Toast Container */}
      <div className="pointer-events-none fixed left-1/2 top-6 z-[100] flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animar-toast-item pointer-events-auto rounded-lg bg-vino-900 px-5 py-2.5 text-sm font-medium text-white shadow-lg"
          >
            {t.mensaje}
          </div>
        ))}
      </div>

      {/* Backdrop */}
      <button
        onClick={onClose}
        tabIndex={-1}
        className="animar-fondo absolute inset-0 z-0 cursor-default bg-vino-950/85 backdrop-blur-sm"
      />

      {/* Panel */}
      <div className="animar-panel relative z-10 max-h-[85vh] w-full max-w-lg overflow-hidden rounded-lg bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-stone-200 bg-vino-900 px-6 py-5">
          <div className="flex items-center gap-3">
            <IconoBolsa className="h-5 w-5 text-oro-400" />
            <h3 className="font-display text-xl font-bold text-white">Tu Carrito</h3>
            <span className="rounded-full bg-oro-400 px-2.5 py-0.5 text-[11px] font-bold text-vino-950">
              {totalItems}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar carrito"
            className="control-suave foco-oro flex h-9 w-9 items-center justify-center rounded-full border border-vino-700 text-marfil-100/70 hover:border-oro-400 hover:text-oro-400"
          >
            <IconoCerrar className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-4 pb-4 pt-3" style={{ maxHeight: "calc(85vh - 80px)" }}>
          {items.length === 0 ? (
            /* Empty State */
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-oro-400/10">
                <IconoBolsa className="h-10 w-10 text-oro-400/50" />
              </div>
              <p className="font-display text-lg font-bold text-stone-900">Tu carrito está vacío</p>
              <p className="mt-2 max-w-[240px] text-sm text-stone-500">
                Agrega piezas del catálogo para comenzar tu pedido.
              </p>
              <button
                onClick={onClose}
                className="control-suave foco-oro mt-8 inline-flex items-center gap-2 rounded-full bg-vino-900 px-8 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-oro-200 hover:bg-vino-800"
              >
                <IconoExplorar className="h-4 w-4" />
                Explorar catálogo
              </button>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="px-5 pt-4">
                <ul className="divide-y divide-stone-200">
                  {items.map((item, i) => {
                    const stock = Math.max(0, Number(item.producto.stock) || 0);
                    return (
                      <li
                        key={item.producto.id}
                        className="animar-entrada transicion-suave rounded-lg py-4 first:pt-0 last:pb-0 hover:bg-marfil-50/70"
                        style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}
                      >
                        <div className="flex gap-4">
                          {/* Product Image */}
                          <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
                            {item.producto.imagen ? (
                              <ImagenSegura
                                src={urlImagenOptimizada(
                                  item.producto.imagenes?.[0] ?? item.producto.imagen,
                                  200,
                                )}
                                srcSet={srcSetImagen(
                                  item.producto.imagenes?.[0] ?? item.producto.imagen,
                                )}
                                sizes="(max-width: 640px) 100vw, 20vw"
                                alt={item.producto.nombre}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-stone-300">
                                <IconoBolsa className="h-7 w-7" />
                              </div>
                            )}
                          </div>

                          {/* Details */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-display text-sm font-semibold text-stone-900">
                                  {item.producto.nombre}
                                </p>
                                <p className="mt-0.5 text-xs text-stone-500">
                                  {item.producto.material}
                                </p>
                              </div>
                              <PrecioDual
                                precioUSD={item.producto.precio * item.cantidad}
                                className="flex-shrink-0 text-sm text-stone-900"
                              />
                            </div>

                            {/* Stock badge */}
                            <span className="mt-1.5 inline-block rounded-full border border-vino-900/20 bg-marfil-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-vino-800">
                              {stock > 0 ? `Stock disponible: ${stock}` : "Agotado"}
                            </span>

                            {/* Unit price */}
                            <p className="mt-1.5 text-xs text-stone-500">
                              {formatearPrecioMoneda(item.producto.precio, moneda, tasa)} / pieza
                            </p>

                            {/* Quantity + Actions */}
                            <div className="mt-2.5 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <label className="text-xs font-medium text-stone-500">
                                  Cantidad:
                                </label>
                                <select
                                  value={item.cantidad}
                                  onChange={(e) =>
                                    updateQuantity(item.producto.id, Number(e.target.value))
                                  }
                                  className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-sm text-stone-900 transition focus:border-oro-400 focus:outline-none focus:ring-1 focus:ring-oro-400"
                                >
                                  {Array.from(
                                    { length: Math.max(stock, item.cantidad, 1) },
                                    (_, i) => i + 1,
                                  ).map((n) => (
                                    <option key={n} value={n}>
                                      {n}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="flex items-center gap-3 text-xs">
                                <button
                                  onClick={() =>
                                    handleMoveToSaved(item.producto.nombre, item.producto.id)
                                  }
                                  className="control-suave foco-oro rounded-full border border-vino-900/20 px-3 py-1.5 text-[11px] font-semibold text-vino-800 hover:border-oro-500 hover:bg-oro-500/10"
                                >
                                  Guardar para después
                                </button>
                              </div>
                            </div>

                            {/* Subtotal line */}
                            <div className="mt-2 flex items-center justify-between border-t border-dashed border-stone-200 pt-2">
                              <span className="text-[11px] text-stone-500">
                                Subtotal ({item.cantidad} {item.cantidad === 1 ? "pieza" : "piezas"}
                                )
                              </span>
                              <PrecioDual
                                precioUSD={item.producto.precio * item.cantidad}
                                className="text-xs text-stone-900"
                              />
                            </div>

                            {/* Remove */}
                            <button
                              onClick={() => handleRemove(item.producto.nombre, item.producto.id)}
                              className="control-suave foco-oro mt-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-vino-700 hover:text-red-600"
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Subtotal Sticky Section */}
              <div className="sticky bottom-0 border-t border-stone-200 bg-marfil-50 px-5 py-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-stone-700">
                    Subtotal ({totalItems} {totalItems === 1 ? "artículo" : "artículos"})
                  </span>
                  <PrecioDual precioUSD={totalPrice} className="text-lg text-stone-900" />
                </div>
                <p className="mt-1 text-[11px] text-stone-500">
                  Coordinamos entrega y pago por WhatsApp
                </p>

                {/* Checkout Button */}
                <a
                  href={enlaceWhatsApp(mensajeWhatsApp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="control-suave foco-oro mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 py-4 text-sm font-bold uppercase tracking-[0.14em] text-white shadow-lg shadow-emerald-700/25 hover:-translate-y-0.5 hover:bg-emerald-800"
                >
                  <IconoWhatsApp className="h-5 w-5 shrink-0" />
                  Pedir por WhatsApp
                </a>
              </div>
            </>
          )}

          {/* Saved for Later Section */}
          {savedCount > 0 && (
            <div className="border-t border-stone-200 bg-white px-5 py-5">
              <h4 className="flex items-center gap-2 font-display text-sm font-bold text-stone-900">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  className="h-4 w-4 text-oro-400"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                  />
                </svg>
                Guardados para después ({savedCount})
              </h4>

              <ul className="mt-3 divide-y divide-stone-100">
                {saved.map((s, i) => (
                  <li
                    key={s.producto.id}
                    className="animar-entrada transicion-suave flex gap-3 rounded-lg py-3 first:pt-0 last:pb-0 hover:bg-marfil-50/70"
                    style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}
                  >
                    <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
                      {s.producto.imagen ? (
                        <ImagenSegura
                          src={urlImagenOptimizada(
                            s.producto.imagenes?.[0] ?? s.producto.imagen,
                            150,
                          )}
                          srcSet={srcSetImagen(s.producto.imagenes?.[0] ?? s.producto.imagen)}
                          sizes="(max-width: 640px) 100vw, 14vw"
                          alt={s.producto.nombre}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-stone-300">
                          <IconoBolsa className="h-5 w-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-stone-900">
                        {s.producto.nombre}
                      </p>
                      <p className="text-xs text-stone-500">{s.producto.material}</p>
                      <PrecioDual
                        precioUSD={s.producto.precio}
                        className="mt-0.5 text-xs text-stone-900"
                      />

                      <div className="mt-1.5 flex items-center gap-3">
                        <button
                          onClick={() => handleMoveToCart(s.producto.nombre, s.producto.id)}
                          className="control-suave foco-oro rounded-lg bg-oro-400/10 px-2.5 py-1 text-[11px] font-semibold text-vino-900 hover:bg-oro-400/20"
                        >
                          Mover al carrito
                        </button>
                        <button
                          onClick={() => handleDeleteSaved(s.producto.nombre, s.producto.id)}
                          className="control-suave foco-oro text-[11px] font-medium text-stone-400 hover:text-red-500"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
