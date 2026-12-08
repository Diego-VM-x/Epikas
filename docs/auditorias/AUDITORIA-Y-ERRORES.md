# Auditoría técnica y registro de errores · Epikas-web

Última actualización: 2026-12-06

---

## 1. Errores resueltos recientemente

### 1.1 `FUNCTION_INVOCATION_FAILED` (HTTP 500) en todas las funciones de `api/`

- **Síntoma:** `/api/health` y `/api/image` devolvían `500 Internal Server Error` (`X-Vercel-Error: FUNCTION_INVOCATION_FAILED`). En el frontend, `ImagenSegura.tsx` capturaba el error y mostraba el marcador _"Imagen no disponible"_.
- **Causa raíz:** `package.json` declara `"type": "module"`. En Node.js ESM en Vercel, los imports relativos requieren extensión explícita `.js`. Todos los archivos en `api/*.ts` importaban `"./_credenciales"` sin `.js`, provocando `ERR_MODULE_NOT_FOUND` al iniciar cada función serverless.
- **Solución:** Se actualizaron los 11 archivos en `api/` para importar `"./_credenciales.js"` (commit `8405a45`).
- **Regla para futuros cambios:** Todo import relativo dentro de `api/` debe terminar en `.js` (por ejemplo, `import ... from "./_credenciales.js"`).

### 1.2 `sharp` en `devDependencies` y fallo silencioso en `api/image.ts`

- **Síntoma:** Si `sharp` no estaba disponible en el runtime de Vercel o fallaba al procesar una imagen, `api/image.ts` lanzaba una excepción en el bloque `try` principal y devolvía el SVG de _"Imagen no disponible"_.
- **Solución:**
  - Se movió `"sharp": "^0.35.5"` de `devDependencies` a `dependencies` en `package.json`.
  - En `api/image.ts`, `optimizarImagen` ahora importa `sharp` dinámicamente dentro de un `try/catch` y, ante cualquier fallo, devuelve los bytes originales de Tigris con su `Content-Type` original.
- **Regla para futuros cambios:** Cualquier librería usada en `api/*.ts` debe estar en `dependencies` (nunca solo en `devDependencies`).

---

## 2. Estado actual del proyecto (Auditoría)

### 2.1 TypeScript y Build

- `npm run typecheck` (`tsc --noEmit`): **Pasa sin errores**.
- `npm run build` (`vite build`): **Verificado** (ver resultado de la ejecución).

### 2.2 Suite de tests (`npm test` / Vitest)

En la ejecución completa de `npm test` (46 archivos, 280 tests):

- **39 archivos pasaron** (248 tests).
- **7 archivos fallaron** (32 tests), principalmente por desactualización entre tests y cambios recientes de UI/copy o mocks de Firestore:
  - `src/test/headerActions.test.tsx` (9 fallos)
  - `src/test/coleccionesAdmin.test.tsx` (1 fallo)
  - `src/test/coleccionesEditorProductos.test.tsx` (3 fallos)
  - `src/test/seoFase1.test.ts` (2 fallos en `/api/sitemap`, devuelve 500 en el entorno de test)
- **Nota:** Los tests de imágenes (`src/test/apiImage.test.ts` y `src/test/apiImageFallback.test.ts`) pasan al 100% (10/10).

### 2.3 Archivos duplicados, heredados o innecesarios

- **Carpetas heredadas:**
  - `web-next/`: restos de una migración a Next.js revertida. Además, `npm run lint` puede reportar miles de errores si ESLint escanea `web-next/.next/`.
  - `supabase/`: scripts SQL antiguos; la app ya usa Firebase Auth y Firestore.
- **Archivos sin trackear en la raíz:**
  - `deepseek_text_20261203_5134a6.txt`
  - `docs/propuestas/promp.md`, `docs/propuestas/promp.txt`
  - `logo fondo blanco.jpg`, `logo fondo borgoña.jpg`, `logo sin fondo.png`
  - `preview.log` (log temporal)

### 2.4 Límites de Vercel (Plan Hobby)

- Vercel Hobby permite un máximo de **12 Serverless Functions** en `api/`. Actualmente hay **11 funciones** (`health.ts`, `image.ts`, `images.ts`, `mcp.ts`, `metricas-usuario.ts`, `metricas.ts`, `sign-upload.ts`, `sitemap.ts`, `stock.ts`, `valoraciones.ts`, `venta.ts`; `_credenciales.ts` no cuenta como endpoint por el prefijo `_`).
- **Regla para futuros cambios:** No crear nuevos archivos de endpoint en `api/` sin consolidar alguno existente, o el deploy fallará con `No more than 12 Serverless Functions`.
