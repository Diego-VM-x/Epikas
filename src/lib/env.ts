/** Validación de variables de entorno y interrupts de backend por dominio. */

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const VARIABLES: (keyof FirebaseConfig)[] = [
  "apiKey",
  "authDomain",
  "projectId",
  "storageBucket",
  "messagingSenderId",
  "appId",
];

const NOMBRES: Record<keyof FirebaseConfig, string> = {
  apiKey: "VITE_FIREBASE_API_KEY",
  authDomain: "VITE_FIREBASE_AUTH_DOMAIN",
  projectId: "VITE_FIREBASE_PROJECT_ID",
  storageBucket: "VITE_FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "VITE_FIREBASE_MESSAGING_SENDER_ID",
  appId: "VITE_FIREBASE_APP_ID",
};

export function firebaseConfigCompleto(): boolean {
  return VARIABLES.every((clave) => Boolean(import.meta.env[NOMBRES[clave]]));
}

export function getFirebaseConfig(): FirebaseConfig {
  const config = {} as FirebaseConfig;
  for (const clave of VARIABLES) {
    const nombre = NOMBRES[clave];
    const valor = import.meta.env[nombre];
    if (!valor) throw new Error(`Falta ${nombre} en .env`);
    config[clave] = String(valor);
  }
  return config;
}

export type DominioBackend =
  "auth" | "productos" | "favoritos" | "carrito" | "config" | "secciones";

export function usarFirebase(dominio: DominioBackend): boolean {
  if (import.meta.env.VITE_BACKEND !== "firebase") return false;
  const flag = import.meta.env[`VITE_USE_FIREBASE_${dominio.toUpperCase()}`];
  return flag === true || flag === "true";
}
