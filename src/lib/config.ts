/** Configuración pública del sitio, centralizada para evitar URLs duplicadas. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://epikas.vercel.app").replace(
  /\/$/,
  "",
);
export const SITE_NAME = "Epikas · Bisutería Católica";
export const SITE_DESCRIPTION =
  "Rosarios, medallas, collares, anillos y pulseras de bisutería católica hechos a mano con fe.";
export const WHATSAPP_NUMBER = "584245307377";
