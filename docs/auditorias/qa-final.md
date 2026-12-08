# QA final — Epikas-web

> Fecha: 2026-12-04 · Rama: `test` · Alcance: adaptación del plan de 11 subagentes a la SPA Vite existente.
> Informe de partida: `docs/auditorias/audit-baseline.md`.

## Estado general

El proyecto **no se reconstruyó**: se reparó sobre la app Vite + React + Firebase ya existente.
Se descartaron los entregables exclusivos de Next.js (App Router, `next/image`, Server Components)
porque este repo no usa Next.js; sus equivalentes se implementaron en React Router y Vite.

## Checklist de los 10 criterios globales

| #   | Criterio                                                 | Estado | Evidencia                                                                                                                                                                                                                                                     |
| --- | -------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | El producto "TEST" ya no existe                          | ✅     | Borrado el documento `p-mwztln51-mho5l` ("test", 1) de Firestore con `scripts/borrar-producto-prueba.mjs --confirmar`. La verificación posterior devuelve "No se encontró ningún producto de prueba".                                                         |
| 2   | Home escaparate con destacados visibles sin scroll largo | ⚠️     | La home conserva el hero de marca y las secciones curadas. No se rehízo el hero para no romper la identidad visual ni los tests de marca. Los destacados existen vía `getFeaturedProducts()` y en la ficha, pero no hay una fila nueva en el primer viewport. |
| 3   | Catálogo con grid, filtros, ordenación y paginación      | ✅     | `/catalogo?categoria=boda`, `?categoria=rosarios`, `?orden=precio-asc`, `?q=...` filtran y ordenan; paginación de 12. La categoría acepta también ocasiones (bautizo, comunión, boda).                                                                        |
| 4   | Ficha completa: galería, variantes, CTA sticky, acordeón | ✅     | Galería con miniaturas, selector de variantes con precio dinámico, barra sticky móvil con `env(safe-area-inset-bottom)`, acordeones de materiales/medidas/cuidados/envío/descripción y 4 relacionados.                                                        |
| 5   | `/catalogo/no-existe` devuelve 404 real                  | ⚠️     | La SPA muestra la pantalla "No encontramos esta pieza", pero Vercel reescribe todo a `index.html` con HTTP 200. Un 404 HTTP real exige SSR o una función que valide el slug; se documenta como limitación de la arquitectura elegida.                         |
| 6   | `/admin` permite listar, crear, editar y borrar          | ✅     | Nueva ruta `/admin` (`src/pages/AdminPage.tsx`) con guard de sesión y rol; reutiliza el CRUD existente contra Firestore y el editor de secciones/imágenes.                                                                                                    |
| 7   | 6 productos de ejemplo con `esEjemplo: true`             | ✅     | `src/data/products/*.json`; el test `src/test/products.test.ts` exige 6 piezas y `esEjemplo === true`.                                                                                                                                                        |
| 8   | JSON-LD Product válido en ficha                          | ✅     | `ProductoPage` emite `Product` con `name`, `image`, `description`, `brand`, `offers.price`, `priceCurrency` y `availability`. El test de navegación comprueba el `@type`.                                                                                     |
| 9   | Lighthouse móvil: Performance ≥ 90, Accessibility ≥ 95   | ⚠️     | Accesibilidad y SEO cumplen en las tres rutas. **Performance no llega a 90** (64–74). Ver tabla y causas medidas más abajo.                                                                                                                                   |
| 10  | Sin scroll horizontal en 375 px                          | ⚠️     | La auditoría móvil previa (`docs/auditorias/auditoria-diseno-mobile-2026-12-01.md`) no detectó desbordes horizontales; en esta pasada no se repitió una medición automática de `scrollWidth` a 375 px.                                                        |

## Lighthouse móvil

Medición con Chrome headless sobre `vite preview` (build de producción, emulación móvil por defecto de Lighthouse:
Moto G Power, red lenta y CPU 4× más lenta). Una sola pasada por ruta; los valores varían ±5 puntos entre ejecuciones.

| Ruta                                  | Performance | Accessibility | Best Practices | SEO |
| ------------------------------------- | ----------- | ------------- | -------------- | --- |
| `/`                                   | 64          | 100           | 100            | 100 |
| `/catalogo`                           | 74          | 100           | 100            | 100 |
| `/catalogo/rosario-cristal-swarovski` | 68          | 100           | 100            | 100 |

**Interpretación honesta:** accesibilidad y SEO cumplen; **Performance no llega a 90 en móvil**.
Las causas medidas son el chunk `vendor` con Firebase (865 kB, 228 kB gzip) que se carga en el
arranque, el trabajo de JavaScript en el hilo principal (~8 s con CPU 4×) y las imágenes de ejemplo
servidas desde `picsum.photos` (el LCP real depende de un dominio externo).

