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
 * Una preferencia explícita gana siempre; si no hay ninguna, las animaciones
 * están activas por defecto (incluso si el SO pide movimiento reducido).
 * Quien quiera movimiento reducido puede guardar 'off' desde el control.
 */
export function animacionesActivas(): boolean {
  const override = leerOverrides();
  return override === null ? true : override;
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

/** Alterna la preferencia, la persiste, aplica el dataset y avisa a la UI. */
export function alternarAnimaciones(): boolean {
  const siguiente = !animacionesActivas();
  activarAnimaciones(siguiente);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("epikas:animaciones"));
  }
  return siguiente;
}
