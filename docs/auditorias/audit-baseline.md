# Auditoría y línea base — Epikas-web

> Fecha: 2026-12-03 · Rama actual: `master` · Commit de referencia: `8b4e29c`
> Alcance: repositorio completo, con foco en la app que se despliega (`src/`).
> Este documento es el entregable del **Sub-agente 0** y es bloqueante: sin él no se toca código.

## Resumen ejecutivo (leer antes que nada)

**El plan de 11 sub-agentes fue escrito para otro proyecto (Next.js App Router) y no coincide con este repo.**
Epikas-web es una **SPA de Vite + React 18 + TypeScript** con React Router, Tailwind v4, Firebase y Vercel Functions.
No existe `/app`, ni `/pages`, ni `next.config`, ni `tailwind.config.ts`, ni shadcn/ui, ni Sanity.
`web-next/` solo contiene restos generados (`.next`, `node_modules`, `.env.local`) de una migración revertida.

Además, buena parte de lo que el plan pide "construir" **ya existe y funciona**: catálogo con filtros,
ordenación y paginación; ficha con galería, variantes de cantidad, relacionados, acordeón parcial y JSON-LD;
panel de administración con CRUD real contra Firestore (montado como modal, no como ruta); SEO básico; tests.

Por tanto, aplicar el plan literalmente implicaría **reconstruir el proyecto desde cero**, algo que el propio
plan prohíbe. La vía correcta es **adaptar los objetivos del plan a la arquitectura Vite existente**.

## 1. Stack confirmado

| Elemento     | Estado real                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Framework    | **Vite 6.4.6** + React 18.2 + TypeScript 5.7                                                                      |
| Next.js      | **No instalado.** `web-next/` es basura de una migración revertida (solo `.next`, `node_modules`, `.env.local`)   |
| Enrutado     | **React Router DOM 7.18** (`src/App.tsx`)                                                                         |
| Estilos      | **Tailwind CSS v4** vía `@tailwindcss/vite`; tokens en `src/index.css` con `@theme` (no hay `tailwind.config.ts`) |
| UI kit       | **No hay shadcn/ui**; componentes propios en `src/components/` + `lucide-react`                                   |
| Estado/datos | Firebase 13 (Auth + Firestore) con `onSnapshot`; datos locales de respaldo en `src/data/seed.ts`                  |
| Imágenes     | Tigris (S3) para subidas; componente propio `ImagenSegura`/`LazyImage` (no `next/image`)                          |
| CMS          | **No hay CMS.** La edición es el `AdminPanel` (modal) contra Firestore                                            |
| Tests        | Vitest 5 + Testing Library (jsdom), ~50 archivos en `src/test/`                                                   |

## 2. Rutas existentes

Definidas en `src/App.tsx`:

| Ruta              | Componente                    | Notas                                                               |
| ----------------- | ----------------------------- | ------------------------------------------------------------------- |
| `/`               | `AppContent`                  | Landing por secciones dinámicas (`PageSection`) + catálogo embebido |
| `/producto/:slug` | `AppContent`                  | Abre `DetalleModal` sobre la home (ruta heredada)                   |
| `/catalogo`       | `CatalogoPage`                | Catálogo navegable con `?categoria` y `?q`                          |
| `/catalogo/:slug` | `ProductoPage`                | Ficha individual                                                    |
| `/privacidad`     | `PoliticaPrivacidad`          |                                                                     |
| `/terminos`       | `TerminosCondiciones`         |                                                                     |
| `*`               | `<Navigate to="/" replace />` | **Cualquier ruta desconocida, incluida `/admin`, cae en la home**   |

No existen rutas `/admin`, `/bautizo`, `/comunion`, ni `/boda`. Las categorías se filtran por query string.

## 3. Contenido actual de /catalogo (por qué solo hay 1 producto)

`CatalogoPage` usa los productos remotos **si hay al menos uno**; solo si Firestore devuelve una lista vacía
cae a la semilla local:

```ts
const productos = remotos.length ? remotos : getProductosLocales();
```

