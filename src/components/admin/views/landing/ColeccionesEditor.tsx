import { useCallback, useState } from "react";
import { usePageSections } from "../../../../hooks/usePageSections";
import { useProductos } from "../../../../hooks/useProductos";
import {
  leerColecciones,
  MAX_PRODUCTOS_HISTORIA,
  serializarColecciones,
  type ColeccionConfig,
} from "../../../../lib/colecciones";
import type { Categoria } from "../../../../types";
import { guardarSecciones } from "../../../../lib/firestore/config";
import {
  AdminCard,
  AdminCardHeader,
  AdminCardBody,
  AdminCardFooter,
} from "../../components/AdminCard";
import { AdminButton, AdminButtonSecundario } from "../../components/AdminButton";
import { AdminImageUpload } from "../../components/AdminImageUpload";
import { AdminInput, AdminTextarea } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

/**
 * Editor de la sección Colecciones de la portada.
 * Edita eyebrow, title y las colecciones (nombre, subtítulo, descripción, portada y productos).
 * Permite crear y eliminar colecciones dinámicamente. Máximo 6 productos por colección.
 */
export default function ColeccionesEditor({ onAviso }: { onAviso: (texto: string) => void }) {
  const { sections, updateSectionConfig } = usePageSections();
  const { productos: products } = useProductos();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [nuevaColeccion, setNuevaColeccion] = useState<ColeccionConfig | null>(null);

  const seccion = sections.find((s) => s.component_name === "Colecciones");
  const config = (seccion?.config_data ?? {}) as Record<string, unknown>;
  let colecciones = leerColecciones(config);

  const actualizarTexto = useCallback(
    (key: string, valor: string) => {
      setError(null);
      const next = { ...config, [key]: valor };
      void updateSectionConfig(seccion?.id ?? "", next);
      onAviso("Colecciones guardado");
    },
    [config, seccion?.id, updateSectionConfig, onAviso],
  );

  const actualizarColeccion = useCallback(
    (id: string, cambios: Partial<ColeccionConfig>) => {
      setError(null);
      const actualizadas = colecciones.map((c) => (c.id === id ? { ...c, ...cambios } : c));
      colecciones = actualizadas;
      const next = { ...config, colecciones: serializarColecciones(actualizadas) };
      void updateSectionConfig(seccion?.id ?? "", next);
      onAviso("Colección actualizada");
    },
    [colecciones, config, seccion?.id, updateSectionConfig, onAviso],
  );

  const eliminarColeccion = useCallback(
    (id: string) => {
      setError(null);
      const siguiente = colecciones.filter((c) => c.id !== id);
      if (abierta === id) setAbierta(null);
      colecciones = siguiente;
      const next = { ...config, colecciones: serializarColecciones(siguiente) };
      void updateSectionConfig(seccion?.id ?? "", next);
      onAviso("Colección eliminada");
    },
    [colecciones, config, seccion?.id, updateSectionConfig, abierta, onAviso],
  );

  const toggleProducto = useCallback(
    (col: ColeccionConfig, productoId: string) => {
      const existe = col.producto_ids.includes(productoId);
      if (!existe && col.producto_ids.length >= MAX_PRODUCTOS_HISTORIA) {
        setError(`Máximo ${MAX_PRODUCTOS_HISTORIA} productos por colección.`);
        return;
      }
      const nextIds = existe
        ? col.producto_ids.filter((id) => id !== productoId)
        : [...col.producto_ids, productoId];
      actualizarColeccion(col.id, { producto_ids: nextIds });
    },
    [actualizarColeccion],
  );

  const crearColeccion = useCallback(() => {
    setError(null);
    const id = `coleccion-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const nueva = {
      id,
      tipo_prenda: "detalles" as Categoria,
      nombre: "Nueva colección",
      subtitulo: "",
      descripcion: "",
      imagen: "",
      producto_ids: [],
    } as unknown as ColeccionConfig;
    setNuevaColeccion(nueva);
    colecciones = [...colecciones, nueva];
    const next = { ...config, colecciones: serializarColecciones(colecciones) };
    void updateSectionConfig(seccion?.id ?? "", next);
    setAbierta(id);
    onAviso("Nueva colección creada");
  }, [colecciones, config, seccion?.id, updateSectionConfig, onAviso]);

  const guardarTodo = useCallback(async () => {
    setGuardando(true);
    setError(null);
    try {
      await guardarSecciones(sections);
      onAviso("Secciones publicadas");
    } catch {
      setError("No se pudo publicar");
    } finally {
      setGuardando(false);
    }
  }, [sections, onAviso]);

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Colecciones"
        descripcion="Edita el encabezado, las portadas y los productos de cada colección en la página principal."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Landing" />
        <AdminSeccionTitulo
          titulo="Textos de la sección Colecciones"
          descripcion="Textos superiores y título de la sección de colecciones en la home."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2">
        <AdminCard>
          <AdminCardHeader
            titulo="Texto superior (eyebrow)"
            descripcion="Texto pequeño que aparece arriba del título de colecciones."
          />
          <AdminCardBody>
            <AdminInput
              label="Eyebrow"
              value={(config.eyebrow ?? "") as string}
              onChange={(e) => void actualizarTexto("eyebrow", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Título"
            descripcion="Título principal de la sección de colecciones."
          />
          <AdminCardBody>
            <AdminInput
              label="Título"
              value={(config.title ?? "") as string}
              onChange={(e) => void actualizarTexto("title", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>
      </div>

      <AdminCard>
        <AdminCardHeader
          titulo="Colecciones individuales"
          descripcion="Haz clic en una colección para editar su portada, textos y los productos que muestra."
        />
        <AdminCardBody className="space-y-4">
          {colecciones.map((col) => {
            const estaAbierta = abierta === col.id;
            return (
              <div
                key={col.id}
                className="rounded-xl border border-slate-200 bg-[#FDFBF7] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setAbierta(estaAbierta ? null : col.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-amber-50/40 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    {col.imagen ? (
                      <img
                        src={col.imagen}
                        alt={col.nombre}
                        className="h-12 w-12 rounded-lg object-cover border border-slate-200 bg-white"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-lg border border-dashed border-slate-300 bg-white" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{col.nombre}</p>
                      <p className="text-xs text-slate-500">
                        {col.producto_ids.length} productos seleccionados · {col.subtitulo}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {estaAbierta ? (
                      <span className="text-xs font-semibold text-[#5C162E]">Ocultar</span>
                    ) : (
                      <span className="text-xs font-semibold text-[#5C162E]">Editar</span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        eliminarColeccion(col.id);
                      }}
                      className="h-7 w-7 flex items-center justify-center rounded-full border border-rose-500/40 text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                      title="Eliminar colección"
                      aria-label="Eliminar colección"
                    >
                      ×
                    </button>
                  </div>
                </button>

                {estaAbierta && (
                  <div className="border-t border-slate-200 bg-white p-5 space-y-6">
                    <div className="grid gap-5 sm:grid-cols-2">
                      <AdminInput
                        label="Nombre"
                        value={col.nombre}
                        onChange={(e) => actualizarColeccion(col.id, { nombre: e.target.value })}
                      />
                      <AdminInput
                        label="Subtítulo"
                        value={col.subtitulo}
                        onChange={(e) => actualizarColeccion(col.id, { subtitulo: e.target.value })}
                      />
                    </div>

                    <AdminTextarea
                      label="Descripción"
                      filas={3}
                      value={col.descripcion}
                      onChange={(e) => actualizarColeccion(col.id, { descripcion: e.target.value })}
                    />

                    <div className="space-y-3">
                      <AdminImageUpload
                        etiqueta="Portada de la colección"
                        urlActual={col.imagen}
                        onSubida={(url) => actualizarColeccion(col.id, { imagen: url })}
                      />
                      <AdminInput
                        label="URL de portada (manual)"
                        value={col.imagen}
                        onChange={(e) => actualizarColeccion(col.id, { imagen: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600">
                        Productos dentro de esta colección ({col.producto_ids.length}/
                        {MAX_PRODUCTOS_HISTORIA})
                      </p>
                      <div className="grid max-h-72 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
                        {products.map((p) => {
                          const seleccionado = col.producto_ids.includes(p.id);
                          return (
                            <label
                              key={p.id}
                              className={[
                                "flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-xs transition-colors",
                                seleccionado
                                  ? "border-amber-400 bg-amber-50/60 text-slate-900"
                                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                              ].join(" ")}
                            >
                              <input
                                type="checkbox"
                                checked={seleccionado}
                                disabled={
                                  !seleccionado && col.producto_ids.length >= MAX_PRODUCTOS_HISTORIA
                                }
                                onChange={() => toggleProducto(col, p.id)}
                                className="h-4 w-4 accent-[#5C162E]"
                              />
                              <img
                                src={p.imagen}
                                alt={p.nombre}
                                className="h-9 w-9 shrink-0 rounded object-cover bg-slate-100"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium text-slate-900">{p.nombre}</p>
                                <p className="text-[10px] text-slate-400 capitalize">
                                  {p.categoria}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={crearColeccion}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#FDFBF7]/50 px-5 py-4 text-sm font-semibold text-slate-600 hover:bg-amber-50 hover:border-amber-400 hover:text-oro-700 transition-colors"
          >
            +<span>Agregar colección</span>
          </button>
        </AdminCardBody>
        <AdminCardFooter>
          <AdminButtonSecundario
            disabled={guardando}
            onClick={guardarTodo}
            className="text-[10px] px-4 py-2"
          >
            {guardando ? "Publicando…" : "Publicar secciones"}
          </AdminButtonSecundario>
        </AdminCardFooter>
      </AdminCard>

      {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
    </AdminContent>
  );
}
