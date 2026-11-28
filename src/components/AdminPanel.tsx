import { useEffect, useState, type ComponentType } from "react";
import type { Producto, PageSection } from "../types";
import {
  CATEGORIAS,
  MATERIAL_GRUPOS,
  OCASIONES,
  formatearPrecio,
  nombreCategoria,
  type MaterialGrupo,
  type Ocasion,
} from "../types";
import {
  IconoBorrar,
  IconoCaja,
  IconoCerrar,
  IconoCheck,
  IconoCruz,
  IconoEditar,
  IconoEscudo,
  IconoGema,
  IconoMas,
  IconoOrdenar,
} from "./icons";
import ImageUpload from "./ImageUpload";
import SectionManager from "./SectionManager";
import GaleriaAdmin from "./GaleriaAdmin";
import { urlImagen } from "../lib/galeria";

type TabId = "productos" | "secciones" | "imagenes";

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
  /** Galería completa; la primera URL es la portada. */
  imagenes: string[];
  valoraciones: NonNullable<Producto["valoraciones"]>;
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
  imagenes: [],
  valoraciones: [],
  stock: "0",
  materialGrupo: "oro-18k",
  ocasion: ["devocion"],
  nuevo: false,
  favorito: false,
};

/** Estrella SVG (sin emoji) para el resumen de valoraciones del formulario. */
function EstrellaAdmin({ llena }: { llena: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label="Estrella"
      className={`h-3.5 w-3.5 ${llena ? "text-oro-500" : "text-stone-300"}`}
      fill="currentColor"
    >
      <path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45l-5.8 3.05 1.1-6.45-4.7-4.6 6.5-.95L12 2.6Z" />
    </svg>
  );
}

const campo =
  "mt-1.5 min-h-11 w-full rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none transition-all duration-200 placeholder:text-stone-400 focus:border-oro-500 focus:ring-4 focus:ring-oro-400/20 motion-reduce:transition-none";
const etiqueta = "block text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-500";
const etiquetaOscura = "block text-[11px] font-semibold uppercase tracking-[0.2em] text-oro-300";

/** Mismo ancho para las tres pestañas: evita saltos de layout al cambiar de sección. */
const ANCHO_CONTENIDO = "mx-auto w-full max-w-5xl";

const BOTON_PRIMARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-oro-400 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-vino-950 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-oro-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/40 active:translate-y-0 motion-reduce:transition-none sm:px-8 sm:text-sm";
const BOTON_SECUNDARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-stone-300 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-stone-600 transition-all duration-200 hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-stone-300/40 motion-reduce:transition-none sm:px-8 sm:text-sm";

