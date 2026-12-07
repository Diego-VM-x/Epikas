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
 *
 * Los pendientes son solo los cambios aun no confirmados por el servidor
 * (favoritos de invitado y toggles optimistas). La caché local de la cuenta
 * NO se sube: si se borró en otro dispositivo, manda el servidor.
 */
export function useFavoritosSupabase() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const favoritosRef = useRef<string[]>([]);
  const pendientesRef = useRef<Map<string, boolean>>(new Map());

  useEffect(() => {
    favoritosRef.current = favoritos;
  }, [favoritos]);

  // Cargar lo guardado en el dispositivo. Al iniciar sesión se une la lista de
  // invitado con la de la cuenta y se marca como pendiente de subir.
  useEffect(() => {
    const clave = uid ? claveUsuario(uid) : CLAVE_INVITADO;
    const locales = leerFavoritos(clave);

    if (uid) {
      const invitado = leerFavoritos(CLAVE_INVITADO);
      const pendientes = new Map<string, boolean>();
      for (const id of invitado) {
        if (!locales.includes(id)) pendientes.set(id, true);
      }
      const unidos = [...new Set([...locales, ...invitado])];
      guardarFavoritos(clave, unidos);
      if (invitado.length > 0) {
        try {
          localStorage.removeItem(CLAVE_INVITADO);
        } catch {
          // ignore
        }
      }
      pendientesRef.current = pendientes;
      setFavoritos(unidos);
      favoritosRef.current = unidos;
    } else {
      pendientesRef.current = new Map();
      setFavoritos(locales);
      favoritosRef.current = locales;
    }

    setError(null);
  }, [uid]);

  // Firestore manda, salvo por los cambios pendientes. Cada snapshot reintenta
  // esos cambios; cuando el servidor ya los refleja, dejan de ser pendientes.
  useEffect(() => {
    if (!uid) return;

    setLoading(true);

    return suscribirFavoritos(
      uid,
      (remotos) => {
        const clave = claveUsuario(uid);
        const remotosSet = new Set(remotos);

        for (const [id, activo] of [...pendientesRef.current]) {
          const confirmado = activo ? remotosSet.has(id) : !remotosSet.has(id);
          if (confirmado) {
            pendientesRef.current.delete(id);
            continue;
          }
          void escribirFavorito(uid, id, activo)
            .then(() => setError(null))
            .catch((e) => {
              setError(e instanceof Error ? e : new Error("No se pudo sincronizar el favorito"));
            });
        }

        const resultado = [...remotosSet];
        for (const [id, activo] of pendientesRef.current) {
          if (activo && !remotosSet.has(id)) resultado.push(id);
          if (!activo) {
            const indice = resultado.indexOf(id);
            if (indice >= 0) resultado.splice(indice, 1);
          }
        }

        setFavoritos(resultado);
        favoritosRef.current = resultado;
        guardarFavoritos(clave, resultado);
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
      pendientesRef.current.set(productoId, activo);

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
