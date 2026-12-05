import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "../../../contexts/AuthContext";

/**
 * Hook que exige autenticación + rol admin dentro del panel.
 * Si no hay sesión o no es admin, redirige a la tienda.
 * Se usa en cada vista del admin para proteger el acceso.
 */
export function useAdminAuth() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) {
      navigate("/", { replace: true });
    }
  }, [user, isAdmin, loading, navigate]);

  return { user, isAdmin, loading };
}
