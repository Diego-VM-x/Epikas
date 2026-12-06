/**
 * Tipos internos del panel de administración.
 * Separados de src/types.ts para no acoplar el admin al dominio público.
 */

/** Dominios principales del admin. */
export type AdminDominio = "landing" | "catalogo" | "configuracion" | "imagenes" | "marketing";

/** Vistas dentro de cada dominio. */
export type AdminVista =
  | "landing-index"
  | "portada"
  | "colecciones"
  | "nosotros"
  | "sacramentos"
  | "orden-secciones"
  | "catalogo-index"
  | "producto-editor"
  | "textos-catalogo"
  | "imagenes-tigris"
  | "config-global"
  | "metricas";

/** Resultado estandarizado de una acción del admin (superficie para MCP). */
export interface AdminResultado<T = unknown> {
  ok: boolean;
  datos?: T;
  error?: string;
}

/** Campos editables de la portada (portada_config/main en Firestore). */
export interface AdminPortadaConfig {
  titulo_linea1: string;
  titulo_linea2: string;
  titulo_joya: string;
  subtitulo: string;
  escritura: string;
  referencia: string;
  taller_texto: string;
  badge1: string;
  badge2: string;
  banner_url: string;
  producto_destacado_id: string | null;
  destacados_ids: string[];
}

/** Campos editables de configuración global (site_config / portada_config). */
export interface AdminConfigGlobal {
  nombre_sitio: string;
  whatsapp: string;
  descripcion: string;
  url_sitio: string;
}
