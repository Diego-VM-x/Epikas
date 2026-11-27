/**
 * Siembra un único producto de ejemplo en Firestore.
 * Uso: node --env-file=.env scripts/seed-firestore.mjs
 * La URL de la imagen se obtiene de IMAGEN_EJEMPLO_URL o del script subir-imagen-ejemplo.mjs.
 */
import { pathToFileURL } from "node:url";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

export function productoEjemplo(imagenUrl) {
  return {
    id: "rosario-luz-de-maria",
    slug: "rosario-luz-de-maria",
    nombre: "Rosario Luz de María",
    categoria: "rosarios",
    precio: 549,
    material: "Baño de oro 18k · cuentas de cristal",
    descripcion:
      "Rosario artesanal de cinco misterios con cuentas de cristal facetado. El centro lleva la medalla de la Virgen y un crucifijo trabajado a mano. Se entrega bendecido, listo para acompañar tu oración diaria.",
    imagen: imagenUrl,
    stock: 6,
    materialGrupo: "oro-18k",
    ocasion: ["devocion"],
    nuevo: true,
    favorito: true,
  };
}

export async function sembrar(db, imagenUrl) {
  const producto = productoEjemplo(imagenUrl);
  await db
    .collection("productos")
    .doc(producto.id)
    .set({ ...producto, activo: true, creadoEn: new Date() });
  return producto;
}

async function main() {
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const imagenUrl = process.env.IMAGEN_EJEMPLO_URL;
  if (!serviceAccount || !imagenUrl) {
    console.error("Faltan FIREBASE_SERVICE_ACCOUNT_JSON o IMAGEN_EJEMPLO_URL");
    process.exit(1);
  }

  const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(serviceAccount)) });
  const producto = await sembrar(getFirestore(app), imagenUrl);
  console.log(`Producto de ejemplo creado: ${producto.nombre} (${producto.id})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
