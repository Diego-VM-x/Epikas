import { useEffect, useRef, useState } from "react";
import type { Categoria } from "../../../../types";
import { nombreCategoria } from "../../../../types";
import { suscribirMetricaProducto } from "../../../../lib/metricas";
import { cabecerasAuth } from "../../../../lib/apiAuth";
import { useProductos } from "../../../../hooks/useProductos";
import { useCurrency, formatearPrecioMoneda } from "../../../../contexts/CurrencyContext";
import PrecioDual from "../../../../components/PrecioDual";
import {
  AdminCard,
  AdminCardHeader,
  AdminCardBody,
  AdminCardFooter,
} from "../../components/AdminCard";
import { AdminInput, AdminSelect } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";
import { IconoCaja, IconoMas } from "../../../../components/icons";

/** Fila de métricas de un producto. */
interface ProductoMetrica {
  id: string;
  nombre: string;
  categoria: Categoria;
  stock: number;
  vistas: number;
  clicks: number;
  favoritos: number;
  enCarrito: number;
  ventas: number;
  ingresosTotales: number;
}

/** Medio de pago para el formulario de venta. */
const MEDIOS_PAGO: { id: string; label: string }[] = [
  { id: "efectivo", label: "Efectivo" },
  { id: "transferencia", label: "Transferencia" },
  { id: "pago_movil", label: "Pago Móvil" },
  { id: "zelle", label: "Zelle" },
  { id: "otro", label: "Otro" },
];

/** Categoría para el gráfico. */
interface CategoriaMetrica {
  id: string;
  nombre: string;
  ventas: number;
  ingresos: number;
  clicks: number;
  vistas: number;
  stock: number;
}

