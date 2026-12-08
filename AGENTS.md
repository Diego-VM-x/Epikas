# AGENTS.md · Epikas-web

## Primera lectura (ahorra tokens)

Antes de explorar el repo, lee `docs/obsidian/00 Índice.md`. Es la base de conocimiento del proyecto: mapa de notas por área (arquitectura, rutas, datos, favoritos/carrito, admin, SEO, comandos, trampas). Abre solo la nota del área que necesites y no repitas recon ya documentado. Si el código contradice una nota, gana el código: corrige la nota. Registra bugs en `docs/obsidian/13 Bugs y correcciones.md`, decisiones en `14 Decisiones.md` y el trabajo de la sesión en `18 Diario de sesiones.md`.

## Qué es este repo

Catálogo e-commerce de bisutería artesanal católica en español (es-VE). La app viva es un **SPA de Vite + React 18 + TypeScript**, con Firebase Auth/Firestore e imágenes en Tigris. Supabase ya no se usa, aunque quedan restos (ver abajo).

- Entry: `src/main.tsx` → `src/App.tsx`. Las rutas de tienda (`/`, `/producto/:slug`, `/catalogo`, `/catalogo/:slug`, `/mi-seleccion`, `/privacidad`, `/terminos`) renderizan el mismo `AppContent`; `/carrito` y `/favoritos` redirigen a `/mi-seleccion`.
- Datos: `src/lib/firestore/*`, `src/contexts/*` y `src/hooks/*`. Funciones serverless de Vercel en `api/` (subida de imágenes, borrado, sitemap, valoraciones).
- Permisos: `firestore.rules` es la fuente de verdad. El rol `admin` vive solo en `perfiles/{uid}.role` y se edita en consola; nunca lo escribas desde el cliente.

## Comandos

Node >= 20 (`.nvmrc`). Instalar con `npm ci`.

| Comando                                     | Uso                                                                                       |
| ------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`                               | Dev server en `http://localhost:3000` (host `0.0.0.0`, puerto estricto 3000; HMR en 3000) |
| `npm run typecheck`                         | `tsc --noEmit` (incluye `src` y `api`)                                                    |
| `npm run lint` / `npm run lint:fix`         | ESLint flat config                                                                        |
| `npm test`                                  | Vitest (`run`, una sola vez)                                                              |
| `npx vitest run src/test/<archivo>.test.ts` | Un solo archivo de tests                                                                  |
| `npm run build`                             | Build de producción en `dist/`                                                            |
| `npm run assets`                            | Regenera `public/og-image.png` y `public/logo.png` desde SVG                              |
| `npm run format` / `npm run format:check`   | Prettier                                                                                  |

Orden de verificación usado en el repo: `typecheck → lint → test → build`. El hook de pre-commit ejecuta `npx lint-staged` (ESLint + Prettier en archivos modificados). Vitest usa jsdom, `src/test/setup.ts` y timeouts de 20 s.

## Configuración y entorno

- Copia `.env.example` a `.env`. Sin las `VITE_FIREBASE_*`, `src/lib/firebase.ts` usa una config demo: la UI monta igual pero no hay datos remotos; un catálogo vacío no significa que el código esté roto.
- `VITE_FIREBASE_*` y `VITE_SITE_URL` son públicas (van al bundle). `FIREBASE_SERVICE_ACCOUNT_JSON`, `TIGRIS_*` y `AWS_*` son **solo servidor/Vercel**, nunca con prefijo `VITE_`.
- Datos de ejemplo (necesitan `.env`): `node --env-file=.env scripts/subir-imagen-ejemplo.mjs` y luego `node --env-file=.env scripts/seed-firestore.mjs`.
- Para subir/borrar fotos, el bucket de Tigris necesita CORS y política S3; ver `docs/guias/VERCEL-ENV.md`. El CSP está en `vercel.json`.
- Deploy: GitHub Actions (`ci.yml` en PRs a `test`/`master`; `deploy.yml` usa Vercel CLI 66.2.0). `vercel.json` reescribe todo lo que no es `/api/` a `index.html` y `/sitemap.xml` a `/api/sitemap`.

## Trampas / código heredado

- **`web-next/` ya no existe**: eran restos (solo `.next`, `node_modules`, `.env.local`) de una migración a Next.js revertida; se eliminaron en la limpieza del 2026-12-08. No crees rutas Next.
- **`npm run lint` puede fallar** por un parse error preexistente en `mcp-server/src/index.ts`; usa ESLint dirigido. `web-next/` ya no está.
- Los hooks `useFavoritosSupabase` y `useCartSupabase` **ya usan Firestore**; el sufijo es histórico. Las variables `VITE_BACKEND` / `VITE_USE_FIREBASE_*` de `src/lib/env.ts` son restos (solo se usan en tests); los workflows de CI/CD todavía inyectan secrets `VITE_SUPABASE_*` obsoletos.
- Los SQL de Supabase quedaron archivados en `docs/archivo/supabase/` (solo referencia, no ejecutar). `src/hooks/useFavoritos.ts` se eliminó. `.qwen/` y `.agents/` se mantienen en disco pero fuera de git.
- `src/i18n/` y `LanguageToggle.tsx` existen pero el provider no está montado: la UI no está traducida al inglés.
- `public/sw.js` es un service worker network-first; `public/og-image.*` y `public/logo.*` se regeneran con `npm run assets` (no edites los PNG a mano).

## Contenido y marca

- Fuente de verdad: `README.md`, `docs/marca/ADN-de-marca.md`, `docs/guias/CONFIGURACION-FIREBASE.md` y `docs/guias/INICIO-RAPIDO.md`. Config pública en `src/lib/config.ts` (nombre del sitio, WhatsApp `584245307377`, `SITE_URL`).
- `docs/propuestas/promp.md` y `docs/propuestas/propuesta-rediseno-seo-cro-2026-11-30.md` son una propuesta de rediseño que contradice la identidad implementada (niega lo devocional/lujo/metales preciosos). La migración a Next.js fue revertida y el conflicto sigue abierto: trátalos como propuesta, no como requisitos ya vigentes; no inventes materiales, precios ni testimonios.
- Los textos y comentarios del repo están en español; mantén ese idioma en UI, comentarios y mensajes de commit.
