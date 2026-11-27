import { auth } from "./firebase";
import { borrarImagen } from "./galeria";

/** Sube una imagen a Tigris usando una URL prefirmada por /api/sign-upload. */
export async function subirImagen(archivo: File, productoId: string): Promise<string | null> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) return null;

  const respuesta = await fetch("/api/sign-upload", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      productoId,
      fileName: archivo.name,
      contentType: archivo.type,
      size: archivo.size,
    }),
  });

  if (!respuesta.ok) return null;

  const { url, publicUrl } = (await respuesta.json()) as { url: string; publicUrl: string };
  const subida = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": archivo.type },
    body: archivo,
  });

  return subida.ok ? publicUrl : null;
}

/** Extrae la ruta de una URL pública de Tigris para poder borrarla. */
export function extraerRutaStorage(url: string): string | null {
  try {
    return decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
  } catch {
    return null;
  }
}

/** Elimina una imagen de Tigris desde el panel. */
export async function eliminarImagen(ruta: string): Promise<void> {
  await borrarImagen(ruta);
}
