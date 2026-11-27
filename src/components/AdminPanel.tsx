import { useEffect, useState } from "react";
import type { Producto, SiteConfigMap, PageSection } from "../types";
import {
  CATEGORIAS,
  MATERIAL_GRUPOS,
  OCASIONES,
  formatearPrecio,
  nombreCategoria,
  type MaterialGrupo,
  type Ocasion,
} from "../types";
import { IconoBorrar, IconoCerrar, IconoEditar, IconoMas, IconoCruz } from "./icons";
import ImageUpload from "./ImageUpload";
import ThemeEditor from "./ThemeEditor";
import SectionManager from "./SectionManager";
import GaleriaAdmin from "./GaleriaAdmin";

type TabId = "productos" | "tema" | "secciones" | "imagenes";

interface AdminPanelProps {
  abierto: boolean;
  esAdmin: boolean;
  productos: Producto[];
  editando: Producto | null;
  onClose: () => void;
  onLogout: () => void;
  onSave: (p: Producto) => void;
  onDelete: (id: string) => void;
  onEditandoListo: () => void;
  siteConfig: SiteConfigMap;
  onSiteConfigSave: (updates: Partial<SiteConfigMap>) => Promise<void>;
  sections: PageSection[];
  onSectionToggle: (id: string) => void;
  onSectionReorder: (sections: PageSection[]) => void;
  onSectionUpdateConfig: (id: string, config_data: Record<string, unknown>) => void;
}

interface Formulario {
  id: string;
  nombre: string;
  categoria: Producto["categoria"];
  precio: string;
  material: string;
  descripcion: string;
  imagen: string;
  stock: string;
  materialGrupo: MaterialGrupo;
  ocasion: Ocasion[];
  nuevo: boolean;
  favorito: boolean;
}

const FORM_VACIO: Formulario = {
  id: "",
  nombre: "",
  categoria: "rosarios",
  precio: "",
  material: "",
  descripcion: "",
  imagen: "",
  stock: "0",
  materialGrupo: "oro-18k",
  ocasion: ["devocion"],
  nuevo: false,
  favorito: false,
};

const campo =
  "mt-1.5 w-full rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-oro-500 focus:ring-4 focus:ring-oro-400/20";
const etiqueta = "mt-4 block text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "productos", label: "Productos", icon: "✦" },
  { id: "tema", label: "Tema Visual", icon: "◆" },
  { id: "secciones", label: "Secciones", icon: "☰" },
  { id: "imagenes", label: "Imágenes", icon: "▣" },
];

