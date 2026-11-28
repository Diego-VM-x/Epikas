/** Traduce los códigos de Firebase Auth a mensajes accionables para el usuario. */
export function mensajeErrorAuth(error: unknown): string {
  const codigo = (error as { code?: string } | null)?.code ?? "";
  const original =
    (error as { message?: string } | null)?.message ?? "No se pudo completar la acción";

  switch (codigo) {
    case "auth/operation-not-allowed":
      return "El acceso con Google no está activado en Firebase. Actívalo en Authentication → Sign-in method.";
    case "auth/unauthorized-domain":
      return "Este dominio no está autorizado en Firebase. Añádelo en Authentication → Dominios autorizados.";
    case "auth/popup-closed-by-user":
      return "Cerraste la ventana de Google antes de terminar. Inténtalo de nuevo.";
    case "auth/popup-blocked":
      return "El navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo otra vez.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Correo o contraseña incorrectos.";
    case "auth/email-already-in-use":
      return "Ya existe una cuenta con ese correo.";
    case "auth/weak-password":
      return "La contraseña debe tener al menos 6 caracteres.";
    case "auth/too-many-requests":
      return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
    default:
      return original;
  }
}
