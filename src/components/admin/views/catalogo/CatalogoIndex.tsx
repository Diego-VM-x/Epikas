import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCurrency, formatearPrecioMoneda } from "../../../../contexts/CurrencyContext";
import { IconoCaja, IconoMas } from "../../../../components/icons";
import { useProductos } from "../../../../hooks/useProductos";
import type { Producto } from "../../../../types";
import { CATEGORIAS, nombreCategoria } from "../../../../types";
import {
  AdminCard,
  AdminCardHeader,
  AdminCardBody,
  AdminCardFooter,
} from "../../components/AdminCard";
import { AdminButton, AdminButtonPeligro } from "../../components/AdminButton";
import { AdminInput } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";
import { AdminEmpty } from "../../components/AdminEmpty";

/**
 * Listado de productos del catálogo desde el panel admin.
 * Permite buscar, filtrar por categoría, editar o eliminar cada pieza.
 */
export default function CatalogoIndex({ onAviso }: { onAviso: (texto: string) => void }) {
  const navigate = useNavigate();
  const { productos, loading, eliminarProducto } = useProductos();
  const { moneda, tasa } = useCurrency();
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<"todos" | (typeof CATEGORIAS)[number]["id"]>("todos");
  const [idBorrando, setIdBorrando] = useState<string | null>(null);

  const filtrados = productos.filter((p) => {
    const coincideTexto =
      !busqueda ||
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.material.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.descripcion.toLowerCase().includes(busqueda.toLowerCase());
    const coincideCat = categoria === "todos" || p.categoria === categoria;
    return coincideTexto && coincideCat;
  });

  const manejarEliminar = async (id: string) => {
    if (!window.confirm("¿Eliminar esta pieza del catálogo?")) return;
    setIdBorrando(id);
    try {
      await eliminarProducto(id);
      onAviso("Pieza eliminada");
    } catch {
      onAviso("Error al eliminar la pieza");
    } finally {
      setIdBorrando(null);
    }
  };

  if (loading) {
    return (
      <AdminContent>
        <p className="text-sm text-slate-500">Cargando productos…</p>
      </AdminContent>
    );
  }

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Productos del catálogo"
        descripcion="Crea, edita y organiza las piezas de la tienda. Los cambios se reflejan en el catálogo público."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Catálogo" />
        <AdminSeccionTitulo
          titulo="Listado de piezas"
          descripcion={`Se encontraron ${filtrados.length} pieza(es).`}
        />
      </AdminSection>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-end sm:justify-between">
        <div className="relative w-full sm:w-72">
          <AdminInput
            label="Buscar producto"
            value={busqueda}
            onChange={(e) => void setBusqueda(e.target.value)}
            ayuda="Busca por nombre, material o descripción."
          />
        </div>
        <div className="relative w-full sm:w-72">
          <select
            value={categoria}
            onChange={(e) =>
              void setCategoria((e.target.value as "todos" | typeof categoria) ?? "todos")
            }
            className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
          >
            <option value="todos">Todas las categorías</option>
            {CATEGORIAS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
        <Link
          to="/admin/catalogo/producto/nuevo"
          className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-900 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-blue-900 transition-all duration-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/20 motion-reduce:transition-none sm:text-sm"
        >
          <IconoMas className="h-4 w-4" />
          Nueva pieza
        </Link>
      </div>

      {filtrados.length === 0 ? (
        <AdminEmpty
          mensaje="No hay productos que coincidan con los filtros."
          accion={
            <Link
              to="/admin/catalogo/producto/nuevo"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-blue-900 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-blue-900 hover:bg-blue-50"
            >
              <IconoMas className="h-4 w-4" />
              Crear pieza nueva
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtrados.map((p) => (
            <AdminCard key={p.id} className="hover:border-blue-900/50 transition-colors">
              <div className="flex items-center justify-between gap-2 p-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="truncate text-sm font-medium text-slate-900">{p.nombre}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {nombreCategoria(p.categoria)} ·{p.stock === 0 ? "Agotado" : `Stock ${p.stock}`}{" "}
                    · {formatearPrecioMoneda(p.precio, moneda, tasa)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Link
                    to={`/admin/catalogo/producto/${p.id}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-e2e8f0 text-slate-600 hover:bg-blue-50 hover:text-blue-900 transition-colors"
                    title="Editar"
                  >
                    <IconoCaja className="h-4 w-4" />
                  </Link>
                  <AdminButtonPeligro
                    onClick={() => void manejarEliminar(p.id)}
                    disabled={idBorrando === p.id}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-100 text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
                    title="Eliminar"
                    aria-label={`Eliminar ${p.nombre}`}
                  >
                    ×
                  </AdminButtonPeligro>
                </div>
              </div>
            </AdminCard>
          ))}
        </div>
      )}
    </AdminContent>
  );
}
