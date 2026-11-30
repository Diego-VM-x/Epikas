import fs from "node:fs";
import path from "node:path";

const raiz = process.cwd();
const lectura = (relativa) => fs.readFileSync(path.join(raiz, relativa), "utf8");
const fallos = [];
const comprobar = (nombre, condicion) => {
  console.log(`${condicion ? "OK  " : "FAIL"} ${nombre}`);
  if (!condicion) fallos.push(nombre);
};

const rutaFicha = ".next/server/app/productos/test.html";
if (fs.existsSync(path.join(raiz, rutaFicha))) {
  const html = lectura(rutaFicha);
  const texto = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  comprobar("la ficha se prerenderiza con HTML", html.length > 5000);
  comprobar("el HTML contiene el nombre del producto", texto.includes("test"));
  comprobar("el HTML contiene precio", texto.includes("Bs."));
  comprobar("el HTML contiene schema Product", html.includes('"@type":"Product"'));
  comprobar("el HTML contiene CTA de WhatsApp", texto.toLowerCase().includes("whatsapp"));
} else {
  comprobar("existe ficha prerenderizada", false);
}

const sitemap = lectura(".next/server/app/sitemap.xml.body");
comprobar("sitemap contiene /tienda", sitemap.includes("/tienda"));
comprobar("sitemap contiene /productos/test", sitemap.includes("/productos/test"));
comprobar("robots permite el rastreo", lectura(".next/server/app/robots.txt.body").includes("Allow: /"));

if (fallos.length) {
  console.error(`\n${fallos.length} comprobación(es) fallida(s)`);
  process.exit(1);
}
console.log("\nVerificación SSR/Sitemap correcta");
