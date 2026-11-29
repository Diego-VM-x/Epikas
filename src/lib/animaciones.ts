/** Clave persistida para el opt-in explícito de animaciones. */
export const PREFERENCIA_ANIMACIONES = "epikas_animaciones";

/** 'on' → true, 'off' → false, sin preferencia → null. */
export function leerOverrides(): boolean | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const valor = window.localStorage.getItem(PREFERENCIA_ANIMACIONES);
    if (valor === "on") return true;
    if (valor === "off") return false;
    return null;
  } catch {
    // Almacenamiento bloqueado (modo privado, SSR, etc.): sin preferencia.
    return null;
  }
}

/**
 * Una preferencia explícita gana siempre; si no hay ninguna, se respeta el SO.
 */
export function animacionesActivas(): boolean {
  const override = leerOverrides();
  if (override !== null) return override;
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  try {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}

/** Expone la decisión al CSS antes del primer paint. */
export function aplicarAnimaciones(): void {
  if (typeof document === "undefined" || !document.documentElement) return;
  document.documentElement.dataset.animaciones = animacionesActivas() ? "on" : "off";
}

/** Persiste 'on'/'off' (o borra la clave con null) y vuelve a aplicar el dataset. */
export function activarAnimaciones(forzar: boolean | null): void {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      if (forzar === null) {
        window.localStorage.removeItem(PREFERENCIA_ANIMACIONES);
      } else {
        window.localStorage.setItem(PREFERENCIA_ANIMACIONES, forzar ? "on" : "off");
      }
    } catch {
      // Si no se puede persistir, la preferencia aplica solo a esta sesión.
    }
  }
  aplicarAnimaciones();
}
