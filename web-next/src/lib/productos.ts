/**
 * Catálogo público de Epikas.
 *
 * Los datos se leen por REST desde Firestore en build (sin firebase-admin ni
 * dependencias extra). Si faltan credenciales o falla la lectura, devolvemos
 * una lista vacía: nunca inventamos productos, precios ni fotos.
 */

export interface ProductoWeb {
  id: string;
  slug: string;
  nombre: string;
  categoria: string;
  precio: number;
  material: string;
  descripcion: string;
  imagen: string;
  imagenes: string[];
  stock: number;
  disponible: boolean;
}

export const CATEGORIAS_WEB: { id: string; nombre: string; descripcion: string }[] = [
  {
    id: "rosarios",
    nombre: "Rosarios",
    descripcion: "Rosarios artesanales con piedras naturales y acero inoxidable.",
  },
  {
    id: "medallas",
    nombre: "Medallas",
    descripcion: "Medallas devocionales hechas a mano con piedras naturales y acero inoxidable.",
  },
  {
    id: "anillos",
    nombre: "Anillos",
    descripcion: "Anillos artesanales de acero inoxidable y piedras naturales.",
  },
  {
    id: "pulseras",
    nombre: "Pulseras",
    descripcion: "Pulseras hechas a mano con piedras naturales y acero inoxidable.",
  },
  {
    id: "collares",
    nombre: "Collares",
    descripcion: "Collares artesanales con piedras naturales y acero inoxidable.",
  },
];

/** Valor típico de un campo en la API REST de Firestore. */
interface ValorFirestore {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: ValorFirestore[] };
  nullValue?: null;
}

interface DocumentoFirestore {
  name?: string;
  fields?: Record<string, ValorFirestore>;
}

/** Convierte un valor Firestore a un primitivo de JavaScript (o null). */
function valorCampo(valor: ValorFirestore | undefined): unknown {
  if (!valor) return null;
  if (valor.stringValue !== undefined) return valor.stringValue;
  if (valor.integerValue !== undefined) return Number(valor.integerValue);
  if (valor.doubleValue !== undefined) return valor.doubleValue;
  if (valor.booleanValue !== undefined) return valor.booleanValue;
  if (valor.arrayValue !== undefined) {
    return (valor.arrayValue.values ?? []).map((item) => valorCampo(item));
  }
  return null;
}

function texto(valor: ValorFirestore | undefined): string {
  const resuelto = valorCampo(valor);
  return typeof resuelto === "string" ? resuelto : "";
}

function numero(valor: ValorFirestore | undefined): number {
  const resuelto = valorCampo(valor);
  const n =
    typeof resuelto === "number"
      ? resuelto
      : typeof resuelto === "string"
        ? Number(resuelto)
        : Number.NaN;
  return Number.isFinite(n) ? n : 0;
}

function arregloTextos(valor: ValorFirestore | undefined): string[] {
  const resuelto = valorCampo(valor);
  if (!Array.isArray(resuelto)) return [];
  return resuelto.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function generarSlug(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Tigris -> proxy local; cualquier otra URL se devuelve tal cual. */
export function urlImagen(url: string): string {
  if (typeof url !== "string" || url.length === 0) return "";
  const coincidencia = url.match(/^https:\/\/[^/]+\.t3\.storage\.dev\/(.+)$/);
  return coincidencia ? `/api/image?key=${encodeURIComponent(coincidencia[1])}` : url;
}

function documentoAProducto(documento: DocumentoFirestore): ProductoWeb | null {
  const campos = documento.fields ?? {};

  // Solo se publican piezas marcadas explícitamente como activas.
  if (valorCampo(campos.activo) !== true) return null;

  const nombre = texto(campos.nombre);
  const id = documento.name?.split("/").pop() ?? "";
  const imagenes = arregloTextos(campos.imagenes).map(urlImagen);
  const imagenCruda = texto(campos.imagen) || arregloTextos(campos.imagenes)[0] || "";
  const stock = numero(campos.stock);

  return {
    id,
    slug: texto(campos.slug) || generarSlug(nombre),
    nombre,
    categoria: texto(campos.categoria),
    precio: numero(campos.precio),
    material: texto(campos.material),
    descripcion: texto(campos.descripcion),
    imagen: urlImagen(imagenCruda),
    imagenes,
    stock,
    disponible: stock > 0,
  };
}

export async function obtenerProductos(): Promise<ProductoWeb[]> {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  const apiKey = process.env.VITE_FIREBASE_API_KEY;

  if (!projectId || !apiKey) {
    console.warn(
      "[productos] Faltan VITE_FIREBASE_PROJECT_ID o VITE_FIREBASE_API_KEY; se muestra un catálogo vacío.",
    );
    return [];
  }

  try {
    const documentos: DocumentoFirestore[] = [];
    let pageToken: string | undefined;

    // La API REST pagina: seguimos todos los tokens para traer TODO el catálogo.
    do {
      const parametros = new URLSearchParams({ key: apiKey });
      if (pageToken) parametros.set("pageToken", pageToken);
      const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/productos?${parametros.toString()}`;

      const respuesta = await fetch(endpoint, { cache: "force-cache" });
      if (!respuesta.ok) {
        throw new Error(`Firestore respondió ${respuesta.status}`);
      }
      const datos = (await respuesta.json()) as {
        documents?: DocumentoFirestore[];
        nextPageToken?: string;
      };
      documentos.push(...(datos.documents ?? []));
      pageToken = datos.nextPageToken;
    } while (pageToken);

    return documentos
      .map((documento) => documentoAProducto(documento))
      .filter((producto): producto is ProductoWeb => producto !== null);
  } catch (error) {
    console.warn("[productos] No se pudo leer Firestore; se muestra un catálogo vacío.", error);
    return [];
  }
}
