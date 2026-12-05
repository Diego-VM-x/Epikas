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
  IconoLogo,
  IconoMas,
  IconoDestello,
  IconoSubir,
} from "./icons";
import ImageUpload from "./ImageUpload";
import SectionManager from "./SectionManager";
import GaleriaAdmin from "./GaleriaAdmin";
import { urlImagen } from "../lib/galeria";
import { subirImagen } from "../lib/uploadImage";

type TabId = "productos" | "secciones" | "imagenes";
/** Dos secciones raíz con sus sub-secciones para editar toda la web. */
type AreaId = "landing" | "catalogo";
type SubId =
  | "portada"
  | "colecciones"
  | "nosotros"
  | "sacramentos"
  | "orden"
  | "productos"
  | "textos"
  | "imagenes";

interface SubSeccion {
  id: SubId;
  label: string;
  /** Vista existente a la que delegamos el contenido. */
  vista: TabId;
  descripcion: string;
}

const AREAS: { id: AreaId; label: string; descripcion: string }[] = [
  {
    id: "landing",
    label: "Landing page",
    descripcion: "Portada y secciones de la página principal",
  },
  { id: "catalogo", label: "Catálogo", descripcion: "Piezas, textos y fotografías de la tienda" },
];

const SUBSECCIONES: Record<AreaId, SubSeccion[]> = {
  landing: [
    {
      id: "portada",
      label: "Portada",
      vista: "secciones",
      descripcion: "Textos e imagen de la portada",
    },
    {
      id: "colecciones",
      label: "Colecciones",
      vista: "secciones",
      descripcion: "Colecciones destacadas del inicio",
    },
    {
      id: "nosotros",
      label: "Sobre Epikas",
      vista: "secciones",
      descripcion: "Promesa y testimonio de la marca",
    },
    {
      id: "sacramentos",
      label: "Sacramentos",
      vista: "secciones",
      descripcion: "Pedidos personalizados",
    },
    {
      id: "orden",
      label: "Orden",
      vista: "secciones",
      descripcion: "Orden y visibilidad de las secciones",
    },
  ],
  catalogo: [
    {
      id: "productos",
      label: "Productos",
      vista: "productos",
      descripcion: "Crea, edita y organiza las piezas del catálogo",
    },
    {
      id: "textos",
      label: "Textos",
      vista: "secciones",
      descripcion: "Encabezado, búsqueda y filtros del catálogo",
    },
    {
      id: "imagenes",
      label: "Imágenes",
      vista: "imagenes",
      descripcion: "Sube, copia y elimina las fotos del catálogo",
    },
  ],
};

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
  /** `contain` muestra la foto completa; `cover` rellena el marco. */
  imagen_fit: "contain" | "cover";
  valoraciones: NonNullable<Producto["valoraciones"]>;
  stock: string;
  materialGrupo: MaterialGrupo;
  ocasion: Ocasion[];
  nuevo: boolean;
  favorito: boolean;
  /** Slug público de la ficha (/catalogo/:slug). */
  slug: string;
  /** Texto breve y ampliado que se muestran en la ficha de producto. */
  descripcionCorta: string;
  descripcionLarga: string;
  /** Bloques informativos de la ficha tipo Amazon. */
  materiales: string;
  medidas: string;
  cuidados: string;
  envio: string;
  /** Controla la insignia "Destacado" y la pieza de demostración. */
  destacado: boolean;
  esEjemplo: boolean;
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
  imagen_fit: "contain",
  valoraciones: [],
  stock: "0",
  materialGrupo: "cuentas",
  ocasion: ["devocion"],
  nuevo: false,
  favorito: false,
  slug: "",
  descripcionCorta: "",
  descripcionLarga: "",
  materiales: "",
  medidas: "",
  cuidados: "",
  envio: "",
  destacado: false,
  esEjemplo: false,
};

/* Superficies y controles del panel: mismo lenguaje visual que la web pública. */
const campo =
  "mt-2 min-h-11 w-full rounded-lg border border-oro-400/20 bg-vino-950/70 px-4 py-3 text-sm text-marfil-50 outline-none transition-colors duration-200 placeholder:text-marfil-100/35 focus:border-oro-400 focus:ring-4 focus:ring-oro-400/15 motion-reduce:transition-none";