const TABS: {
  id: TabId;
  label: string;
  icono: ComponentType<{ className?: string }>;
  descripcion: string;
}[] = [
  {
    id: "productos",
    label: "Productos",
    icono: IconoGema,
    descripcion: "Crea, edita y organiza las piezas del catálogo",
  },
  {
    id: "secciones",
    label: "Secciones",
    icono: IconoOrdenar,
    descripcion: "Edita los textos y el orden de la web",
  },
  {
    id: "imagenes",
    label: "Imágenes",
    icono: IconoCaja,
    descripcion: "Sube, copia y elimina las fotos del catálogo",
  },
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
  const [nuevaImagen, setNuevaImagen] = useState("");
  const [nuevaValoracion, setNuevaValoracion] = useState({
    autor: "",
    estrellas: "5",
    comentario: "",
  });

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
        imagenes: editando.imagenes?.length
          ? [...editando.imagenes]
          : editando.imagen
            ? [editando.imagen]
            : [],
        valoraciones: editando.valoraciones ?? [],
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
      setFormInicial(FORM_VACIO);
      setIdBorrando(null);
      setActiveTab("productos");
      setGuardado(false);
      setNuevaImagen("");
      setNuevaValoracion({ autor: "", estrellas: "5", comentario: "" });
    }
  }, [abierto]);

  useEffect(() => {
    if (!guardado) return;
    const temporizador = window.setTimeout(() => setGuardado(false), 2600);
    return () => window.clearTimeout(temporizador);
  }, [guardado]);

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
            className="mt-6 min-h-11 w-full rounded-full bg-vino-900 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-oro-200 transition-all duration-200 hover:bg-vino-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-vino-900/30 motion-reduce:transition-none"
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

  function anadirImagen() {
    const url = nuevaImagen.trim();
    if (!url) return;
    setForm((p) => {
      const imagenes = p.imagenes.includes(url) ? p.imagenes : [...p.imagenes, url];
      return {
        ...p,
        imagenes,
        imagen: p.imagen.trim() ? p.imagen : imagenes[0],
      };
    });
    setNuevaImagen("");
  }

  function quitarImagen(indice: number) {
    setForm((p) => {
      const imagenes = p.imagenes.filter((_, i) => i !== indice);
      return {
        ...p,
        imagenes,
        imagen: indice === 0 ? (imagenes[0] ?? "") : p.imagen,
      };
    });
  }

  function anadirValoracion() {
    const estrellas = Math.min(5, Math.max(1, Number(nuevaValoracion.estrellas) || 5));
    setForm((p) => ({
      ...p,
      valoraciones: [
        ...p.valoraciones,
        {
          autor: nuevaValoracion.autor.trim() || "Anónimo",
          estrellas,
          comentario: nuevaValoracion.comentario.trim() || undefined,
          fecha: new Date().toISOString(),
        },
      ],
    }));
    setNuevaValoracion({ autor: "", estrellas: "5", comentario: "" });
  }

  function quitarValoracion(indice: number) {
    setForm((p) => ({ ...p, valoraciones: p.valoraciones.filter((_, i) => i !== indice) }));
  }

  function manejarEnvio(e: React.FormEvent) {
    e.preventDefault();
    if (!validar()) return;

    const imagenes = form.imagenes.filter(Boolean);
    if (form.imagen.trim() && !imagenes.includes(form.imagen.trim())) {
      imagenes.unshift(form.imagen.trim());
    }

    const producto: Producto = {
      id: form.id,
      nombre: form.nombre.trim(),
      categoria: form.categoria,
      precio: Number(form.precio),
      material: form.material.trim(),
      descripcion: form.descripcion.trim(),
      imagen: form.imagen.trim(),
      imagenes,
      valoraciones: form.valoraciones,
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
      imagenes: p.imagenes?.length ? [...p.imagenes] : p.imagen ? [p.imagen] : [],
      valoraciones: p.valoraciones ?? [],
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

  const activo = TABS.find((t) => t.id === activeTab);

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-vino-950/97 backdrop-blur-sm">
      <div className="mx-auto flex min-h-full w-full max-w-[1700px] flex-col lg:flex-row">
        {/* Menú lateral */}
        <aside className="flex shrink-0 flex-col border-b border-oro-400/20 bg-vino-900/60 px-5 py-6 lg:w-72 lg:border-b-0 lg:border-r lg:px-6 lg:py-10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-oro-400">
                Epikas Atelier
              </p>
              <h2 className="mt-1 font-display text-2xl text-marfil-50">Panel de administración</h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar panel"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-oro-400/40 text-oro-300 transition-all duration-200 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
            >
              <IconoCerrar className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-marfil-100/60">
            Todo lo que editas aquí se guarda en la web al instante.
          </p>

          <nav className="mt-6 flex gap-2 overflow-x-auto pb-2 lg:mt-10 lg:flex-col lg:gap-2 lg:overflow-visible lg:pb-0">
            {TABS.map((tab) => {
              const IconoTab = tab.icono;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    const sucio =
                      formMostrar && JSON.stringify(form) !== JSON.stringify(formInicial);
                    if (
                      sucio &&
                      !window.confirm(
                        "Tienes cambios sin guardar. ¿Descartarlos y cambiar de sección?",
                      )
                    ) {
                      return;
                    }
                    setActiveTab(tab.id);
                    setFormMostrar(false);
                  }}
                  aria-current={activeTab === tab.id ? "page" : undefined}
                  className={`min-h-11 min-w-max rounded-xl border px-4 py-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none lg:min-w-0 lg:w-full lg:px-4 lg:py-4 ${
                    activeTab === tab.id
                      ? "border-oro-400 bg-oro-400 text-vino-950 shadow-lg"
                      : "border-oro-400/20 text-marfil-100 hover:border-oro-400/60 hover:bg-vino-900"
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em]">
                    <IconoTab className="h-4 w-4 shrink-0" />
                    {tab.label}
                  </span>
                  <span
                    className={`mt-1.5 hidden text-[11px] leading-snug lg:block ${
                      activeTab === tab.id ? "text-vino-900/70" : "text-marfil-100/50"
                    }`}
                  >
                    {tab.descripcion}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 rounded-xl border border-oro-400/20 bg-vino-950/60 p-4 lg:mt-auto">
            <div className="flex items-center gap-2">
              <IconoEscudo className="h-4 w-4 shrink-0 text-oro-400" />
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-oro-400">
                Acceso seguro
              </p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-marfil-100/60">
              Solo los correos autorizados pueden entrar aquí. Las imágenes y los datos están
              protegidos por reglas de Firebase.
            </p>
            <button
              onClick={onLogout}
              className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-full border border-oro-400/40 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-oro-300 transition-all duration-200 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
            >
              Cerrar sesión
            </button>
          </div>
        </aside>

        {/* Contenido */}
        <main className="min-w-0 flex-1 px-5 py-6 lg:px-10 lg:py-10">
          <div className={`${ANCHO_CONTENIDO} mb-7 border-b border-oro-400/15 pb-6`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-oro-400">
              Administración
            </p>
            <h3 className="mt-1.5 font-display text-2xl text-marfil-50 sm:text-3xl">
              {activo?.label}
            </h3>
            <p className="mt-2 text-sm text-marfil-100/60">{activo?.descripcion}</p>
          </div>

          {/* Tab Content */}
          {activeTab === "productos" && (
            <div className={ANCHO_CONTENIDO}>
              {formMostrar ? (
                <form
                  onSubmit={manejarEnvio}
                  className="w-full rounded-xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8"
                >
                  <h3 className="font-display text-xl font-bold text-vino-900">
                    {form.id ? "Editar producto" : "Nuevo producto"}
                  </h3>

                  {errores.length > 0 && (
                    <div
                      role="alert"
                      className="mt-5 space-y-1 rounded-lg border border-red-200 bg-red-50 p-4"
                    >
                      {errores.map((err, i) => (
                        <p key={i} className="text-sm text-red-600">
                          {err}
                        </p>
                      ))}
                    </div>
                  )}

                  <p className="mt-7 border-b border-stone-200 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400">
                    Datos de la pieza
                  </p>
                  <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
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

                  <div className="mt-6">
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

                  <div className="mt-6 rounded-xl border border-oro-500/30 bg-vino-950 p-4 text-marfil-100 sm:p-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-oro-300">
                      Vista previa en vivo
                    </p>
                    <div className="mt-3 flex items-center gap-4">
                      <div className="cathedral-arch flex h-20 w-16 shrink-0 items-center justify-center bg-vino-900 text-2xl text-oro-400">
                        {form.imagen ? (
                          <img
                            src={urlImagen(form.imagen)}
                            alt="Vista previa"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <IconoCruz className="h-8 w-8" />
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

                  <div className="mt-6">
                    <label className={etiqueta}>Imagen</label>
                    <ImageUpload
                      productoId={form.id || "nuevo-" + Date.now()}
                      imagenActual={form.imagen}
                      onImagenSubida={(url) =>
                        setForm((p) => ({
                          ...p,
                          imagen: url,
                          imagenes: p.imagenes.length ? [url, ...p.imagenes.slice(1)] : [url],
                        }))
                      }
                      onImagenEliminada={() =>
                        setForm((p) => ({ ...p, imagen: "", imagenes: p.imagenes.slice(1) }))
                      }
                    />
                  </div>

                  {/* Galería: varias URLs; la primera se usa como portada. */}
                  <div className="mt-6 rounded-lg border border-oro-500/30 bg-vino-950/60 p-4">
                    <p className={etiquetaOscura}>Galería de imágenes</p>
                    <p className="mt-1 text-[11px] text-marfil-100/60">
                      La primera imagen de la lista es la portada de la pieza.
                    </p>
                    {form.imagenes.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {form.imagenes.map((url, i) => (
                          <li
                            key={`${url}-${i}`}
                            className="flex items-center gap-2 rounded-lg border border-oro-400/20 bg-vino-900/70 px-3 py-2"
                          >
                            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-oro-300">
                              {i === 0 ? "Portada" : `#${i + 1}`}
                            </span>
                            <span
                              className="min-w-0 flex-1 truncate text-xs text-marfil-100"
                              title={url}
                            >
                              {url}
                            </span>
                            <button
                              type="button"
                              onClick={() => quitarImagen(i)}
                              aria-label={`Quitar imagen ${i + 1}`}
                              title="Quitar imagen"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-oro-400/30 text-oro-300 transition hover:bg-vino-600 hover:text-white"
                            >
                              <IconoBorrar className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <span className="sr-only">Añadir imagen</span>
                      <input
                        id="admin-nueva-imagen"
                        aria-label="Añadir imagen"
                        type="url"
                        value={nuevaImagen}
                        onChange={(e) => setNuevaImagen(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            anadirImagen();
                          }
                        }}
                        placeholder="https://.../imagen.webp"
                        className="min-h-11 flex-1 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none placeholder:text-stone-400 focus:border-oro-500"
                      />
                      <button
                        type="button"
                        onClick={anadirImagen}
                        aria-label="Agregar imagen a la galería"
                        className={BOTON_SECUNDARIO}
                      >
                        <IconoMas className="h-4 w-4" />
                        Añadir
                      </button>
                    </div>
                  </div>

                  {/* Valoraciones: autor, estrellas (1-5) y comentario opcional. */}
                  <div className="mt-6 rounded-lg border border-oro-500/30 bg-vino-950/60 p-4">
                    <p className={etiquetaOscura}>Valoraciones</p>
                    {form.valoraciones.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {form.valoraciones.map((v, i) => (
                          <li
                            key={`${v.autor}-${i}`}
                            className="flex items-start gap-3 rounded-lg border border-oro-400/20 bg-vino-900/70 px-3 py-2"
                            data-testid="valoracion-form"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="flex items-center gap-0.5">
                                  {Array.from({ length: 5 }, (_, n) => (
                                    <EstrellaAdmin key={n} llena={n < v.estrellas} />
                                  ))}
                                </span>
                                <span className="text-xs font-semibold text-white">{v.autor}</span>
                              </div>
                              {v.comentario && (
                                <p className="mt-1 text-xs text-marfil-100/60">{v.comentario}</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => quitarValoracion(i)}
                              aria-label={`Quitar valoración de ${v.autor}`}
                              title="Quitar valoración"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-oro-400/30 text-oro-300 transition hover:bg-vino-600 hover:text-white"
                            >
                              <IconoBorrar className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_90px_2fr_auto]">
                      <input
                        aria-label="Autor de la valoración"
                        type="text"
                        value={nuevaValoracion.autor}
                        onChange={(e) =>
                          setNuevaValoracion((v) => ({ ...v, autor: e.target.value }))
                        }
                        placeholder="Autor"
                        className="min-h-11 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none placeholder:text-stone-400 focus:border-oro-500"
                      />
                      <select
                        aria-label="Estrellas de la valoración"
                        value={nuevaValoracion.estrellas}
                        onChange={(e) =>
                          setNuevaValoracion((v) => ({ ...v, estrellas: e.target.value }))
                        }
                        className="min-h-11 rounded-lg border border-stone-200 bg-stone-50 px-3 py-3 text-sm text-stone-900 outline-none focus:border-oro-500"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} estrella{n > 1 ? "s" : ""}
                          </option>
                        ))}
                      </select>
                      <input
                        aria-label="Comentario de la valoración"
                        type="text"
                        value={nuevaValoracion.comentario}
                        onChange={(e) =>
                          setNuevaValoracion((v) => ({ ...v, comentario: e.target.value }))
                        }
                        placeholder="Comentario (opcional)"
                        className="min-h-11 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-900 outline-none placeholder:text-stone-400 focus:border-oro-500"
                      />
                      <button
                        type="button"
                        onClick={anadirValoracion}
                        aria-label="Añadir valoración"
                        className={BOTON_SECUNDARIO}
                      >
                        <IconoMas className="h-4 w-4" />
                        Añadir
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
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

                  <div className="mt-6 flex flex-col gap-3 border-t border-stone-200 pt-6 sm:mt-8 sm:flex-row sm:gap-4">
                    <button type="submit" className={`${BOTON_PRIMARIO} w-full sm:w-auto`}>
                      {form.id ? "Guardar cambios" : "Agregar producto"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelarEdicion}
                      className={`${BOTON_SECUNDARIO} w-full sm:w-auto`}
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
                      className={BOTON_PRIMARIO}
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
                                    src={urlImagen(p.imagen)}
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
                      <div className="px-5 py-16 text-center">
                        <IconoCaja className="mx-auto h-9 w-9 text-stone-300" />
                        <p className="mt-3 font-medium text-vino-900">Aún no hay piezas</p>
                        <p className="mt-1 text-sm text-stone-500">
                          Crea la primera para probar el catálogo.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Mobile cards */}
                  <div className="space-y-3 sm:hidden">
                    {productos.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md motion-reduce:transition-none"
                      >
                        <div className="flex items-start gap-3">
                          {p.imagen && (
                            <img
                              src={urlImagen(p.imagen)}
                              alt={p.nombre}
                              className="h-14 w-14 shrink-0 rounded-lg object-cover"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-vino-900">{p.nombre}</p>
                            <p className="truncate text-xs text-stone-500">{p.material}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="text-sm font-semibold text-vino-800">
                                {formatearPrecio(p.precio)}
                              </span>
                              <span className="text-[10px] text-stone-400">
                                {nombreCategoria(p.categoria)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {p.nuevo && (
                            <span className="rounded-full bg-oro-400 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-vino-950">
                              Nuevo
                            </span>
                          )}
                          {p.favorito && (
                            <span className="rounded-full border border-oro-400/50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-oro-600">
                              Favorito
                            </span>
                          )}
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-stone-100 pt-4">
                          <button
                            onClick={() => iniciarEdicion(p)}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-stone-100 px-2 text-[11px] font-semibold text-stone-700 transition-all duration-200 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
                            title="Editar"
                          >
                            <IconoEditar className="h-4 w-4" />
                            Editar
                          </button>
                          <button
                            onClick={() => setIdBorrando(p.id)}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-vino-600/30 px-2 text-[11px] font-semibold text-vino-700 transition-all duration-200 hover:bg-vino-600 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-vino-600/30 motion-reduce:transition-none"
                            title="Eliminar"
                          >
                            <IconoBorrar className="h-4 w-4" />
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ))}
                    {productos.length === 0 && (
                      <div className="rounded-xl border border-dashed border-stone-300 px-5 py-14 text-center">
                        <IconoCaja className="mx-auto h-9 w-9 text-stone-300" />
                        <p className="mt-3 font-medium text-vino-900">Aún no hay piezas</p>
                        <p className="mt-1 text-sm text-stone-500">
                          Crea la primera para probar el catálogo.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "secciones" && (
            <div className={ANCHO_CONTENIDO}>
              <SectionManager
                sections={sections}
                productos={productos}
                onToggle={onSectionToggle}
                onReorder={onSectionReorder}
                onUpdateConfig={onSectionUpdateConfig}
              />
            </div>
          )}

          {activeTab === "imagenes" && (
            <div className={ANCHO_CONTENIDO}>
              <GaleriaAdmin />
            </div>
          )}
        </main>

        {guardado && (
          <div
            role="status"
            className="fixed bottom-6 left-1/2 z-[95] flex -translate-x-1/2 items-center gap-2 rounded-full bg-oro-400 px-6 py-3 text-xs font-bold uppercase tracking-wider text-vino-950 shadow-xl"
          >
            <IconoCheck className="h-4 w-4 shrink-0" />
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
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  onClick={() => setIdBorrando(null)}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-stone-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-600 transition-all duration-200 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-stone-300/40 motion-reduce:transition-none"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    onDelete(idBorrando);
                    setIdBorrando(null);
                  }}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-vino-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-oro-200 transition-all duration-200 hover:bg-vino-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-vino-900/30 motion-reduce:transition-none"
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