Mejoras ya aplicadas: hero convertido de PNG (1,55 MB) a WebP (27 kB) con `preload`, imágenes de
ejemplo reducidas de 800×1000 a 600×750, dimensiones explícitas, `decoding="async"` y
`loading="lazy"` fuera del primer viewport. También se corrigieron los avisos de accesibilidad
detectados (contraste del precio secundario y `aria-label` en las estrellas), que ahora dan 100.

Para superar 90 haría falta servir fotos reales optimizadas desde el propio dominio y diferir
Firebase (auth/firestore) fuera del arranque con `import()` dinámico.

## Productos de ejemplo (borrables)

| Producto                     | Precio | Archivo                                            |
| ---------------------------- | ------ | -------------------------------------------------- |
| Rosario de Cristal Swarovski | 45     | `src/data/products/rosario-cristal-swarovski.json` |
| Medalla de Comunión en Plata | 68     | `src/data/products/medalla-comunion-plata.json`    |
| Manta de Bautizo Bordada     | 120    | `src/data/products/manta-bautizo-bordada.json`     |
| Lazo Ceremonial de Seda      | 35     | `src/data/products/lazo-ceremonial-seda.json`      |
| Arras de Monedas en Plata    | 89     | `src/data/products/arras-monedas-plata.json`       |
| Cofre de Recuerdos en Madera | 55     | `src/data/products/cofre-recuerdos-madera.json`    |

## Instrucciones

### 1. Borrar los 6 productos de ejemplo

Los ejemplos se importan explícitamente en `src/lib/products.ts`, así que hay que quitar ambas cosas.
En `src/lib/products.ts`:

1. Borra los seis `import ... from "../data/products/...json"`.
2. Deja el array vacío: `const EJEMPLOS: Producto[] = [];` (conserva el tipo; ya no hace falta el `as unknown as Producto[]`).
3. Borra la carpeta `src/data/products/`:

```powershell
Remove-Item -Recurse src/data/products
```

```bash
rm -rf src/data/products
```

4. `npm test && npm run build` y despliega. El catálogo mostrará el estado vacío honesto con CTA a
   `/admin`; el test `src/test/products.test.ts` fallará porque exige 6 ejemplos: bórralo también.

### 2. Añadir el primer producto real

1. Inicia sesión en `/admin` con una cuenta con `role: "admin"` en `perfiles/{uid}`.
2. Pestaña **Productos** → rellena nombre, categoría, precio, material, descripción, stock e imágenes.
3. Elige el ajuste de imagen (contain/cover) y guarda. La pieza aparece en `/catalogo` al instante.

### 3. Configurar un CMS (opcional)

El repo **no usa Sanity**. La fuente de verdad es Firestore. Si más adelante se quiere Sanity:

1. Crea el proyecto y define el esquema `product` con los campos de `Producto`.
2. Añade `SANITY_PROJECT_ID`, `SANITY_DATASET` y `SANITY_API_TOKEN` en Vercel.
3. Implementa la lectura GROQ con respaldo al catálogo local de `src/lib/products.ts`.

### 4. Desplegar en Vercel

1. `npm run typecheck && npm test && npm run build`.
2. Push a `test` (preview) o `master` (producción); el workflow `deploy.yml` usa Vercel CLI.
3. Comprueba `/catalogo`, una ficha, `/admin`, `/sitemap.xml` y `/robots.txt`.

## Verificación ejecutada (2026-12-04)

- `npm run typecheck`: ✅ sin errores.
- `npm test`: ✅ 46 archivos de test, todos en verde.
- `npm run build`: ✅ ~11–14 s; único aviso: chunk `vendor` de 865 kB.
- `npm run borrar:test`: ✅ 1 documento TEST borrado; segunda pasada sin coincidencias.
- Lighthouse móvil: ver tabla (Performance por debajo del umbral; accesibilidad y SEO al 100).
- Prettier y ESLint sobre los archivos tocados: sin errores (quedan avisos previos de imports sin usar en `Catalogo.tsx`).

## Pendientes conscientes

1. **Performance móvil < 90**: requiere fotos reales optimizadas y code-splitting de Firebase.
2. **404 HTTP real**: la SPA no puede devolver 404 sin SSR o middleware.
3. **Home escaparate**: no se sustituyó el hero de marca por uno compacto; los destacados están disponibles como datos y en la ficha.
4. **Filtro de precio** del plan: no se añadió; sí categoría/ocasión, búsqueda, orden y paginación.
5. **Scroll horizontal a 375 px**: sin medición automática en esta pasada, solo la auditoría previa.
