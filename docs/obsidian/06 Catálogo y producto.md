---
tipo: nota
area: tienda
actualizado: 2026-12-08
tags: [epikas, catalogo, producto]
---

# 06 Catálogo y producto

## Componentes

- `src/components/Catalogo.tsx`: catálogo completo con filtros, búsqueda, orden y tarjetas.
- `src/components/CatalogoPage.tsx`: página `/catalogo`; recibe `favoritos`, `esFavorito`, `onToggleFavorito` y se los pasa a `Catalogo`.
- `src/components/ProductoPage.tsx`: ficha en `/catalogo/:slug` y `/producto/:slug`.
- `src/components/EpikasDynamicPage.tsx`: home con secciones dinámicas.
- `src/components/Destacados.tsx`, `Colecciones.tsx`, `Nosotros.tsx`, `Sacramentos.tsx`, `Portada.tsx`.

## Tarjeta de producto

- Imagen con `ImagenSegura` + `srcSet` optimizado.
- Badges: Destacada, Nuevo/Ejemplo, Agotado.
- **Corazón** arriba a la derecha (`aria-label` "Agregar a favoritos"/"Quitar de favoritos").
  - `e.stopPropagation()` para no abrir la ficha.
  - Relleno (`IconoCorazonFill` + `bg-oro-400`) cuando es favorito.
- Agregar al carrito y CTA de WhatsApp.
- Stock visible; `estaDisponible` / `cantidadValida` en `src/lib/stock.ts`.

### Bug corregido (2026-12-08)

`CatalogoPage` pasaba `favoritos={[]}`, `esFavorito={() => false}` y `onToggleFavorito={() => undefined}`: el corazón del catálogo no hacía nada. Ahora recibe los props reales de `App.tsx`. Regresión cubierta en `navegacionTienda.test.tsx`.

## Filtros y orden

- Categorías: `CATEGORIAS`; ocasiones: `OCASIONES` (bautizo, comunión, boda...). `?categoria=` acepta ambas.
- Búsqueda: `?q=`.
- Orden: `OPCIONES_ORDEN` (`?orden=`), por defecto `nuevos`.
- Lógica en `src/lib/filtros.ts` y `src/lib/catalogo.ts` (`slugDe`).

## Imágenes

- Subida firmada (`api/sign-upload.ts`) a Tigris.
- `src/lib/uploadImage.ts`, `src/components/ImageUpload.tsx`, `GaleriaAdmin.tsx`.
- `ImagenSegura` evita imágenes rotas; `LazyImage` para carga diferida.
- `urlImagenOptimizada` / `srcSetImagen` generan variantes.

## Datos de ejemplo

`src/data/seed.ts` y scripts. Las piezas de ejemplo llevan `esEjemplo: true`. Si Firestore está vacío la UI puede mostrar ejemplos; un catálogo vacío no significa que el código esté roto.

## Ficha

- Ruta indexable `/catalogo/:slug`; también `/producto/:slug`.
- Galería, materiales, descripción, stock, valoraciones (`ValoracionesProducto`).
- JSON-LD por producto en `SchemaMarkup`.
- Abrir desde la home usa `abrirProducto` (modal) sin cambiar de ruta.

## Relacionado

[[05 Favoritos y carrito]] · [[09 SEO, analítica y moneda]] · [[07 Panel de administración]]