- `src/data/seed.ts` contiene **9 piezas de ejemplo** (rosarios, medallas, collares, anillos, pulseras), ninguna marcada como ejemplo.
- En producción, la colección Firestore `productos` (filtrada por `activo == true`) contiene **un único documento: "TEST" a 1,00 USD**.
- Como Firestore devuelve 1 documento, la semilla nunca se usa → el catálogo muestra solo "TEST".
- **El producto TEST no existe en el código**: está en la base de datos de Firestore del proyecto. No se elimina con un commit; hay que borrarlo desde el panel (con un admin) o desde la consola de Firebase.

## 4. Contenido actual de /admin (por qué devuelve la home)

- No hay ruta `/admin`. React Router la captura con `<Route path="*" element={<Navigate to="/" replace />} />`.
- El panel real es `src/components/AdminPanel.tsx`, un **modal** que se abre desde el header/botón de admin y exige `role: "admin"` en `perfiles/{uid}`.
- Hace CRUD real contra Firestore: crear, editar, borrar, galería de imágenes, secciones y subida a Tigris.
- Conclusión: la queja "el panel no existe" es cierta a nivel de URL; la funcionalidad sí existe, pero está escondida tras autenticación.

## 5. Dónde está definido el producto "TEST" y cómo se sirve

| Origen                              | ¿Contiene TEST?                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/`, `api/`, `scripts/`, `data/` | **No.** Se buscó `TEST` en todo el código y solo aparece en `docs/propuestas/promp.txt` (el propio encargo) |
| Firestore `productos`               | **Sí, es la única fuente del TEST visible en producción**                                                   |
| `src/data/seed.ts`                  | No                                                                                                          |

Flujo: `useProductos` → `suscribirProductos` (`productos` donde `activo == true`) → `CatalogoPage` → `Catalogo`.

## 6. Variables de entorno pendientes

- **Firebase cliente** (`VITE_FIREBASE_*`): presentes en `.env`, necesarias para auth/datos reales.
- **Servidor/Vercel** (`FIREBASE_SERVICE_ACCOUNT_JSON`, `TIGRIS_*`, `AWS_*`): solo para `api/`, no deben llevar prefijo `VITE_`.
- **CMS**: no hay ninguna variable de CMS/Sanity. Si se opta por CMS, habría que crearlas.
- **Restos obsoletos**: `VITE_SUPABASE_*` siguen inyectándose en CI aunque Supabase ya no se usa.

## 7. Resultado de `npm run build`

✅ **Pasa** (2026-12-03):

```
vite v6.4.6 building for production...
✓ 120 modules transformed.
dist/index.html                       3.16 kB │ gzip:   1.02 kB
dist/assets/index-*.css             119.23 kB │ gzip:  19.18 kB
dist/assets/AdminPanel-*.js          26.29 kB │ gzip:   6.59 kB
dist/assets/index-*.js              180.06 kB │ gzip:  50.32 kB
dist/assets/vendor-*.js             865.11 kB │ gzip: 228.40 kB
✓ built in 32.40s
(!) Some chunks are larger than 500 kB after minification.
```

Única advertencia: el chunk `vendor` (865 kB) supera el límite de Vite. No rompe el build.

⚠️ Hay **cambios sin commitear del usuario** en `src/types.ts` y tres tests (`imagen_fit`, moneda en header).
No forman parte de esta auditoría y **no se deben incluir en los commits de la migración**.

## 8. Lighthouse móvil

No se ejecutó Lighthouse en esta pasada (requiere Chrome headless + build servida). La referencia más reciente
es `docs/auditorias/auditoria-diseno-mobile-2026-12-01.md`, que midió sobre la build:

- **Accessibility 100 / Best Practices 100 / SEO 100** (viewport escritorio 1000 px; Lighthouse no evalúa densidad móvil).
- Problemas móviles detectados y priorizados: hero de 100svh, barra de filtros de ~440 px, textos < 12 px,
  objetivos táctiles < 44 px y contraste 4,2:1 en `text-oro-600`.
- Ese informe advierte que `npm run typecheck` y 3 tests fallaban por los cambios sin commitear del usuario.

Para reproducir:

```bash
npm run build
npx vite preview --port 4173
npx lighthouse http://localhost:4173/catalogo --preset=desktop --view
```

## 9. Plan de migración propuesto (5 líneas)

1. **No migrar de framework.** Reparar sobre la SPA Vite actual y descartar los entregables exclusivos de Next (`app/`, `next/image`, `generateMetadata`, Server Components).
2. **Datos**: crear `src/lib/products.ts` con la API pedida (`getAllProducts`, `getProductBySlug`, `getFeaturedProducts`, `getProductsByCategory`, `getRelatedProducts`, `getAllSlugs`) sobre Firestore + semilla, y ampliar `Producto` con `esEjemplo`, `variantes`, `medidas`, `cuidados`, `envio`, `fechaCreacion`.
3. **Limpieza**: borrar el documento TEST de Firestore (acción manual del dueño o script admin), retirar la semilla del catálogo público cuando haya datos reales, y añadir `/admin` como ruta real que renderice el panel existente (con guard de rol).
4. **Producto**: completar la ficha existente (acordeón de materiales/medidas/cuidados/envío, variantes con precio dinámico, barra sticky con `safe-area-inset`) en lugar de reescribirla.
5. **QA**: ejecutar `typecheck → lint → test → build`, Lighthouse móvil en `/`, `/catalogo` y `/catalogo/[slug]`, y documentar en `docs/auditorias/qa-final.md`; el deploy sigue siendo el workflow de Vercel ya existente.

## Discrepancias entre el plan y el repo (bloqueantes del plan literal)

| El plan asume                                     | Realidad                                             |
| ------------------------------------------------- | ---------------------------------------------------- |
| Next.js App Router (`/app`)                       | Vite SPA (React Router)                              |
| `/admin` devuelve la home por error               | No existe `/admin`; el panel es un modal autenticado |
| Producto TEST hardcodeado                         | TEST vive en Firestore, no en el código              |
| No hay catálogo/ficha/admin                       | Catálogo, ficha y CRUD ya existen y funcionan        |
| 6 productos de ejemplo en `/data/products/*.json` | 9 productos semilla en `src/data/seed.ts`            |
| Sanity Studio                                     | No hay CMS                                           |
| `tailwind.config.ts`                              | Tailwind v4 configurado en CSS (`@theme`)            |

**Conclusión:** antes de ejecutar cualquier sub-agente hay que decidir entre (A) adaptar el plan a Vite
(recomendado, respeta "no reconstruir") o (B) migrar el proyecto a Next.js (reescritura completa).

## Productos de ejemplo creados (borrables)

Los 6 ejemplos del plan viven como JSON en `src/data/products/` y se sirven a través de
`src/lib/products.ts` mientras Firestore no tenga piezas publicadas. Todos llevan `esEjemplo: true`.

| Producto                     | Precio | Archivo                                            |
| ---------------------------- | ------ | -------------------------------------------------- |
| Rosario de Cristal Swarovski | 45     | `src/data/products/rosario-cristal-swarovski.json` |
| Medalla de Comunión en Plata | 68     | `src/data/products/medalla-comunion-plata.json`    |
| Manta de Bautizo Bordada     | 120    | `src/data/products/manta-bautizo-bordada.json`     |
| Lazo Ceremonial de Seda      | 35     | `src/data/products/lazo-ceremonial-seda.json`      |
| Arras de Monedas en Plata    | 89     | `src/data/products/arras-monedas-plata.json`       |
| Cofre de Recuerdos en Madera | 55     | `src/data/products/cofre-recuerdos-madera.json`    |

> Para borrarlos: quita los 6 `import` de `src/lib/products.ts`, vacía su array `EJEMPLOS` y elimina
> la carpeta `src/data/products/` (el test `src/test/products.test.ts` también). Después, despliega.
> Las imágenes son de `picsum.photos`, marcadas como ejemplo, y no representan producto real.

## Adaptaciones respecto al plan original

- **No hay Next.js**: `getAllProducts`, `getProductBySlug`, `getFeaturedProducts`, `getProductsByCategory`,
  `getRelatedProducts` y `getAllSlugs` viven en `src/lib/products.ts` y se consumen desde React Router.
- **/admin ya es una ruta real** (`src/pages/AdminPage.tsx`) que reutiliza el panel existente con guard de rol.
- **El producto TEST se borra con un script** (`scripts/borrar-producto-prueba.mjs`), no con un commit.
- **La categoría "detalles"** se añadió para las piezas que no son bisutería (manta, lazo, arras, cofre).
- **Precios en USD**, coherentes con el resto de la tienda (que muestra además Bs.); el plan hablaba de EUR.
