import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  suscribirFavoritos,
  toggleFavorito as toggleEnFirestore,
} from "../lib/firestore/favoritos";

export function useFavoritosSupabase() {
  const { user } = useAuth();
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!user) {
      setFavoritos([]);
      return;
    }
    setLoading(true);
    setError(null);
    return suscribirFavoritos(
      user.id,
      (ids) => {
        setFavoritos(ids);
        setLoading(false);
      },
      (e) => {
        setError(e);
        setLoading(false);
      },
    );
  }, [user?.id]);

  const toggle = useCallback(
    async (productoId: string) => {
      if (!user) return;
      await toggleEnFirestore(user.id, productoId);
    },
    [user],
  );

  const esFavorito = useCallback(
    (productoId: string) => favoritos.includes(productoId),
    [favoritos],
  );

  return { favoritos, toggle, esFavorito, loading, error };
}
