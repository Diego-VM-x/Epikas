/** Configuración pública del sitio, centralizada para evitar URLs duplicadas. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://epikas.vercel.app").replace(
  /\/$/,
  "",
);
export const SITE_NAME = "Epikas · Bisutería Artesanal Católica";
export const SITE_DESCRIPTION =
  "Bisutería artesanal católica hecha a mano con acero, cuentas y tela. Piezas para regalar y acompañar el día a día.";
export const WHATSAPP_NUMBER = "584245307377";
