import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfigCompleto, getFirebaseConfig } from "./env";

/**
 * La app debe poder abrirse antes de configurar el backend (para revisar la interfaz).
 * Si faltan variables se usa una configuración local inofensiva: no hay datos remotos,
 * pero ningún import lanza y React puede montar la UI.
 */
export const firebaseDisponible = firebaseConfigCompleto();

const configuracion = firebaseDisponible
  ? getFirebaseConfig()
  : {
      apiKey: "demo",
      authDomain: "demo.firebaseapp.com",
      projectId: "epikas-demo",
      storageBucket: "epikas-demo.appspot.com",
      messagingSenderId: "0",
      appId: "0",
    };

const app = initializeApp(configuracion);

export const auth = getAuth(app);
export const db = getFirestore(app);
