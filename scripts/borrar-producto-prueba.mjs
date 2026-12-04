/**
 * Localiza y borra el producto de prueba ("TEST") de Firestore.
 *
 * Uso:
 *   node --env-file=.env scripts/borrar-producto-prueba.mjs            # solo muestra
 *   node --env-file=.env scripts/borrar-producto-prueba.mjs --confirmar
 *
 * Requiere FIREBASE_SERVICE_ACCOUNT_JSON (solo servidor; nunca con prefijo VITE_).
 * El script es idempotente: si no encuentra nada, termina sin tocar la base.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const PATRON_PRUEBA = /^(test|prueba|demo|ejemplo)\b/i;

/** Un documento es de prueba si su nombre empieza por TEST/PRUEBA/DEMO o vale 1. */
export function esProductoDePrueba(doc) {
  const nombre = String(doc.nombre ?? "").trim();
  const precio = Number(doc.precio ?? 0);
  const id = String(doc.id ?? "").toLowerCase();
  return (
    PATRON_PRUEBA.test(nombre) ||
    /(^|[-_])(test|prueba|demo)([-_]|$)/.test(id) ||
    (precio > 0 && precio <= 1)
  );
}

function cargarCredencial() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw && raw.trim().startsWith("{")) return cert(JSON.parse(raw));
  const ruta = process.env.FIREBASE_SERVICE_ACCOUNT_FILE;
  if (ruta) return cert(JSON.parse(readFileSync(ruta, "utf8")));
  throw new Error(
    "Falta FIREBASE_SERVICE_ACCOUNT_JSON (o FIREBASE_SERVICE_ACCOUNT_FILE) en el entorno.",
  );
}

export async function buscarProductosDePrueba(db) {
  const snap = await db.collection("productos").get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((p) => p.activo !== false && esProductoDePrueba(p));
}

export async function borrarProductosDePrueba(db, confirmar) {
  const encontrados = await buscarProductosDePrueba(db);
  if (!encontrados.length) {
    console.log("No se encontró ningún producto de prueba. Nada que borrar.");
    return [];
  }
  console.log(`Productos candidatos (${encontrados.length}):`);
  for (const p of encontrados) {
    console.log(`  - ${p.id} · "${p.nombre ?? "(sin nombre)"}" · precio ${p.precio ?? "?"}`);
  }
  if (!confirmar) {
    console.log("\nModo simulación. Añade --confirmar para borrarlos de Firestore.");
    return [];
  }
  for (const p of encontrados) await db.collection("productos").doc(p.id).delete();
  console.log(`\nBorrados ${encontrados.length} documentos de Firestore.`);
  return encontrados;
}

async function main() {
  const confirmar = process.argv.includes("--confirmar");
  const app = getApps()[0] ?? initializeApp({ credential: cargarCredencial() });
  await borrarProductosDePrueba(getFirestore(app), confirmar);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