export default function AdminPanel({
  abierto,
  esAdmin,
  productos,
  editando,
  onClose,
  onLogout,
  onSave,
  onDelete,
  onEditandoListo,
  siteConfig,
  onSiteConfigSave,
  sections,
  onSectionToggle,
  onSectionReorder,
  onSectionUpdateConfig,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>("productos");
  const [form, setForm] = useState<Formulario>(FORM_VACIO);
  const [formInicial, setFormInicial] = useState<Formulario>(FORM_VACIO);
  const [formMostrar, setFormMostrar] = useState(false);
  const [errores, setErrores] = useState<string[]>([]);
  const [idBorrando, setIdBorrando] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    if (abierto && esAdmin && editando) {
      const inicial: Formulario = {
        id: editando.id,
        nombre: editando.nombre,
        categoria: editando.categoria,
        precio: String(editando.precio),
        material: editando.material,
        descripcion: editando.descripcion,
        imagen: editando.imagen,
        stock: String(editando.stock ?? 0),
        materialGrupo: editando.materialGrupo ?? "oro-18k",
        ocasion: editando.ocasion?.length ? editando.ocasion : ["devocion"],
        nuevo: editando.nuevo || false,
        favorito: editando.favorito || false,
      };
      setForm(inicial);
      setFormInicial(inicial);
      setFormMostrar(true);
      setActiveTab("productos");
      onEditandoListo();
    }
  }, [abierto, esAdmin, editando, onEditandoListo]);

  useEffect(() => {
    if (!abierto) {
      setFormMostrar(false);
      setErrores([]);
      setForm(FORM_VACIO);
      setIdBorrando(null);
      setActiveTab("productos");
    }
  }, [abierto]);

  if (!abierto) return null;

  if (!esAdmin) {
    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
        <button
          onClick={onClose}
          className="absolute inset-0 cursor-default bg-vino-950/85 backdrop-blur-sm"
        />
        <div className="relative w-full max-w-sm rounded-xl bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-stone-100">
            <IconoCruz className="h-8 w-8 text-stone-400" />
          </div>
          <h3 className="font-display text-xl font-bold text-vino-900">Acceso restringido</h3>
          <p className="mt-3 text-sm text-stone-500">
            Solo los administradores de Epikas pueden acceder a este panel.
          </p>
          <button
            onClick={onClose}
            className="mt-6 w-full rounded-full bg-vino-900 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-oro-200"
          >
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  function validar(): boolean {
    const nuevosErrores: string[] = [];
    if (!form.nombre.trim()) nuevosErrores.push("El nombre es obligatorio");
    if (!form.precio || isNaN(Number(form.precio)) || Number(form.precio) <= 0)
      nuevosErrores.push("El precio debe ser un número positivo");
    if (!form.imagen.trim()) nuevosErrores.push("Agrega una imagen antes de guardar");
    setErrores(nuevosErrores);
    return nuevosErrores.length === 0;
  }

  function manejarEnvio(e: React.FormEvent) {
    e.preventDefault();
    if (!validar()) return;

    const producto: Producto = {
      id: form.id,
      nombre: form.nombre.trim(),
      categoria: form.categoria,
      precio: Number(form.precio),
      material: form.material.trim(),
      descripcion: form.descripcion.trim(),
      imagen: form.imagen.trim(),
      stock: Math.max(0, Number(form.stock) || 0),
      materialGrupo: form.materialGrupo,
      ocasion: form.ocasion,
      nuevo: form.nuevo,
      favorito: form.favorito,
    };

    onSave(producto);
    setGuardado(true);
    setFormMostrar(false);
    setForm(FORM_VACIO);
    setFormInicial(FORM_VACIO);
  }

  function iniciarEdicion(p: Producto) {
    const inicial: Formulario = {
      id: p.id,
      nombre: p.nombre,
      categoria: p.categoria,
      precio: String(p.precio),
      material: p.material,
      descripcion: p.descripcion,
      imagen: p.imagen,
      stock: String(p.stock ?? 0),
      materialGrupo: p.materialGrupo ?? "oro-18k",
      ocasion: p.ocasion?.length ? p.ocasion : ["devocion"],
      nuevo: p.nuevo || false,
      favorito: p.favorito || false,
    };
    setForm(inicial);
    setFormInicial(inicial);
    setFormMostrar(true);
    setErrores([]);
  }

  function cancelarEdicion() {
    setFormMostrar(false);
    setForm(FORM_VACIO);
    setFormInicial(FORM_VACIO);
  }

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto">
      <div className="min-h-full bg-vino-950/95 backdrop-blur-sm">
        <div className="mx-auto max-w-5xl px-5 py-8 lg:px-8">
          {/* Header */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-marfil-50 sm:text-3xl">
                Panel de Administración
              </h2>
              <p className="mt-1 text-xs text-marfil-100/50 sm:text-sm">
                Gestiona productos, tema visual y secciones
              </p>
            </div>
            <div className="flex gap-2 self-end sm:gap-3">
              <button
                onClick={onLogout}
                className="rounded-full border border-oro-400/40 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950 sm:px-5 sm:py-2.5 sm:text-xs sm:tracking-[0.16em]"
              >
                Cerrar sesión
              </button>
              <button
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition hover:border-oro-400 hover:bg-oro-400 hover:text-vino-950 sm:h-11 sm:w-11"
              >
                <IconoCerrar className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="mb-6 flex gap-1 rounded-xl border border-oro-400/20 bg-vino-900/40 p-1 sm:mb-8">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  const sucio = formMostrar && JSON.stringify(form) !== JSON.stringify(formInicial);
                  if (
                    sucio &&
                    !window.confirm(
                      "Tienes cambios sin guardar. ¿Descartarlos y cambiar de pestaña?",
                    )
                  ) {
                    return;
                  }
                  setActiveTab(tab.id);
                  setFormMostrar(false);
                }}
                className={`flex-1 rounded-lg px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] transition sm:px-5 sm:py-3 sm:text-sm sm:tracking-[0.12em] ${
                  activeTab === tab.id
                    ? "bg-oro-400 text-vino-950 shadow-lg"
                    : "text-marfil-100/60 hover:text-marfil-50"
                }`}
              >
                <span className="mr-1 sm:mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === "productos" && (
            <>
              {formMostrar ? (
                <form
                  onSubmit={manejarEnvio}
                  className="rounded-xl border border-stone-200 bg-white p-4 sm:p-8"
                >
                  <h3 className="font-display text-xl font-bold text-vino-900">
                    {form.id ? "Editar producto" : "Nuevo producto"}
                  </h3>

                  {errores.length > 0 && (
                    <div className="mt-4 rounded-lg bg-red-50 p-4">
                      {errores.map((err, i) => (
                        <p key={i} className="text-sm text-red-600">
                          {err}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="admin-nombre" className={etiqueta}>
                        Nombre *
                      </label>
                      <input
                        id="admin-nombre"
                        type="text"
                        value={form.nombre}
                        onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                        className={campo}
                        placeholder="Rosario Luz de María"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-categoria" className={etiqueta}>
                        Categoría
                      </label>
                      <select
                        id="admin-categoria"
                        value={form.categoria}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            categoria: e.target.value as Producto["categoria"],
                          }))
                        }
                        className={campo}
                      >
                        {CATEGORIAS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="admin-precio" className={etiqueta}>
                        Precio base (USD) *
                      </label>
                      <input
                        id="admin-precio"
                        type="number"
                        value={form.precio}
                        onChange={(e) => setForm((p) => ({ ...p, precio: e.target.value }))}
                        className={campo}
                        placeholder="549"
                        min="1"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-material" className={etiqueta}>
                        Material
                      </label>
                      <input
                        id="admin-material"
                        type="text"
                        value={form.material}
                        onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))}
                        className={campo}
                        placeholder="Plata .925 · baño de oro"
                      />
                      <p className="mt-1 text-[11px] text-stone-400">
                        Texto exacto que verá el cliente.
                      </p>
                    </div>
                    <div>
                      <label htmlFor="admin-stock" className={etiqueta}>
                        Stock (unidades)
                      </label>
                      <input
                        id="admin-stock"
                        type="number"
                        min="0"
                        value={form.stock}
                        onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                        className={campo}
                        placeholder="6"
                      />
                      <p className="mt-1 text-[11px] text-stone-400">
                        0 = Agotado: se deshabilita la compra.
                      </p>
                    </div>
                    <div>
                      <label htmlFor="admin-material-grupo" className={etiqueta}>
                        Grupo de material
                      </label>
                      <select
                        id="admin-material-grupo"
                        value={form.materialGrupo}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, materialGrupo: e.target.value as MaterialGrupo }))
                        }
                        className={campo}
                      >
                        {MATERIAL_GRUPOS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className={etiqueta}>Ocasiones</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {OCASIONES.map((o) => (
                          <label
                            key={o.id}
                            htmlFor={`admin-ocasion-${o.id}`}
                            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-200 px-3 py-1.5 text-[11px] font-medium text-stone-700 has-[:checked]:border-oro-500 has-[:checked]:bg-oro-500/10"
                          >
                            <input
                              id={`admin-ocasion-${o.id}`}
                              type="checkbox"
                              checked={form.ocasion.includes(o.id)}
                              onChange={(e) =>
                                setForm((p) => ({
                                  ...p,
                                  ocasion: e.target.checked
                                    ? [...p.ocasion, o.id]
                                    : p.ocasion.filter((x) => x !== o.id),
                                }))
                              }
                              className="h-3.5 w-3.5 accent-[#D4AF37]"
                            />
                            {o.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <label htmlFor="admin-descripcion" className={etiqueta}>
                      Descripción
                    </label>
                    <textarea
                      id="admin-descripcion"
                      value={form.descripcion}
                      onChange={(e) => setForm((p) => ({ ...p, descripcion: e.target.value }))}
                      className={`${campo} min-h-[100px] resize-y`}
                      placeholder="Material + significado + bendición..."
                    />
                    <p className="mt-1 text-[11px] text-stone-400">
                      Así se verá en la ficha del catálogo.
                    </p>
                  </div>

                  <div className="mt-5 rounded-xl border border-oro-500/30 bg-vino-950 p-4 text-marfil-100">
                    <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-oro-300">
                      Vista previa en vivo
                    </p>
                    <div className="mt-3 flex items-center gap-4">
                      <div className="cathedral-arch flex h-20 w-16 shrink-0 items-center justify-center bg-vino-900 text-2xl text-oro-400">
                        {form.imagen ? (
                          <img
                            src={form.imagen}
                            alt="Vista previa"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          "✝"
                        )}
                      </div>
                      <div>
                        <p className="font-display text-sm text-white">
                          {form.nombre || "Nombre de la pieza"}
                        </p>
                        <p className="text-[11px] text-oro-200">{form.material || "Material"}</p>
                        <p className="mt-1 text-xs font-semibold text-white">
                          {form.precio
                            ? `Bs. ${Number(form.precio).toLocaleString("es-VE")}`
                            : "Bs. —"}
                        </p>
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-oro-300">
                          {Number(form.stock) > 0 ? "Disponible" : "Agotado"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <label className={etiqueta}>Imagen</label>
                    <ImageUpload
                      productoId={form.id || "nuevo-" + Date.now()}
                      imagenActual={form.imagen}
                      onImagenSubida={(url) => setForm((p) => ({ ...p, imagen: url }))}
                      onImagenEliminada={() => setForm((p) => ({ ...p, imagen: "" }))}
                    />
                  </div>

                  <div className="mt-5 flex flex-wrap gap-6">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-tinta/70">
                      <input
                        type="checkbox"
                        checked={form.nuevo}
                        onChange={(e) => setForm((p) => ({ ...p, nuevo: e.target.checked }))}
                        className="h-4 w-4 rounded border-tinta/30 text-oro-500"
                      />
                      Marcar como nuevo
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-tinta/70">
                      <input
                        type="checkbox"
                        checked={form.favorito}
                        onChange={(e) => setForm((p) => ({ ...p, favorito: e.target.checked }))}
                        className="h-4 w-4 rounded border-tinta/30 text-oro-500"
                      />
                      Favorito del admin
                    </label>
                  </div>

                  <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:gap-4">
                    <button
                      type="submit"
                      className="rounded-full bg-oro-400 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-vino-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-oro-300 sm:px-8 sm:text-sm"
                    >
                      {form.id ? "Guardar cambios" : "Agregar producto"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelarEdicion}
                      className="rounded-full border border-stone-300 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500 transition hover:border-stone-400 sm:px-8 sm:text-sm"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="mb-6 flex justify-end">
                    <button
                      onClick={() => {
                        setForm(FORM_VACIO);
                        setFormInicial(FORM_VACIO);
                        setFormMostrar(true);
                        setErrores([]);
                      }}
                      className="flex items-center gap-2 rounded-full bg-oro-400 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-vino-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-oro-300 sm:px-6 sm:py-3 sm:text-sm sm:tracking-[0.16em]"
                    >
                      <IconoMas className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      Nuevo producto
                    </button>
                  </div>

                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto rounded-xl border border-oro-400/20 sm:block">
                    <table className="w-full">
                      <thead className="bg-vino-900/50">
                        <tr>
                          <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-oro-300">
                            Producto
                          </th>
                          <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-oro-300">
                            Categoría
                          </th>
                          <th className="px-5 py-4 text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-oro-300">
                            Precio
                          </th>
                          <th className="px-5 py-4 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-oro-300">
                            Etiquetas
                          </th>
                          <th className="px-5 py-4 text-right text-[11px] font-semibold uppercase tracking-[0.2em] text-oro-300">
                            Acciones
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 bg-white">
                        {productos.map((p) => (
                          <tr key={p.id} className="group">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-4">
                                {p.imagen && (
                                  <img
                                    src={p.imagen}
                                    alt={p.nombre}
                                    className="h-12 w-12 rounded-lg object-cover"
                                  />
                                )}
                                <div>
                                  <p className="font-medium text-vino-900">{p.nombre}</p>
                                  <p className="text-xs text-stone-500">{p.material}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-sm text-stone-600">
                              {nombreCategoria(p.categoria)}
                            </td>
                            <td className="px-5 py-4 text-sm font-semibold text-vino-800">
                              {formatearPrecio(p.precio)}
                            </td>
                            <td className="px-5 py-4 text-center">
                              <div className="flex justify-center gap-2">
                                {p.nuevo && (
                                  <span className="rounded-full bg-oro-400 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-vino-950">
                                    Nuevo
                                  </span>
                                )}
                                {p.favorito && (
                                  <span className="rounded-full border border-oro-400/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-oro-600">
                                    Favorito
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => iniciarEdicion(p)}
                                  className="flex h-9 items-center gap-1.5 rounded-full bg-stone-100 px-3 text-[11px] font-semibold text-stone-700 transition hover:bg-oro-400 hover:text-vino-950"
                                  title="Editar"
                                >
                                  <IconoEditar className="h-4 w-4" />
                                  Editar
                                </button>
                                <button
                                  onClick={() => setIdBorrando(p.id)}
                                  className="flex h-9 items-center gap-1.5 rounded-full border border-vino-600/30 px-3 text-[11px] font-semibold text-vino-700 transition hover:bg-vino-600 hover:text-white"
                                  title="Eliminar"
                                >
                                  <IconoBorrar className="h-4 w-4" />
                                  Eliminar
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {productos.length === 0 && (
                      <div className="py-16 text-center">
                        <p className="text-stone-500">
                          Aún no hay piezas. Crea la primera para probar el catálogo.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Mobile cards */}
                  <div className="space-y-3 sm:hidden">
                    {productos.map((p) => (
                      <div key={p.id} className="rounded-xl border border-stone-200 bg-white p-4">
                        <div className="flex items-start gap-3">
                          {p.imagen && (
                            <img
                              src={p.imagen}
                              alt={p.nombre}
                              className="h-14 w-14 rounded-lg object-cover"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-vino-900 truncate">{p.nombre}</p>
                            <p className="text-xs text-stone-500">{p.material}</p>
                            <div className="mt-1 flex items-center gap-2">
                              <span className="text-sm font-semibold text-vino-800">
                                {formatearPrecio(p.precio)}
                              </span>
                              <span className="text-[10px] text-stone-400">
                                {nombreCategoria(p.categoria)}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {p.nuevo && (
                                <span className="rounded-full bg-oro-400 px-2 py-0.5 text-[9px] font-bold uppercase text-vino-950">
                                  Nuevo
                                </span>
                              )}
                              {p.favorito && (
                                <span className="rounded-full border border-oro-400/50 px-2 py-0.5 text-[9px] font-bold uppercase text-oro-600">
                                  Favorito
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => iniciarEdicion(p)}
                              className="flex h-9 items-center gap-1 rounded-full bg-stone-100 px-2.5 text-[10px] font-semibold text-stone-700"
                              title="Editar"
                            >
                              <IconoEditar className="h-3.5 w-3.5" />
                              Editar
                            </button>
                            <button
                              onClick={() => setIdBorrando(p.id)}
                              className="flex h-9 items-center gap-1 rounded-full border border-vino-600/30 px-2.5 text-[10px] font-semibold text-vino-700"
                              title="Eliminar"
                            >
                              <IconoBorrar className="h-3.5 w-3.5" />
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {productos.length === 0 && (
                      <div className="py-16 text-center">
                        <p className="text-stone-500">
                          Aún no hay piezas. Crea la primera para probar el catálogo.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === "tema" && (
            <ThemeEditor config={siteConfig} onSave={onSiteConfigSave} onClose={() => {}} />
          )}

          {activeTab === "secciones" && (
            <SectionManager
              sections={sections}
              onToggle={onSectionToggle}
              onReorder={onSectionReorder}
              onUpdateConfig={onSectionUpdateConfig}
              onClose={() => {}}
            />
          )}

          {activeTab === "imagenes" && <GaleriaAdmin />}
        </div>

        {guardado && (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 z-[95] -translate-x-1/2 rounded-full bg-oro-400 px-6 py-3 text-xs font-bold uppercase tracking-wider text-vino-950 shadow-xl"
          >
            Cambios guardados
          </div>
        )}

        {idBorrando && (
          <div className="fixed inset-0 z-[96] flex items-center justify-center p-4">
            <button
              aria-label="Cerrar confirmación"
              onClick={() => setIdBorrando(null)}
              className="absolute inset-0 cursor-default bg-vino-950/85 backdrop-blur-sm"
            />
            <div
              role="dialog"
              aria-modal="true"
              className="relative w-full max-w-sm rounded-xl bg-white p-7 text-center shadow-2xl"
            >
              <h3 className="font-display text-xl font-bold text-vino-900">
                ¿Eliminar esta pieza?
              </h3>
              <p className="mt-2 text-sm text-stone-500">
                La pieza dejará de mostrarse en el catálogo. Esta acción no se puede deshacer.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  onClick={() => setIdBorrando(null)}
                  className="rounded-full border border-stone-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-600"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    onDelete(idBorrando);
                    setIdBorrando(null);
                  }}
                  className="rounded-full bg-vino-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-oro-200"
                >
                  Eliminar pieza
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