export default function MetricasAdmin({ onAviso }: { onAviso: (texto: string) => void }) {
  const { productos: productosRaw, loading, refetch: refetchProductos } = useProductos();
  const { moneda, tasa } = useCurrency();
  const [metricas, setMetricas] = useState<Map<string, ProductoMetrica>>(new Map());
  const [ventaAbierta, setVentaAbierta] = useState<string | null>(null);
  const [stockAbierto, setStockAbierto] = useState<string | null>(null);
  const [cargandoAccion, setCargandoAccion] = useState<string | null>(null);
  const [metricaGrafico, setMetricaGrafico] = useState<"ventas" | "ingresos" | "clicks" | "vistas">(
    "ventas",
  );
  const [error, setError] = useState<string | null>(null);

  // Estado local del formulario de venta (se recalcula el total automáticamente).
  const [ventaCantidad, setVentaCantidad] = useState<number>(1);
  const [ventaPrecioUnitario, setVentaPrecioUnitario] = useState<number>(0);
  const [ventaPrecioTotal, setVentaPrecioTotal] = useState<number>(0);

  // Recalcular precio total automáticamente: precio unitario × cantidad (USD fijo).
  useEffect(() => {
    if (!ventaAbierta) return;
    const productoVenta = productosRaw.find((p) => p.id === ventaAbierta);
    const unitario = productoVenta?.precio ?? 0;
    setVentaPrecioUnitario(unitario);
    setVentaPrecioTotal(unitario * ventaCantidad);
  }, [ventaAbierta, ventaCantidad, productosRaw]);

  // Ref para rastrear qué productos ya tienen suscripción activa (evitar duplicados)
  const suscritoRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const suscripciones: (() => void)[] = [];
    const suscritos = suscritoRef.current;

    // Fusionar los productos actuales con las métricas ya cargadas (sin borrarlas).
    setMetricas((prev) => {
      const mapa = new Map<string, ProductoMetrica>();
      for (const p of productosRaw) {
        const anterior = prev.get(p.id);
        mapa.set(p.id, {
          id: p.id,
          nombre: p.nombre,
          categoria: p.categoria,
          stock: p.stock,
          vistas: anterior?.vistas ?? 0,
          clicks: anterior?.clicks ?? 0,
          favoritos: anterior?.favoritos ?? 0,
          enCarrito: anterior?.enCarrito ?? 0,
          ventas: anterior?.ventas ?? 0,
          ingresosTotales: anterior?.ingresosTotales ?? 0,
        });
      }
      return mapa;
    });

    // Suscribirse a las métricas de cada producto en tiempo real (Firestore).
    for (const p of productosRaw) {
      if (suscritos.has(p.id)) continue;
      suscritos.add(p.id);

      suscripciones.push(
        suscribirMetricaProducto(p.id, (metrica) => {
          setMetricas((m) => {
            const n = new Map(m);
            const anterior = n.get(p.id);
            n.set(p.id, {
              id: p.id,
              nombre: p.nombre,
              categoria: p.categoria,
              // El stock se sincroniza con la colección productos (tiempo real).
              stock: anterior?.stock ?? p.stock,
              vistas: metrica.vistas,
              clicks: metrica.clicks,
              favoritos: metrica.favoritos,
              enCarrito: metrica.enCarrito,
              ventas: metrica.ventas,
              ingresosTotales: metrica.ingresosTotales,
            });
            return n;
          });
        }),
      );
    }

    return () => {
      for (const unsub of suscripciones) unsub();
      suscritos.clear();
    };
  }, [productosRaw]);

  const filas = Array.from(metricas.values());

  // Agrupado por categoría para el gráfico
  const porCategoria = filas.reduce<Record<string, CategoriaMetrica>>((acc, f) => {
    const catId = f.categoria;
    if (!acc[catId]) {
      acc[catId] = {
        id: catId,
        nombre: nombreCategoria(f.categoria),
        ventas: 0,
        ingresos: 0,
        clicks: 0,
        vistas: 0,
        stock: 0,
      };
    }
    acc[catId].ventas += f.ventas;
    acc[catId].ingresos += f.ingresosTotales;
    acc[catId].clicks += f.clicks;
    acc[catId].vistas += f.vistas;
    acc[catId].stock += f.stock;
    return acc;
  }, {});

  const categoriasGrafico = Object.values(porCategoria);

  const maxValor = Math.max(
    1,
    ...categoriasGrafico.map((c) =>
      metricaGrafico === "ventas"
        ? c.ventas
        : metricaGrafico === "ingresos"
          ? c.ingresos
          : metricaGrafico === "clicks"
            ? c.clicks
            : c.vistas,
    ),
  );

  const manejarRegistroVenta = (id: string) => {
    const fila = filas.find((f) => f.id === id);
    if (!fila) return;
    const productoVenta = productosRaw.find((p) => p.id === id);
    setVentaCantidad(1);
    setVentaPrecioUnitario(productoVenta?.precio ?? 0);
    setVentaPrecioTotal(productoVenta?.precio ?? 0);
    setVentaAbierta(id);
  };

  const manejarCerrarVenta = () => setVentaAbierta(null);
  const manejarCerrarStock = () => setStockAbierto(null);

  const ejecutarVenta = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const id = ventaAbierta;
    if (!id) return;
    const fila = filas.find((f) => f.id === id);
    if (!fila) return;

    const form = new FormData(e.currentTarget);
    const cantidad = ventaCantidad;
    const precioUnitario = ventaPrecioUnitario;
    const precioTotal = ventaPrecioTotal;
    const medioPago = form.get("medioPago") as string;
    const fecha = form.get("fecha") as string;
    const hora = form.get("hora") as string;

    if (!cantidad || cantidad <= 0 || !precioUnitario || precioUnitario <= 0 || !medioPago || !fecha || !hora) {
      setError("Completa todos los campos de la venta");
      return;
    }

    setCargandoAccion(id);
    setError(null);

    try {
      const res = await fetch("/api/venta", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(await cabecerasAuth()),
        },
        body: JSON.stringify({
          productoId: id,
          productoNombre: fila.nombre,
          productoCategoria: fila.categoria,
          cantidad,
          precioUnitario,
          precioTotal,
          medioPago,
          fecha,
          hora,
        }),
      });

      if (!res.ok) throw new Error("Error al registrar la venta");

      // Actualizar métricas locales usando el precio del producto (USD)
      const nuevaFila: ProductoMetrica = {
        ...fila,
        stock: Math.max(0, fila.stock - cantidad),
        ventas: fila.ventas + cantidad,
        ingresosTotales: fila.ingresosTotales + precioTotal,
      };
      setMetricas((m) => new Map(m).set(id, nuevaFila));
      setVentaAbierta(null);
      setVentaCantidad(1);
      onAviso("Venta registrada");
      void refetchProductos();
    } catch {
      setError("No se pudo registrar la venta");
    } finally {
      setCargandoAccion(null);
    }
  };

  const ejecutarAjusteStock = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const id = stockAbierto;
    if (!id) return;

    const form = new FormData(e.currentTarget);
    const cantidad = Number(form.get("cantidad"));

    if (!cantidad) {
      setError("Ingresa una cantidad válida");
      return;
    }

    setCargandoAccion(id);
    setError(null);

    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await cabecerasAuth()) },
        body: JSON.stringify({ productoId: id, cantidad }),
      });

      if (!res.ok) throw new Error("Error al ajustar stock");

      const data = await res.json();
      setMetricas((m) => {
        const n = new Map(m);
        const f = n.get(id);
        if (f) n.set(id, { ...f, stock: data.stock });
        return n;
      });
      setStockAbierto(null);
      onAviso("Stock actualizado");
      void refetchProductos();
    } catch {
      setError("No se pudo ajustar el stock");
    } finally {
      setCargandoAccion(null);
    }
  };

  const manejarAjusteStockRapido = async (id: string, delta: number) => {
    setCargandoAccion(id);
    setError(null);
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await cabecerasAuth()) },
        body: JSON.stringify({ productoId: id, cantidad: delta }),
      });
      if (!res.ok) throw new Error("Error al ajustar stock");
      const data = await res.json();
      setMetricas((m) => {
        const n = new Map(m);
        const f = n.get(id);
        if (f) n.set(id, { ...f, stock: data.stock });
        return n;
      });
      onAviso("Stock actualizado");
      void refetchProductos();
    } catch {
      setError("No se pudo ajustar el stock");
    } finally {
      setCargandoAccion(null);
    }
  };

  const totalVentas = filas.reduce((s, f) => s + f.ventas, 0);
  const totalIngresos = filas.reduce((s, f) => s + f.ingresosTotales, 0);
  const totalClicks = filas.reduce((s, f) => s + f.clicks, 0);
  const totalVistas = filas.reduce((s, f) => s + f.vistas, 0);
  const sinStock = filas.filter((f) => f.stock === 0).length;

  const hoy = new Date().toISOString().slice(0, 10);
  const ahora = new Date().toTimeString().slice(0, 5);

  if (loading) {
    return (
      <AdminContent>
        <p className="text-sm text-slate-500">Cargando métricas…</p>
      </AdminContent>
    );
  }

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Métricas de marketing"
        descripcion="Vistas, clics, favoritos, ventas y stock por producto. Gráfico por categoría y resumen de tienda."
      />

      {/* Resumen tienda */}
      <AdminSection>
        <AdminDominioEtiqueta dominio="Marketing" />
        <AdminSeccionTitulo
          titulo="Resumen de la tienda"
          descripcion="Totales agregados de todos los productos."
        />
      </AdminSection>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <IconoCaja className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Total ventas
              </p>
              <p className="text-2xl font-bold text-slate-900">{totalVentas}</p>
            </div>
          </div>
        </AdminCard>
        <AdminCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-oro-50 flex items-center justify-center text-oro-600">
              <IconoMas className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Ingresos totales
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {formatearPrecioMoneda(totalIngresos, moneda, tasa)}
              </p>
            </div>
          </div>
        </AdminCard>
        <AdminCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-600">
              <span className="h-5 w-5">👁️</span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Vistas totales
              </p>
              <p className="text-2xl font-bold text-slate-900">{totalVistas}</p>
            </div>
          </div>
        </AdminCard>
        <AdminCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-clicks-50 flex items-center justify-center text-clicks-600">
              <span className="h-5 w-5">🖱️</span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Clicks totales
              </p>
              <p className="text-2xl font-bold text-slate-900">{totalClicks}</p>
            </div>
          </div>
        </AdminCard>
      </div>

      {sinStock > 0 && (
        <AdminCard className="p-4 border-red-100 bg-red-50">
          <p className="text-sm text-red-800 flex items-center gap-2">
            ⚠️ {sinStock} producto(s) sin stock disponible.
          </p>
        </AdminCard>
      )}

      {/* Tabla de productos con métricas */}
      <AdminSection>
        <AdminDominioEtiqueta dominio="Marketing" />
        <AdminSeccionTitulo
          titulo="Métricas por producto"
          descripcion="Haz clic en 'Vender' para registrar una venta o en 'Stock' para ajustar el inventario."
        />
      </AdminSection>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="text-left pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Producto
              </th>
              <th className="text-left pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Categoría
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Stock
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Vistas
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Clicks
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Favoritos
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                En carrito
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Ventas
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Ingresos
              </th>
              <th className="text-right pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr
                key={f.id}
                className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <td className="py-3">
                  <p className="text-sm font-medium text-slate-900">{f.nombre}</p>
                </td>
                <td className="py-3">
                  <span className="text-[11px] text-slate-500">{nombreCategoria(f.categoria)}</span>
                </td>
                <td className="text-right py-3">
                  <span
                    className={`font-medium ${
                      f.stock === 0
                        ? "text-red-600"
                        : f.stock <= 3
                          ? "text-oro-600"
                          : "text-slate-600"
                    }`}
                  >
                    {f.stock}
                  </span>
                </td>
                <td className="text-right py-3 text-slate-600">{f.vistas}</td>
                <td className="text-right py-3 text-slate-600">{f.clicks}</td>
                <td className="text-right py-3 text-slate-600">{f.favoritos}</td>
                <td className="text-right py-3 text-slate-600">{f.enCarrito}</td>
                <td className="text-right py-3 font-semibold text-slate-900">{f.ventas}</td>
                <td className="text-right py-3 text-slate-600">
                  {formatearPrecioMoneda(f.ingresosTotales, moneda, tasa)}
                </td>
                <td className="text-right py-3">
                  {!ventaAbierta && !stockAbierto ? (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => manejarRegistroVenta(f.id)}
                        disabled={cargandoAccion === f.id}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-oro-400/30 bg-oro-50 px-2.5 text-[10px] font-semibold text-oro-600 hover:bg-oro-100 disabled:opacity-50 transition-colors"
                        title="Registrar venta"
                      >
                        <IconoMas className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => manejarAjusteStockRapido(f.id, 1)}
                        disabled={cargandoAccion === f.id}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                        title="+1 stock"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => manejarAjusteStockRapido(f.id, -1)}
                        disabled={cargandoAccion === f.id || f.stock === 0}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                        title="-1 stock"
                      >
                        −
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={ventaAbierta === f.id ? manejarCerrarVenta : manejarCerrarStock}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-100 bg-white px-2.5 text-[10px] font-semibold text-red-600 hover:bg-red-50 transition-colors"
                      title="Cerrar"
                    >
                      ✕
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Formulario registro venta */}
      {ventaAbierta && (
        <AdminCard className="mt-6">
          <AdminCardHeader
            titulo="Registrar venta"
            descripcion="Completa los datos de la venta. El stock se reducirá automáticamente."
          />
          <AdminCardBody>
            <form onSubmit={ejecutarVenta} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AdminInput
                label="Cantidad"
                type="number"
                min="1"
                value={ventaCantidad}
                onChange={(e) => setVentaCantidad(Number(e.target.value) || 1)}
                name="cantidad"
                ayuda="Unidades vendidas"
              />
              <AdminInput
                label="Precio unitario (USD)"
                type="number"
                step="0.01"
                min="0"
                value={ventaPrecioUnitario}
                onChange={(e) => setVentaPrecioUnitario(Number(e.target.value) || 0)}
                name="precioUnitario"
                ayuda="Precio del producto en USD (base de datos)"
              />
              <AdminInput
                label="Precio total (USD)"
                type="number"
                step="0.01"
                min="0"
                value={ventaPrecioTotal}
                name="precioTotal"
                ayuda="Calculado automáticamente: precio × cantidad"
              />
              <PrecioDual
                precioUSD={ventaPrecioTotal}
                className="col-span-2 mt-2 text-sm"
                classNamePequeno="text-xs"
              />
              <AdminSelect label="Medio de pago" name="medioPago">
                <option value="">Seleccionar</option>
                {MEDIOS_PAGO.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </AdminSelect>
              <AdminInput label="Fecha" type="date" defaultValue={hoy} name="fecha" />
              <AdminInput label="Hora" type="time" defaultValue={ahora} name="hora" />
              <AdminCardFooter>
                <button
                  type="submit"
                  disabled={cargandoAccion === ventaAbierta}
                  className="flex min-h-10 items-center justify-center rounded-lg border border-blue-900 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-blue-900 transition-all duration-200 hover:bg-blue-50 disabled:opacity-50"
                >
                  Registrar venta
                </button>
                <button
                  type="button"
                  onClick={manejarCerrarVenta}
                  className="flex min-h-10 items-center justify-center rounded-lg border border-e2e8f0 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 transition-all duration-200 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
              </AdminCardFooter>
            </form>
          </AdminCardBody>
        </AdminCard>
      )}

      {/* Formulario ajustar stock */}
      {stockAbierto && (
        <AdminCard className="mt-6">
          <AdminCardHeader
            titulo="Ajustar stock"
            descripcion="Cantidad positiva para sumar, negativa para restar."
          />
          <AdminCardBody>
            <form onSubmit={ejecutarAjusteStock} className="grid gap-4 sm:grid-cols-2">
              <AdminInput
                label="Cantidad"
                type="number"
                step="1"
                defaultValue="0"
                name="cantidad"
                ayuda="Positivo para entrar stock, negativo para salir"
              />
              <AdminCardFooter>
                <button
                  type="submit"
                  disabled={cargandoAccion === stockAbierto}
                  className="flex min-h-10 items-center justify-center rounded-lg border border-blue-900 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-blue-900 transition-all duration-200 hover:bg-blue-50 disabled:opacity-50"
                >
                  Ajustar stock
                </button>
                <button
                  type="button"
                  onClick={manejarCerrarStock}
                  className="flex min-h-10 items-center justify-center rounded-lg border border-e2e8f0 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 transition-all duration-200 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
              </AdminCardFooter>
            </form>
          </AdminCardBody>
        </AdminCard>
      )}

      {/* Gráfico de barras por categoría */}
      <AdminSection>
        <AdminDominioEtiqueta dominio="Marketing" />
        <AdminSeccionTitulo
          titulo="Gráfico por categoría"
          descripcion="Barras por categoría de producto según la métrica seleccionada."
          accion={
            <AdminSelect
              label="Métrica"
              value={metricaGrafico}
              onChange={(e) =>
                setMetricaGrafico(
                  (e.target.value as "ventas" | "ingresos" | "clicks" | "vistas") ?? "ventas",
                )
              }
              className="w-64"
              name="metrica"
            >
              <option value="ventas">Ventas</option>
              <option value="ingresos">Ingresos</option>
              <option value="clicks">Clicks</option>
              <option value="vistas">Vistas</option>
            </AdminSelect>
          }
        />
      </AdminSection>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categoriasGrafico.map((cat) => {
          const valor =
            metricaGrafico === "ventas"
              ? cat.ventas
              : metricaGrafico === "ingresos"
                ? cat.ingresos
                : metricaGrafico === "clicks"
                  ? cat.clicks
                  : cat.vistas;
          const porcentaje = maxValor > 0 ? (valor / maxValor) * 100 : 0;
          return (
            <AdminCard key={cat.id} className="p-4">
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <span className="text-sm font-semibold text-slate-900">{cat.nombre}</span>
                  <span className="text-[11px] font-bold text-slate-900">
                    {metricaGrafico === "ingresos"
                      ? formatearPrecioMoneda(valor, moneda, tasa)
                      : valor}
                  </span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-oro-400 transition-all duration-500"
                    style={{ width: `${porcentaje}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[10px] text-slate-400">0</span>
                  <span className="text-[10px] font-semibold text-slate-600">
                    {metricaGrafico === "ingresos"
                      ? formatearPrecioMoneda(maxValor, moneda, tasa)
                      : maxValor}
                  </span>
                </div>
              </div>
            </AdminCard>
          );
        })}
      </div>
    </AdminContent>
  );
}
