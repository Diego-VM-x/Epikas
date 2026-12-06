import { auth } from "./firebase";

/**
 * Cabeceras con el token de Firebase del usuario actual.
 * Si no hay sesión devuelve un objeto vacío: el endpoint responderá 401.
 */
export async function cabecerasAuth(): Promise<Record<string, string>> {
  const usuario = auth?.currentUser;
  if (!usuario) return {};
  try {
    const token = await usuario.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch {
    return {};
  }
}
