# Epikas — tienda Next.js (migración por fases)

Esta app es la tienda pública indexable. La app Vite del repositorio raíz sigue sirviendo el panel de administración y se mantiene accesible desde `/admin` de esta app.

## Desarrollo

```bash
npm install
npm run build       # requiere VITE_FIREBASE_PROJECT_ID y VITE_FIREBASE_API_KEY
npm run verify:ssr  # comprueba HTML prerenderizado, sitemap y robots
npm run dev
```

Las variables se leen de `../.env` / `../.env.local` en local y de Vercel en producción:

- `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY` (catálogo en Firestore, lectura pública).
- `TIGRIS_ENDPOINT`, `TIGRIS_BUCKET`, `TIGRIS_ACCESS_KEY_ID`, `TIGRIS_SECRET_ACCESS_KEY` (proxy `/api/image`).
- `VITE_SITE_URL` opcional (default `https://epikas.vercel.app`).
- `NEXT_PUBLIC_PANEL_URL` opcional (default alias de la app Vite).

Sin credenciales de Firebase el catálogo se muestra vacío de forma honesta; nunca se inventan productos.

## Rutas

`/`, `/tienda`, `/productos/[slug]`, `/[categoria]`, `/sobre-epikas`, `/preguntas-frecuentes`, `/envios-y-devoluciones`, `/contacto`, `/admin`, `/privacidad`, `/terminos`, `/sitemap.xml`, `/robots.txt`, `/api/image`.

## Verificación deindexación

Cada ficha se prerenderiza con `generateStaticParams` y contiene HTML real (nombre, precio, schema `Product` y CTA). El `sitemap.xml` de Next incluye las categorías y los productos reales leídos en build.
