/** Configuración pública del sitio, centralizada para evitar URLs duplicadas. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://epikas.vercel.app").replace(
  /\/$/,
  "",
);
export const SITE_NAME = "Epikas · Bisutería Artesanal Católica";
export const SITE_DESCRIPTION =
  "Bisutería artesanal católica con piedras naturales y acero inoxidable. Piezas hechas a mano para el día a día.";
export const WHATSAPP_NUMBER = "584245307377";
