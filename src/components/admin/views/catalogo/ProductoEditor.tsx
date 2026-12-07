import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { IconoCaja, IconoSubir } from "../../../../components/icons";
import { useProductos } from "../../../../hooks/useProductos";
import { useCurrency } from "../../../../contexts/CurrencyContext";
import PrecioDual from "../../../../components/PrecioDual";
import type { Producto } from "../../../../types";
import {
  CATEGORIAS,
  MATERIAL_GRUPOS,
  OCASIONES,
  nombreCategoria,
  type Categoria,
  type MaterialGrupo,
  type Ocasion,
} from "../../../../types";
import { generarId } from "../../../../types";
import { subirImagen } from "../../../../lib/uploadImage";
import { subirImagenAGaleria } from "../../../../lib/galeria";
import {
  AdminCard,
  AdminCardHeader,
  AdminCardBody,
  AdminCardFooter,
} from "../../components/AdminCard";
import {
  AdminButton,
  AdminButtonPeligro,
  AdminButtonSecundario,
} from "../../components/AdminButton";
import { AdminInput, AdminTextarea, AdminSelect, AdminToggle } from "../../components/AdminInput";
import { AdminImageUpload } from "../../components/AdminImageUpload";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";
import { AdminEmpty } from "../../components/AdminEmpty";

type Modo = "crear" | "editar";

interface Formulario {
  id: string;
  nombre: string;
  slug: string;
  categoria: Categoria;
  precio: string;
  material: string;
  descripcion: string;
  imagen: string;
  imagenes: string[];
  imagen_fit: "contain" | "cover";
  stock: string;
  materialGrupo: MaterialGrupo;
  ocasion: Ocasion[];
  nuevo: boolean;
  favorito: boolean;
  destacado: boolean;
  esEjemplo: boolean;
  descripcionCorta: string;
  descripcionLarga: string;
  materiales: string;
  medidas: string;
  cuidados: string;
  envio: string;
}

const FORM_VACIO: Formulario = {
  id: "",
  nombre: "",
  slug: "",
  categoria: "rosarios",
  precio: "",
  material: "",
  descripcion: "",
  imagen: "",
  imagenes: [],
  imagen_fit: "contain",
  stock: "0",
  materialGrupo: "cuentas",
  ocasion: ["devocion"],
  nuevo: false,
  favorito: false,
  destacado: false,
  esEjemplo: false,
  descripcionCorta: "",
  descripcionLarga: "",
  materiales: "",
  medidas: "",
  cuidados: "",
  envio: "",
};