const etiqueta = "block text-[11px] font-semibold uppercase tracking-[0.18em] text-oro-300";
const SUPERFICIE =
  "rounded-lg border border-oro-400/20 bg-gradient-to-br from-vino-900/60 to-vino-950/50 shadow-lg shadow-vino-950/20";

/** Mismo ancho para las tres pestañas: evita saltos de layout al cambiar de sección. */
const ANCHO_CONTENIDO = "mx-auto w-full max-w-5xl";

const BOTON_PRIMARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-oro-400 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-vino-950 shadow-lg shadow-vino-950/30 transition-colors duration-200 hover:bg-oro-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/40 motion-reduce:transition-none sm:text-sm";
const BOTON_SECUNDARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-oro-400/30 bg-vino-900/40 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-marfil-100 transition-colors duration-200 hover:border-oro-400/60 hover:bg-vino-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none sm:text-sm";

const ICONO_AREA: Record<AreaId, ComponentType<{ className?: string }>> = {
  landing: IconoDestello,
  catalogo: IconoGema,
};

/** Componente de la portada que editan algunas sub-secciones. */
const FOCO_SECCION: Partial<Record<SubId, PageSection["component_name"]>> = {
  portada: "Portada",
  colecciones: "Colecciones",
  nosotros: "Nosotros",
  sacramentos: "Sacramentos",
  textos: "Catalogo",
};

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
  const [area, setArea] = useState<AreaId>("catalogo");
  const [subSeccion, setSubSeccion] = useState<SubId>("productos");
  // Vista pública que se delega: se mantiene por compatibilidad con el editor de productos.
  const [activeTab, setActiveTab] = useState<TabId>("productos");
  const [form, setForm] = useState<Formulario>(FORM_VACIO);
  const [formInicial, setFormInicial] = useState<Formulario>(FORM_VACIO);
  const [formMostrar, setFormMostrar] = useState(false);
  const [errores, setErrores] = useState<string[]>([]);
  const [idBorrando, setIdBorrando] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [nuevaImagen, setNuevaImagen] = useState("");
  const [subiendoFotos, setSubiendoFotos] = useState(false);
  const [errorFotos, setErrorFotos] = useState<string | null>(null);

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
        imagen_fit: editando.imagen_fit ?? "contain",
        imagenes: editando.imagenes?.length
          ? [...editando.imagenes]
          : editando.imagen
            ? [editando.imagen]
            : [],
        valoraciones: editando.valoraciones ?? [],
        stock: String(editando.stock ?? 0),
        materialGrupo: editando.materialGrupo ?? "cuentas",
        ocasion: editando.ocasion?.length ? editando.ocasion : ["devocion"],
        nuevo: editando.nuevo || false,
        favorito: editando.favorito || false,
        slug: editando.slug ?? "",
        descripcionCorta: editando.descripcionCorta ?? "",
        descripcionLarga: editando.descripcionLarga ?? "",
        materiales: editando.materiales ?? "",
        medidas: editando.medidas ?? "",
        cuidados: editando.cuidados ?? "",
        envio: editando.envio ?? "",
        destacado: editando.destacado || false,
        esEjemplo: editando.esEjemplo || false,
      };
      setForm(inicial);
      setFormInicial(inicial);
      setFormMostrar(true);
      setArea("catalogo");
      setSubSeccion("productos");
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
      setArea("catalogo");
      setSubSeccion("productos");
      setActiveTab("productos");
      setGuardado(false);
      setNuevaImagen("");
      setErrorFotos(null);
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
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-vino-950 p-4">
        <button onClick={onClose} className="absolute inset-0 cursor-default bg-vino-950/90" />
        <div className="relative w-full max-w-md rounded-lg border border-oro-400/25 bg-[#1F1018] p-8 text-center shadow-2xl shadow-vino-950/60">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-lg border border-oro-400/30 bg-vino-900 text-oro-400">
            <IconoCruz className="h-7 w-7" />
          </div>
          <h3 className="font-display text-xl text-marfil-50">Acceso restringido</h3>
          <p className="mt-3 text-sm leading-relaxed text-marfil-100/60">
            Solo los administradores de Epikas pueden acceder a este panel.
          </p>
          <button
            onClick={onClose}
            className="mt-6 min-h-11 w-full rounded-lg bg-oro-400 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-vino-950 transition-colors duration-200 hover:bg-oro-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/40 motion-reduce:transition-none"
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

  /** Sube varias fotos y las AÑADE a la galería (nunca reemplaza las existentes). */
  async function subirFotos(archivos: File[]) {
    const validos = archivos.filter(
      (a) => a.type.startsWith("image/") && a.size <= 5 * 1024 * 1024,
    );
    if (validos.length === 0) {
      setErrorFotos("Solo imágenes JPG, PNG o WebP de hasta 5 MB");
      return;
    }
    setErrorFotos(null);
    setSubiendoFotos(true);
    const urls: string[] = [];
    try {
      for (const archivo of validos) {
        const url = await subirImagen(archivo, form.id || "nuevo-producto");
        if (url) urls.push(url);
      }
      if (urls.length) {
        setForm((p) => {
          const imagenes = [...p.imagenes];
          for (const url of urls) if (!imagenes.includes(url)) imagenes.push(url);
          return { ...p, imagenes, imagen: p.imagen.trim() ? p.imagen : imagenes[0] };
        });
      } else {
        setErrorFotos("No se pudieron subir las fotos. Revisa tu sesión e inténtalo de nuevo.");
      }
    } catch {
      setErrorFotos("Error inesperado al subir las fotos");
    } finally {
      setSubiendoFotos(false);
    }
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
      imagen_fit: form.imagen_fit,
      imagenes,
      valoraciones: form.valoraciones,
      stock: Math.max(0, Number(form.stock) || 0),
      materialGrupo: form.materialGrupo,
      ocasion: form.ocasion,
      nuevo: form.nuevo,
      favorito: form.favorito,
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      ...(form.descripcionCorta.trim() ? { descripcionCorta: form.descripcionCorta.trim() } : {}),
      ...(form.descripcionLarga.trim() ? { descripcionLarga: form.descripcionLarga.trim() } : {}),
      ...(form.materiales.trim() ? { materiales: form.materiales.trim() } : {}),
      ...(form.medidas.trim() ? { medidas: form.medidas.trim() } : {}),
      ...(form.cuidados.trim() ? { cuidados: form.cuidados.trim() } : {}),
      ...(form.envio.trim() ? { envio: form.envio.trim() } : {}),
      destacado: form.destacado,
      esEjemplo: form.esEjemplo,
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
      imagen_fit: p.imagen_fit ?? "contain",
      imagenes: p.imagenes?.length ? [...p.imagenes] : p.imagen ? [p.imagen] : [],
      valoraciones: p.valoraciones ?? [],
      stock: String(p.stock ?? 0),
      materialGrupo: p.materialGrupo ?? "cuentas",
      ocasion: p.ocasion?.length ? p.ocasion : ["devocion"],
      nuevo: p.nuevo || false,
      favorito: p.favorito || false,
      slug: p.slug ?? "",
      descripcionCorta: p.descripcionCorta ?? "",
      descripcionLarga: p.descripcionLarga ?? "",
      materiales: p.materiales ?? "",
      medidas: p.medidas ?? "",
      cuidados: p.cuidados ?? "",
      envio: p.envio ?? "",
      destacado: p.destacado || false,
      esEjemplo: p.esEjemplo || false,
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

  const areaActual = AREAS.find((a) => a.id === area) ?? AREAS[0];
  const subActual = SUBSECCIONES[area].find((s) => s.id === subSeccion) ?? SUBSECCIONES[area][0];

  const focoSeccion = FOCO_SECCION[subSeccion] ?? null;

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-vino-950 text-marfil-50">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 pb-16 sm:px-8 lg:px-12">
        {/* Cabecera de marca */}
        <header className="border-b border-oro-400/15 pb-6 pt-7 sm:pt-10">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-oro-400/35 bg-vino-900 text-oro-400"
              >
                <IconoLogo className="h-7 w-7" />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-oro-400">
                  Epikas Atelier
                </p>
                <h2 className="mt-1 font-display text-2xl text-marfil-50 sm:text-3xl">
                  Panel de administración
                </h2>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar panel"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-oro-400/30 text-oro-300 transition-colors duration-200 hover:bg-oro-400 hover:text-vino-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
            >
              <IconoCerrar className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-marfil-100/60">
            Todo lo que editas aquí se guarda en la web al instante.
          </p>
        </header>

        {/* Navegación: dos secciones raíz con sus sub-secciones. En móvil
            todo se apila para que quepan las etiquetas sin recortarse. */}
        <div className="mt-6 space-y-4">
          <nav
            aria-label="Secciones del panel"
            className="grid grid-cols-1 gap-1 rounded-lg border border-oro-400/20 bg-vino-900/50 p-1 sm:grid-cols-2"
          >
            {AREAS.map((a) => {
              const IconoArea = ICONO_AREA[a.id];
              return (
                <button
                  key={a.id}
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
                    setArea(a.id);
                    setSubSeccion(SUBSECCIONES[a.id][0].id);
                    setActiveTab(SUBSECCIONES[a.id][0].vista);
                    setFormMostrar(false);
                  }}
                  aria-label={a.label}
                  aria-current={area === a.id ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none ${
                    area === a.id
                      ? "bg-oro-400 text-vino-950 shadow-md shadow-vino-950/30"
                      : "text-marfil-100/65 hover:bg-vino-900 hover:text-marfil-50"
                  }`}
                >
                  <IconoArea className="h-4 w-4 shrink-0" />
                  <span>{a.label}</span>
                </button>
              );
            })}
          </nav>

          <nav aria-label="Sub-secciones" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {SUBSECCIONES[area].map((sub) => (
              <button
                key={sub.id}
                onClick={() => {
                  const sucio = formMostrar && JSON.stringify(form) !== JSON.stringify(formInicial);
                  if (
                    sucio &&
                    !window.confirm(
                      "Tienes cambios sin guardar. ¿Descartarlos y cambiar de sección?",
                    )
                  ) {
                    return;
                  }
                  setSubSeccion(sub.id);
                  setActiveTab(sub.vista);
                  setFormMostrar(false);
                }}
                aria-label={sub.label}
                aria-current={subSeccion === sub.id ? "page" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none ${
                  subSeccion === sub.id
                    ? "border-oro-400 bg-oro-400/15 text-oro-200"
                    : "border-oro-400/25 text-marfil-100/60 hover:border-oro-400/60 hover:text-marfil-50"
                }`}
              >
                {sub.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center justify-between gap-4">
            <p className="hidden items-center gap-2 text-[11px] text-marfil-100/50 lg:flex">
              <IconoEscudo className="h-4 w-4 shrink-0 text-oro-400/80" />
              Acceso seguro
            </p>
            <button
              onClick={onLogout}
              className="ml-auto inline-flex min-h-11 items-center rounded-lg border border-oro-400/25 px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-oro-300 transition-colors duration-200 hover:border-oro-400/60 hover:bg-vino-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        {/* Contenido */}
        <main className="mt-8 flex-1">
          <div className={`${ANCHO_CONTENIDO} mb-7 border-b border-oro-400/15 pb-6`}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-oro-400">
              {areaActual.label}
            </p>
            <h3 className="mt-2 font-display text-2xl text-marfil-50 sm:text-3xl">
              {subActual.label}
            </h3>
            <p className="mt-2 text-sm text-marfil-100/60">{subActual.descripcion}</p>
          </div>

          {activeTab === "productos" && (
            <div className={ANCHO_CONTENIDO}>
              {formMostrar ? (
                <form onSubmit={manejarEnvio} className={`w-full ${SUPERFICIE} p-5 sm:p-8`}>
                  <div className="flex items-center gap-3 border-b border-oro-400/15 pb-5">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-oro-400/10 text-oro-400"
                    >
                      <IconoGema className="h-5 w-5" />
                    </span>
                    <h3 className="font-display text-xl text-marfil-50">
                      {form.id ? "Editar producto" : "Nuevo producto"}
                    </h3>
                  </div>

                  {errores.length > 0 && (
                    <div
                      role="alert"
                      className="mt-5 space-y-1 rounded-lg border border-red-400/35 bg-red-500/10 p-4"
                    >
                      {errores.map((err, i) => (
                        <p key={i} className="text-sm text-red-200">
                          {err}
                        </p>
                      ))}
                    </div>
                  )}

                  <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.2em] text-oro-400/80">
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
                        placeholder="Acero inoxidable · cuentas"
                      />
                      <p className="mt-1 text-[11px] text-marfil-100/45">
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
                      <p className="mt-1 text-[11px] text-marfil-100/45">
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
                      <div className="mt-3 flex flex-wrap gap-2">
                        {OCASIONES.map((o) => (
                          <label
                            key={o.id}
                            htmlFor={`admin-ocasion-${o.id}`}
                            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-oro-400/20 bg-vino-950/40 px-3 py-2 text-[11px] font-medium text-marfil-100/75 transition-colors duration-200 hover:border-oro-400/50 has-[:checked]:border-oro-400/60 has-[:checked]:bg-oro-400/10 has-[:checked]:text-oro-200 motion-reduce:transition-none"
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
                              className="h-4 w-4 accent-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400"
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
                      placeholder="Material + significado de la pieza..."
                    />
                    <p className="mt-1 text-[11px] text-marfil-100/45">
                      Así se verá en la ficha del catálogo.
                    </p>
                  </div>

                  {/* Ficha navegable: todo lo que se ve en /catalogo/:slug */}
                  <div className="mt-8 border-t border-oro-400/15 pt-7">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-oro-400/80">
                      Ficha del producto
                    </p>
                    <p className="mt-1 text-[11px] text-marfil-100/50">
                      Estos textos se muestran ampliados en la ficha de la pieza.
                    </p>
                    <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
                      <div>
                        <label htmlFor="admin-slug" className={etiqueta}>
                          Slug (dirección de la ficha)
                        </label>
                        <input
                          id="admin-slug"
                          type="text"
                          value={form.slug}
                          onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                          className={campo}
                          placeholder="medalla-comunion-acero"
                        />
                        <p className="mt-1 text-[11px] text-marfil-100/45">
                          Si se deja vacío se usa el ID de la pieza.
                        </p>
                      </div>
                      <div>
                        <label htmlFor="admin-materiales" className={etiqueta}>
                          Materiales
                        </label>
                        <input
                          id="admin-materiales"
                          type="text"
                          value={form.materiales}
                          onChange={(e) => setForm((p) => ({ ...p, materiales: e.target.value }))}
                          className={campo}
                          placeholder="Acero inoxidable y cinta de tela."
                        />
                      </div>
                      <div>
                        <label htmlFor="admin-medidas" className={etiqueta}>
                          Medidas
                        </label>
                        <input
                          id="admin-medidas"
                          type="text"
                          value={form.medidas}
                          onChange={(e) => setForm((p) => ({ ...p, medidas: e.target.value }))}
                          className={campo}
                          placeholder="Medalla de 18 mm; cinta ajustable."
                        />
                      </div>
                      <div>
                        <label htmlFor="admin-cuidados" className={etiqueta}>
                          Cuidados
                        </label>
                        <input
                          id="admin-cuidados"
                          type="text"
                          value={form.cuidados}
                          onChange={(e) => setForm((p) => ({ ...p, cuidados: e.target.value }))}
                          className={campo}
                          placeholder="Guarda en un lugar seco. Limpia con un paño suave."
                        />
                      </div>
                      <div>
                        <label htmlFor="admin-envio" className={etiqueta}>
                          Entrega
                        </label>
                        <input
                          id="admin-envio"
                          type="text"
                          value={form.envio}
                          onChange={(e) => setForm((p) => ({ ...p, envio: e.target.value }))}
                          className={campo}
                          placeholder="Coordinamos la entrega por WhatsApp."
                        />
                      </div>
                    </div>
                    <div className="mt-6">
                      <label htmlFor="admin-descripcion-corta" className={etiqueta}>
                        Descripción corta
                      </label>
                      <textarea
                        id="admin-descripcion-corta"
                        value={form.descripcionCorta}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, descripcionCorta: e.target.value }))
                        }
                        className={`${campo} min-h-[72px] resize-y`}
                        placeholder="Medalla de acero para primera comunión."
                      />
                    </div>
                    <div className="mt-6">
                      <label htmlFor="admin-descripcion-larga" className={etiqueta}>
                        Descripción completa
                      </label>
                      <textarea
                        id="admin-descripcion-larga"
                        value={form.descripcionLarga}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, descripcionLarga: e.target.value }))
                        }
                        className={`${campo} min-h-[100px] resize-y`}
                        placeholder="Detalles de la pieza, taller y significado."
                      />
                    </div>
                  </div>

                  <div className="mt-8 rounded-lg border border-oro-400/20 bg-vino-950/60 p-4 sm:p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-oro-400">
                      Vista previa en vivo
                    </p>
                    <div className="mt-4 flex items-center gap-4">
                      <div className="cathedral-arch flex h-20 w-16 shrink-0 items-center justify-center bg-vino-900 text-oro-400">
                        {form.imagen ? (
                          <img
                            src={urlImagen(form.imagen)}
                            alt="Vista previa"
                            className={`h-full w-full ${form.imagen_fit === "cover" ? "object-cover" : "object-contain"}`}
                          />
                        ) : (
                          <IconoCruz className="h-8 w-8" />
                        )}
                      </div>
                      <div>
                        <p className="font-display text-sm text-marfil-50">
                          {form.nombre || "Nombre de la pieza"}
                        </p>
                        <p className="text-[11px] text-oro-200/75">{form.material || "Material"}</p>
                        <p className="mt-1 text-xs font-semibold text-marfil-50">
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

                  <div className="mt-8">
                    <label className={etiqueta}>Imagen</label>
                    <ImageUpload
                      productoId={form.id || "nuevo-" + Date.now()}
                      imagenActual={form.imagen}
                      onImagenSubida={(url) =>
                        setForm((p) => ({
                          ...p,
                          imagen: url,
                          imagenes: [url, ...p.imagenes.filter((imagen) => imagen !== url)],
                        }))
                      }
                      onImagenEliminada={() =>
                        setForm((p) => {
                          const imagenes = p.imagenes.filter((imagen) => imagen !== p.imagen);
                          return { ...p, imagen: imagenes[0] ?? "", imagenes };
                        })
                      }
                    />
                    <label htmlFor="admin-ajuste-imagen" className={`${etiqueta} mt-4`}>
                      Ajuste de imagen
                    </label>
                    <select
                      id="admin-ajuste-imagen"
                      aria-label="Ajuste de imagen"
                      value={form.imagen_fit}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          imagen_fit: e.target.value as "contain" | "cover",
                        }))
                      }
                      className={campo}
                    >
                      <option value="contain">Ver la foto completa (contain)</option>
                      <option value="cover">Rellenar el marco (cover)</option>
                    </select>
                  </div>

                  {/* Galería: varias URLs; la primera se usa como portada. */}
                  <div className="mt-8 rounded-lg border border-oro-400/20 bg-vino-950/50 p-4 sm:p-5">
                    <p className={etiqueta}>Galería de imágenes</p>
                    <p className="mt-1 text-xs text-marfil-100/55">
                      La primera imagen de la lista es la portada de la pieza.
                    </p>
                    {form.imagenes.length > 0 && (
                      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {form.imagenes.map((url, i) => (
                          <li
                            key={`${url}-${i}`}
                            className="flex items-center gap-3 rounded-lg border border-oro-400/15 bg-vino-900/50 p-3"
                          >
                            <img
                              src={urlImagen(url)}
                              alt=""
                              className="h-12 w-12 shrink-0 rounded-lg border border-oro-400/20 object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-oro-300">
                                {i === 0 ? "Portada" : `#${i + 1}`}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-marfil-100/75" title={url}>
                                {url}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => quitarImagen(i)}
                              aria-label={`Quitar imagen ${i + 1}`}
                              title="Quitar imagen"
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-oro-400/25 text-oro-300 transition-colors duration-200 hover:bg-vino-700 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
                            >
                              <IconoBorrar className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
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
                        className="min-h-11 flex-1 rounded-lg border border-oro-400/20 bg-vino-950/70 px-4 py-3 text-sm text-marfil-50 outline-none placeholder:text-marfil-100/35 focus:border-oro-400 focus:ring-4 focus:ring-oro-400/15"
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

                    <div className="mt-4 border-t border-oro-400/15 pt-4">
                      <label
                        htmlFor="admin-fotos-galeria"
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-oro-400/35 bg-vino-900/40 px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-oro-300 transition-colors duration-200 hover:bg-oro-400/10 focus-within:ring-4 focus-within:ring-oro-400/30 motion-reduce:transition-none ${
                          subiendoFotos ? "pointer-events-none opacity-60" : ""
                        }`}
                      >
                        <IconoSubir className="h-4 w-4 shrink-0" />
                        {subiendoFotos ? "Subiendo fotos…" : "Subir fotos desde el equipo"}
                        <input
                          id="admin-fotos-galeria"
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={subiendoFotos}
                          className="sr-only"
                          onChange={(e) => {
                            const archivos = Array.from(e.target.files ?? []);
                            e.target.value = "";
                            if (archivos.length) void subirFotos(archivos);
                          }}
                        />
                      </label>
                      <p className="mt-2 text-[11px] leading-relaxed text-marfil-100/50">
                        Puedes seleccionar varias a la vez; se añaden a la galería sin borrar las
                        anteriores. JPG, PNG o WebP · máximo 5 MB cada una.
                      </p>
                      {errorFotos && (
                        <p role="alert" className="mt-2 text-xs text-red-300">
                          {errorFotos}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Las valoraciones las publican los clientes, no el administrador. */}
                  <div className="mt-8 rounded-lg border border-oro-400/20 bg-vino-950/50 p-4 sm:p-5">
                    <p className={etiqueta}>Valoraciones</p>
                    <p className="mt-2 text-xs leading-relaxed text-marfil-100/55">
                      Las estrellas y los comentarios los publican los clientes desde la ficha de
                      cada pieza. Aquí solo se conservan las valoraciones antiguas; este panel ya no
                      las crea ni las modifica.
                    </p>
                    {form.valoraciones.length > 0 && (
                      <p className="mt-2 text-[11px] text-oro-300/70">
                        {form.valoraciones.length} valoración(es) heredada(s) de la pieza.
                      </p>
                    )}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-marfil-100/75">
                      <input
                        type="checkbox"
                        checked={form.nuevo}
                        onChange={(e) => setForm((p) => ({ ...p, nuevo: e.target.checked }))}
                        className="h-4 w-4 rounded accent-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400"
                      />
                      Marcar como nuevo
                    </label>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-marfil-100/75">
                      <input
                        type="checkbox"
                        checked={form.favorito}
                        onChange={(e) => setForm((p) => ({ ...p, favorito: e.target.checked }))}
                        className="h-4 w-4 rounded accent-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400"
                      />
                      Favorito del admin
                    </label>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-marfil-100/75">
                      <input
                        type="checkbox"
                        checked={form.destacado}
                        onChange={(e) => setForm((p) => ({ ...p, destacado: e.target.checked }))}
                        className="h-4 w-4 rounded accent-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400"
                      />
                      Destacada
                    </label>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-marfil-100/75">
                      <input
                        type="checkbox"
                        checked={form.esEjemplo}
                        onChange={(e) => setForm((p) => ({ ...p, esEjemplo: e.target.checked }))}
                        className="h-4 w-4 rounded accent-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oro-400"
                      />
                      Pieza de ejemplo
                    </label>
                  </div>

                  <div className="mt-6 flex flex-col gap-3 border-t border-oro-400/15 pt-6 sm:mt-8 sm:flex-row sm:gap-4">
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
                  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h4 className="font-display text-lg text-marfil-50">Catálogo</h4>
                      <p className="mt-1 text-xs text-marfil-100/55">
                        {productos.length} {productos.length === 1 ? "pieza" : "piezas"} en la
                        colección
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setForm(FORM_VACIO);
                        setFormInicial(FORM_VACIO);
                        setFormMostrar(true);
                        setErrores([]);
                      }}
                      className={BOTON_PRIMARIO}
                    >
                      <IconoMas className="h-4 w-4" />
                      Nuevo producto
                    </button>
                  </div>

                  {productos.length > 0 ? (
                    <ul className="space-y-3">
                      {productos.map((p) => (
                        <li
                          key={p.id}
                          className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5 ${SUPERFICIE}`}
                        >
                          {p.imagen ? (
                            <img
                              src={urlImagen(p.imagen)}
                              alt=""
                              className="h-16 w-16 shrink-0 rounded-lg border border-oro-400/20 object-cover"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-oro-400/20 bg-vino-950 text-oro-400"
                            >
                              <IconoGema className="h-7 w-7" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-display text-base text-marfil-50 sm:text-lg">
                                {p.nombre}
                              </h4>
                              {p.nuevo && (
                                <span className="rounded-lg border border-oro-400/40 bg-oro-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-oro-300">
                                  Nuevo
                                </span>
                              )}
                              {p.favorito && (
                                <span className="rounded-lg border border-oro-400/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-oro-300/80">
                                  Favorito
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-xs text-marfil-100/55">{p.material}</p>
                            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px]">
                              <span className="text-marfil-100/55">
                                {nombreCategoria(p.categoria)}
                              </span>
                              <span className="font-semibold text-oro-300">
                                {formatearPrecio(p.precio)}
                              </span>
                              <span
                                className={p.stock > 0 ? "text-marfil-100/55" : "text-vino-200"}
                              >
                                {p.stock > 0 ? `${p.stock} uds.` : "Agotado"}
                              </span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 border-t border-oro-400/15 pt-4 sm:w-auto sm:border-t-0 sm:pt-0">
                            <button
                              onClick={() => iniciarEdicion(p)}
                              title="Editar"
                              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-oro-400/25 bg-vino-900/40 px-3 text-[11px] font-semibold uppercase tracking-wider text-marfil-100 transition-colors duration-200 hover:border-oro-400/60 hover:text-oro-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
                            >
                              <IconoEditar className="h-4 w-4" />
                              Editar
                            </button>
                            <button
                              onClick={() => setIdBorrando(p.id)}
                              title="Eliminar"
                              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-vino-300/25 px-3 text-[11px] font-semibold uppercase tracking-wider text-vino-200 transition-colors duration-200 hover:bg-vino-700 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-vino-300/30 motion-reduce:transition-none"
                            >
                              <IconoBorrar className="h-4 w-4" />
                              Eliminar
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className={`${SUPERFICIE} border-dashed px-6 py-16 text-center`}>
                      <IconoCaja className="mx-auto h-9 w-9 text-oro-400/60" />
                      <p className="mt-4 font-display text-base text-marfil-50">
                        Aún no hay piezas
                      </p>
                      <p className="mt-2 text-sm text-marfil-100/55">
                        Crea la primera para probar el catálogo.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === "secciones" && (
            <div className={`${ANCHO_CONTENIDO} ${SUPERFICIE} p-4 sm:p-6`}>
              <SectionManager
                sections={sections}
                productos={productos}
                onToggle={onSectionToggle}
                onReorder={onSectionReorder}
                onUpdateConfig={onSectionUpdateConfig}
                foco={focoSeccion}
                modoOrden={subSeccion === "orden"}
              />
            </div>
          )}

          {activeTab === "imagenes" && (
            <div className={`${ANCHO_CONTENIDO} ${SUPERFICIE} p-4 sm:p-6`}>
              <GaleriaAdmin />
            </div>
          )}
        </main>
      </div>

      {guardado && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[95] flex -translate-x-1/2 items-center gap-2 rounded-lg bg-oro-400 px-6 py-3 text-xs font-bold uppercase tracking-wider text-vino-950 shadow-xl shadow-vino-950/50"
        >
          <IconoCheck className="h-4 w-4 shrink-0" />
          Cambios guardados
        </div>
      )}

      {idBorrando && (
        <div className="fixed inset-0 z-[96] flex items-center justify-center bg-vino-950 p-4">
          <button
            aria-label="Cerrar confirmación"
            onClick={() => setIdBorrando(null)}
            className="absolute inset-0 cursor-default bg-vino-950/90"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-md rounded-lg border border-oro-400/25 bg-[#1F1018] p-7 text-center shadow-2xl shadow-vino-950/60"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-vino-300/25 bg-vino-900 text-vino-200">
              <IconoBorrar className="h-5 w-5" />
            </div>
            <h3 className="font-display text-xl text-marfil-50">¿Eliminar esta pieza?</h3>
            <p className="mt-2 text-sm leading-relaxed text-marfil-100/60">
              La pieza dejará de mostrarse en el catálogo. Esta acción no se puede deshacer.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                onClick={() => setIdBorrando(null)}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-oro-400/25 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-marfil-100 transition-colors duration-200 hover:bg-vino-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/30 motion-reduce:transition-none"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  onDelete(idBorrando);
                  setIdBorrando(null);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-oro-400 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-vino-950 transition-colors duration-200 hover:bg-oro-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-oro-400/40 motion-reduce:transition-none"
              >
                Eliminar pieza
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
