import { useEffect, useState, type ImgHTMLAttributes, type SyntheticEvent } from "react";

/**
 * Marcador sobrio, en SVG puro, que sustituye a cualquier imagen que no carga.
 * Mismo lenguaje visual que el marcador del proxy del servidor (api/image.ts):
 * fondo vino, cruz/diamante dorado y texto, sin emojis ni iconos de navegador.
 */
export const FALLBACK_SVG_MARCADOR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#1F1018"/><path d="M200 168L262 230L200 292L138 230Z" fill="none" stroke="#D4AF37" stroke-opacity="0.6" stroke-width="2"/><path d="M200 206v48M176 230h48" fill="none" stroke="#D4AF37" stroke-opacity="0.85" stroke-width="2" stroke-linecap="round"/><text x="200" y="350" fill="#FDFBF7" fill-opacity="0.75" font-family="Georgia,serif" font-size="18" text-anchor="middle">Imagen no disponible</text></svg>`;

export const FALLBACK_IMAGEN_DATA_URI = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  FALLBACK_SVG_MARCADOR,
)}`;

type ImagenSeguraProps = ImgHTMLAttributes<HTMLImageElement> & {
  /** Imagen de reserva. Por defecto, el marcador SVG incluido. */
  fallback?: string;
  "data-testid"?: string;
};

interface EstadoImagen {
  src: string | undefined;
  fallo: boolean;
}

/**
 * Envoltorio de <img> que nunca muestra el icono roto del navegador.
 * Ante el primer error cambia al marcador una sola vez; si cambia la prop
 * `src` (por ejemplo, al navegar la galería), vuelve a intentar con la nueva.
 */
export default function ImagenSegura({
  src,
  fallback = FALLBACK_IMAGEN_DATA_URI,
  onError,
  loading = "lazy",
  decoding = "async",
  ...props
}: ImagenSeguraProps) {
  const [estado, setEstado] = useState<EstadoImagen>({ src, fallo: false });

  useEffect(() => {
    setEstado((actual) => (actual.src === src ? actual : { src, fallo: false }));
  }, [src]);

  const manejarError = (evento: SyntheticEvent<HTMLImageElement, Event>) => {
    onError?.(evento);
    setEstado((actual) => (actual.fallo && actual.src === src ? actual : { src, fallo: true }));
  };

  // Mientras no se procesa el efecto de reinicio, la nueva URL ya se muestra.
  const srcMostrado = estado.fallo && estado.src === src ? fallback : src;

  return (
    <img
      {...props}
      src={srcMostrado}
      loading={loading}
      decoding={decoding}
      onError={manejarError}
    />
  );
}
