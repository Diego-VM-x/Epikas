import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { escribirFavorito, suscribirFavoritos } from "../lib/firestore/favoritos";

const CLAVE_INVITADO = "epikas-favoritos:guest";
const claveUsuario = (uid: string) => `epikas-favoritos:${uid}`;

function leerFavoritos(clave: string): string[] {
  try {
    const crudo = localStorage.getItem(clave);
    if (!crudo) return [];
    const datos = JSON.parse(crudo);
    return Array.isArray(datos) ? datos.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function guardarFavoritos(clave: string, ids: string[]) {
  try {
    localStorage.setItem(clave, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento disponible: el estado en memoria sigue funcionando.
  }
}

/**
 * Favoritos local-first: el dispositivo es la fuente inmediata y Firestore el
 * respaldo cuando hay sesión. Un fallo de red o de reglas nunca revierte el
 * corazón ni rompe la interfaz.
 */
export function useFavoritosSupabase() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const favoritosRef = useRef<string[]>([]);

  useEffect(() => {
    favoritosRef.current = favoritos;
  }, [favoritos]);

  // Cargar lo guardado en el dispositivo. Al iniciar sesión se une la lista de
  // invitado con la de la cuenta para no perder lo marcado antes de entrar.
  useEffect(() => {
    const clave = uid ? claveUsuario(uid) : CLAVE_INVITADO;
    const locales = leerFavoritos(clave);

    if (uid) {
      const invitado = leerFavoritos(CLAVE_INVITADO);
      const unidos = [...new Set([...locales, ...invitado])];
      guardarFavoritos(clave, unidos);
      if (invitado.length > 0) {
        try {
          localStorage.removeItem(CLAVE_INVITADO);
        } catch {
          // ignore
        }
      }
      setFavoritos(unidos);
      favoritosRef.current = unidos;
    } else {
      setFavoritos(locales);
      favoritosRef.current = locales;
    }

    setError(null);
  }, [uid]);

  // Con sesión, Firestore manda después del primer snapshot. En el primero se
  // suben los favoritos locales que falten y se muestra la unión.
  useEffect(() => {
    if (!uid) return;

    setLoading(true);
    let primero = true;

    return suscribirFavoritos(
      uid,
      (remotos) => {
        const clave = claveUsuario(uid);

        if (primero) {
          primero = false;
          const locales = favoritosRef.current;
          const unidos = [...new Set([...remotos, ...locales])];
          for (const id of locales) {
            if (!remotos.includes(id)) {
              void escribirFavorito(uid, id, true).catch(() => {
                // El favorito local ya está visible; la sincronización es opcional.
              });
            }
          }
          setFavoritos(unidos);
          favoritosRef.current = unidos;
          guardarFavoritos(clave, unidos);
        } else {
          setFavoritos(remotos);
          favoritosRef.current = remotos;
          guardarFavoritos(clave, remotos);
        }

        setLoading(false);
      },
      (e) => {
        setError(e);
        setLoading(false);
      },
    );
  }, [uid]);

  const toggle = useCallback(
    async (productoId: string) => {
      const activo = !favoritosRef.current.includes(productoId);
      const siguiente = activo
        ? [...favoritosRef.current, productoId]
        : favoritosRef.current.filter((id) => id !== productoId);

      // Optimista: la UI y el dispositivo cambian de inmediato.
      favoritosRef.current = siguiente;
      setFavoritos(siguiente);
      guardarFavoritos(uid ? claveUsuario(uid) : CLAVE_INVITADO, siguiente);

      if (!uid) return;

      try {
        await escribirFavorito(uid, productoId, activo);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e : new Error("No se pudo sincronizar el favorito"));
      }
    },
    [uid],
  );

  const esFavorito = useCallback(
    (productoId: string) => favoritos.includes(productoId),
    [favoritos],
  );

  return { favoritos, toggle, esFavorito, loading, error };
}
