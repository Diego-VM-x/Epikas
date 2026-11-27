import { auth } from "./firebase";

export interface ImagenGaleria {
  key: string;
  url: string;
  size: number;
  actualizado: string | null;
}

async function token(): Promise<string | null> {
  return (await auth.currentUser?.getIdToken()) ?? null;
}

export async function listarImagenes(): Promise<ImagenGaleria[]> {
  const bearer = await token();
  if (!bearer) throw new Error("Inicia sesión como administrador");

  const respuesta = await fetch("/api/images", {
    headers: { Authorization: `Bearer ${bearer}` },
  });
  if (!respuesta.ok) throw new Error("No se pudo cargar la galería");

  const datos = (await respuesta.json()) as { imagenes: ImagenGaleria[] };
  return datos.imagenes;
}

export async function borrarImagen(key: string): Promise<void> {
  const bearer = await token();
  if (!bearer) throw new Error("Inicia sesión como administrador");

  const respuesta = await fetch("/api/images", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${bearer}`,
    },
    body: JSON.stringify({ key }),
  });
  if (!respuesta.ok) throw new Error("No se pudo eliminar la imagen");
}

export async function subirImagenAGaleria(archivo: File): Promise<string | null> {
  const bearer = await token();
  if (!bearer) return null;

  const respuesta = await fetch("/api/sign-upload", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${bearer}`,
    },
    body: JSON.stringify({
      productoId: "galeria",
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