export default function ProductoEditor({
  onAviso,
  modo,
}: {
  onAviso: (texto: string) => void;
  modo: Modo;
}) {
  const navigate = useNavigate();
  const { id: idParam } = useParams<{ id?: string }>();
  const { productos, agregarProducto, actualizarProducto, eliminarProducto } = useProductos();
  useCurrency();
  const [form, setForm] = useState<Formulario>(FORM_VACIO);
  const [errores, setErrores] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [subiendoFotos, setSubiendoFotos] = useState(false);
  const [errorFotos, setErrorFotos] = useState<string | null>(null);
  const inputFileRef = useRef<HTMLInputElement>(null);

  const productoExistente = productos.find((p) => p.id === idParam);

  useEffect(() => {
    if (modo === "editar" && productoExistente) {
      setForm({
        id: productoExistente.id,
        nombre: productoExistente.nombre,
        slug: productoExistente.slug ?? "",
        categoria: productoExistente.categoria,
        precio: String(productoExistente.precio),
        material: productoExistente.material,
        descripcion: productoExistente.descripcion,
        imagen: productoExistente.imagen,
        imagenes: productoExistente.imagenes ?? [productoExistente.imagen].filter(Boolean),
        imagen_fit: productoExistente.imagen_fit ?? "contain",
        stock: String(productoExistente.stock ?? 0),
        materialGrupo: productoExistente.materialGrupo ?? "cuentas",
        ocasion: productoExistente.ocasion ?? ["devocion"],
        nuevo: productoExistente.nuevo ?? false,
        favorito: productoExistente.favorito ?? false,
        destacado: productoExistente.destacado ?? false,
        esEjemplo: productoExistente.esEjemplo ?? false,
        descripcionCorta: productoExistente.descripcionCorta ?? "",
        descripcionLarga: productoExistente.descripcionLarga ?? "",
        materiales: productoExistente.materiales ?? "",
        medidas: productoExistente.medidas ?? "",
        cuidados: productoExistente.cuidados ?? "",
        envio: productoExistente.envio ?? "",
      });
    } else if (modo === "crear") {
      setForm(FORM_VACIO);
    }
  }, [modo, productoExistente]);

  const validar = useCallback((): boolean => {
    const nuevos: string[] = [];
    if (!form.nombre.trim()) nuevos.push("El nombre es obligatorio");
    if (!form.precio || isNaN(Number(form.precio)) || Number(form.precio) <= 0)
      nuevos.push("El precio debe ser un número positivo");
    if (!form.imagen.trim()) nuevos.push("Agrega una imagen de portada");
    setErrores(nuevos);
    return nuevos.length === 0;
  }, [form]);

  const slugDe = (nombre: string) =>
    nombre
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const guardar = async () => {
    if (!validar()) return;
    setGuardando(true);
    setErrores([]);
    try {
      const datos: Producto = {
        id: form.id || generarId(),
        slug: form.slug || slugDe(form.nombre),
        nombre: form.nombre,
        categoria: form.categoria,
        precio: Number(form.precio),
        material: form.material,
        descripcion: form.descripcion,
        imagen: form.imagen,
        imagenes: form.imagenes.filter(Boolean),
        imagen_fit: form.imagen_fit,
        stock: Number(form.stock) || 0,
        materialGrupo: form.materialGrupo,
        ocasion: form.ocasion,
        nuevo: form.nuevo,
        favorito: form.favorito,
        destacado: form.destacado,
        esEjemplo: form.esEjemplo,
        descripcionCorta: form.descripcionCorta || undefined,
        descripcionLarga: form.descripcionLarga || undefined,
        materiales: form.materiales || undefined,
        medidas: form.medidas || undefined,
        cuidados: form.cuidados || undefined,
        envio: form.envio || undefined,
      };

      if (!form.id) {
        await agregarProducto(datos as Omit<Producto, "id">);
        onAviso("Pieza creada");
        navigate(`/admin/catalogo/producto/${datos.id}`);
      } else {
        await actualizarProducto(form.id, datos);
        onAviso("Pieza actualizada");
      }
    } catch {
      onAviso("Error al guardar la pieza");
    } finally {
      setGuardando(false);
    }
  };

  const manejarEliminar = async () => {
    if (!form.id) return;
    if (!window.confirm("¿Eliminar esta pieza del catálogo?")) return;
    try {
      await eliminarProducto(form.id);
      onAviso("Pieza eliminada");
      navigate("/admin/catalogo/productos");
    } catch {
      onAviso("Error al eliminar la pieza");
    }
  };

  const anadirImagenUrl = () => {
    const url = form.imagen.trim(); // se usa el campo imagen como entrada rápida
    // En esta versión, la galería se gestiona por subida de archivos.
  };

  const subirFotos = async (archivos: FileList | null) => {
    if (!archivos || archivos.length === 0) return;
    const validos = Array.from(archivos).filter(
      (a) => a.type.startsWith("image/") && a.size <= 5 * 1024 * 1024,
    );
    if (validos.length === 0) {
      setErrorFotos("Solo imágenes JPG, PNG o WebP de hasta 5 MB");
      return;
    }
    setErrorFotos(null);
    setSubiendoFotos(true);
    try {
      const urls: string[] = [];
      for (const archivo of validos) {
        const url = await subirImagenAGaleria(archivo);
        if (url) urls.push(url);
      }
      if (urls.length) {
        setForm((p) => {
          const imagenes = [...p.imagenes];
          for (const url of urls) if (!imagenes.includes(url)) imagenes.push(url);
          return { ...p, imagenes, imagen: p.imagen.trim() ? p.imagen : imagenes[0] };
        });
      } else {
        setErrorFotos("No se pudieron subir las fotos");
      }
    } catch {
      setErrorFotos("Error al subir las fotos");
    } finally {
      setSubiendoFotos(false);
    }
  };

  const quitarImagen = (indice: number) => {
    setForm((p) => {
      const imagenes = p.imagenes.filter((_, i) => i !== indice);
      return {
        ...p,
        imagenes,
        imagen: indice === 0 ? (imagenes[0] ?? "") : p.imagen,
      };
    });
  };

  const esNuevo = modo === "crear";

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo={esNuevo ? "Nueva pieza" : "Editar pieza"}
        descripcion={
          esNuevo
            ? "Crea un producto nuevo para el catálogo. Todos los campos se guardan en Firestore."
            : "Edita los datos de la pieza seleccionada."
        }
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Catálogo" />
        <AdminSeccionTitulo
          titulo="Datos de la pieza"
          descripcion="Completa la ficha completa del producto. Los campos marcados son obligatorios."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Nombre de la pieza"
            descripcion="Nombre público que se muestra en el catálogo y la ficha."
          />
          <AdminCardBody>
            <AdminInput
              label="Nombre"
              value={form.nombre}
              onChange={(e) => void setForm((p) => ({ ...p, nombre: e.target.value }))}
              error={errores.includes("nombre") ? "Obligatorio" : undefined}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Slug (URL pública)"
            descripcion="Identificador amigable para la URL /catalogo/:slug."
          />
          <AdminCardBody>
            <AdminInput
              label="Slug"
              value={form.slug}
              onChange={(e) => void setForm((p) => ({ ...p, slug: e.target.value }))}
              ayuda="Si lo dejas vacío, se genera automáticamente al guardar."
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Categoría"
            descripcion="Categoría bajo la cual se clasifica la pieza."
          />
          <AdminCardBody>
            <AdminSelect
              label="Categoría"
              value={form.categoria}
              onChange={(e) =>
                void setForm((p) => ({ ...p, categoria: e.target.value as Categoria }))
              }
            >
              {CATEGORIAS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </AdminSelect>
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Precio (USD)"
            descripcion="Precio base en dólares. En la web se muestra también en VES."
          />
          <AdminCardBody>
            <AdminInput
              label="Precio (USD)"
              type="number"
              value={form.precio}
              onChange={(e) => void setForm((p) => ({ ...p, precio: e.target.value }))}
              error={errores.includes("precio") ? "Debe ser positivo" : undefined}
              ayuda="Precio base en dólares. Se guarda siempre en USD."
            />
            <PrecioDual
              precioUSD={Number(form.precio) || 0}
              className="mt-2 text-sm"
              classNamePequeno="text-xs"
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Material"
            descripcion="Material principal de la pieza (ej. acero inoxidable, cuentas, tela)."
          />
          <AdminCardBody>
            <AdminInput
              label="Material"
              value={form.material}
              onChange={(e) => void setForm((p) => ({ ...p, material: e.target.value }))}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Grupo de material"
            descripcion="Clasificación para filtros del catálogo."
          />
          <AdminCardBody>
            <AdminSelect
              label="Grupo"
              value={form.materialGrupo}
              onChange={(e) =>
                void setForm((p) => ({ ...p, materialGrupo: e.target.value as MaterialGrupo }))
              }
            >
              {MATERIAL_GRUPOS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </AdminSelect>
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Ocasiones"
            descripcion="Ocasiones en las que se recomienda la pieza (múltiples)."
          />
          <AdminCardBody>
            <div className="flex flex-wrap gap-2">
              {OCASIONES.map((o) => (
                <label
                  key={o.id}
                  className="flex items-center gap-2 cursor-pointer rounded-lg border border-e2e8f0 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-blue-900/50"
                >
                  <input
                    type="checkbox"
                    checked={form.ocasion.includes(o.id)}
                    onChange={(e) =>
                      void setForm((p) => ({
                        ...p,
                        ocasion: e.target.checked
                          ? [...p.ocasion, o.id]
                          : p.ocasion.filter((x) => x !== o.id),
                      }))
                    }
                    className="rounded text-blue-900 focus:ring-blue-900"
                  />
                  {o.label}
                </label>
              ))}
            </div>
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Imagen de portada"
            descripcion="Sube la foto principal de la pieza a la galería de Tigris."
          />
          <AdminCardBody>
            <div className="flex flex-col gap-3">
              <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-blue-900/40 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900 transition-all duration-200 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900/20">
                <IconoSubir className="h-4 w-4 shrink-0" />
                {subiendoFotos ? "Subiendo…" : "Subir fotos de la pieza"}
                <input
                  ref={inputFileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={subiendoFotos}
                  onChange={(e) => {
                    void subirFotos(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              {errorFotos && (
                <p className="mt-1 text-[10px] font-medium text-red-600">{errorFotos}</p>
              )}
            </div>
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Ajuste de imagen"
            descripcion="contain muestra la foto completa; cover rellena el marco."
          />
          <AdminCardBody>
            <AdminSelect
              label="Ajuste"
              value={form.imagen_fit}
              onChange={(e) =>
                void setForm((p) => ({ ...p, imagen_fit: e.target.value as "contain" | "cover" }))
              }
            >
              <option value="contain">Contain (foto completa)</option>
              <option value="cover">Cover (rellena marco)</option>
            </AdminSelect>
          </AdminCardBody>
        </AdminCard>
      </div>

      {/* Galería de imágenes */}
      <AdminCard className="col-span-full">
        <AdminCardHeader
          titulo="Galería de imágenes"
          descripcion="Todas las fotos de la pieza. La primera URL se usa como portada."
        />
        <AdminCardBody>
          {form.imagenes.length === 0 ? (
            <AdminEmpty mensaje="Aún no hay imágenes. Sube la primera foto de la pieza." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {form.imagenes.map((url, idx) => (
                <div key={idx} className="relative group">
                  <img
                    src={url}
                    alt={`Foto ${idx + 1}`}
                    className="h-32 w-full rounded-lg border border-e2e8f0 object-cover bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => void quitarImagen(idx)}
                    className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                    aria-label={`Eliminar imagen ${idx + 1}`}
                  >
                    ×
                  </button>
                  <span className="absolute bottom-1 left-0 right-0 bottom-1 flex justify-center text-[10px] font-medium text-white/90 backdrop-blur bg-black/40">
                    {idx + 1}
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminCardBody>
      </AdminCard>

      {/* Campos ampliados */}
      <AdminCard className="col-span-full">
        <AdminCardHeader
          titulo="Ficha ampliada"
          descripcion="Descripciones corta y larga, materiales, medidas, cuidados y envío."
        />
        <AdminCardBody>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AdminInput
              label="Descripción corta"
              value={form.descripcionCorta}
              onChange={(e) => void setForm((p) => ({ ...p, descripcionCorta: e.target.value }))}
              ayuda="Texto breve que se muestra en la tarjeta del catálogo."
            />
            <AdminTextarea
              label="Descripción"
              value={form.descripcion}
              onChange={(e) => void setForm((p) => ({ ...p, descripcion: e.target.value }))}
              ayuda="Descripción principal de la pieza."
            />
            <AdminTextarea
              label="Descripción larga"
              value={form.descripcionLarga}
              onChange={(e) => void setForm((p) => ({ ...p, descripcionLarga: e.target.value }))}
              ayuda="Texto ampliado que se muestra en la ficha de producto."
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AdminInput
              label="Materiales"
              value={form.materiales}
              onChange={(e) => void setForm((p) => ({ ...p, materiales: e.target.value }))}
              ayuda="Lista de materiales utilizados."
            />
            <AdminInput
              label="Medidas"
              value={form.medidas}
              onChange={(e) => void setForm((p) => ({ ...p, medidas: e.target.value }))}
              ayuda="Dimensiones de la pieza."
            />
            <AdminInput
              label="Cuidados"
              value={form.cuidados}
              onChange={(e) => void setForm((p) => ({ ...p, cuidados: e.target.value }))}
              ayuda="Instrucciones de cuidado de la pieza."
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AdminInput
              label="Envío"
              value={form.envio}
              onChange={(e) => void setForm((p) => ({ ...p, envio: e.target.value }))}
              ayuda="Información de entrega del producto."
            />
          </div>
        </AdminCardBody>
      </AdminCard>

      {/* Etiquetas booleanas */}
      <AdminCard className="col-span-full">
        <AdminCardHeader
          titulo="Etiquetas de la pieza"
          descripcion="Destacado, nuevo, favorito, ejemplo y estado de stock."
        />
        <AdminCardBody>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-center gap-3">
              <AdminToggle
                checked={form.destacado}
                onChange={(v) => void setForm((p) => ({ ...p, destacado: v }))}
                etiquetaActivo="Sí"
                etiquetaInactivo="No"
              />
              <span className="text-sm text-slate-600">Destacado en home</span>
            </div>
            <div className="flex items-center gap-3">
              <AdminToggle
                checked={form.nuevo}
                onChange={(v) => void setForm((p) => ({ ...p, nuevo: v }))}
                etiquetaActivo="Sí"
                etiquetaInactivo="No"
              />
              <span className="text-sm text-slate-600">Pieza nueva</span>
            </div>
            <div className="flex items-center gap-3">
              <AdminToggle
                checked={form.favorito}
                onChange={(v) => void setForm((p) => ({ ...p, favorito: v }))}
                etiquetaActivo="Sí"
                etiquetaInactivo="No"
              />
              <span className="text-sm text-slate-600">Favorito</span>
            </div>
            <div className="flex items-center gap-3">
              <AdminToggle
                checked={form.esEjemplo}
                onChange={(v) => void setForm((p) => ({ ...p, esEjemplo: v }))}
                etiquetaActivo="Sí"
                etiquetaInactivo="No"
              />
              <span className="text-sm text-slate-600">Pieza de ejemplo</span>
            </div>
            <AdminInput
              label="Stock"
              type="number"
              value={form.stock}
              onChange={(e) => void setForm((p) => ({ ...p, stock: e.target.value }))}
              ayuda="0 = agotado. Se muestra como no disponible en el catálogo."
            />
          </div>
        </AdminCardBody>
      </AdminCard>

      <AdminCardFooter>
        <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
          {modo === "editar" && (
            <AdminButtonPeligro
              onClick={manejarEliminar}
              disabled={guardando}
              className="text-[10px] px-4 py-2"
            >
              Eliminar pieza
            </AdminButtonPeligro>
          )}
          <AdminButtonSecundario
            onClick={() => void navigate("/admin/catalogo/productos")}
            className="text-[10px] px-4 py-2"
          >
            Cancelar
          </AdminButtonSecundario>
          <AdminButton disabled={guardando} onClick={guardar} className="text-[10px] px-4 py-2">
            {guardando ? "Guardando…" : esNuevo ? "Crear pieza" : "Guardar cambios"}
          </AdminButton>
        </div>
      </AdminCardFooter>
    </AdminContent>
  );
}
