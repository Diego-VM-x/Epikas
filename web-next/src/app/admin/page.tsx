import { redirect } from "next/navigation";

/**
 * Migración por fases: el panel admin sigue viviendo en la app Vite desplegada
 * bajo su alias de producción. Esta ruta mantiene el acceso desde la tienda
 * nueva mientras se migra el panel a App Router.
 */
const PANEL_VITE =
  process.env.NEXT_PUBLIC_PANEL_URL || "https://epikas-diego-vm-xs-projects.vercel.app/";

export default function AdminRedirect() {
  redirect(PANEL_VITE);
}
