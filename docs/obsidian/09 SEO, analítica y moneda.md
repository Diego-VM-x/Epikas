---
tipo: nota
area: seo
actualizado: 2026-12-08
tags: [epikas, seo, analitica, moneda]
---

# 09 SEO, analítica y moneda

## Meta por ruta

- `PageMeta` + `aplicarMetaRuta` en `App.tsx`: title, description, canonical, Open Graph y Twitter.
- `SITE_URL` (`VITE_SITE_URL`), `SITE_NAME`, `SITE_DESCRIPTION` en `src/lib/config.ts`.
- `metaPath` por defecto `/`: **la canonical de `/mi-seleccion` apunta a la home** (deuda).

## JSON-LD

- `SchemaMarkup` genera un único `@graph` con Organization/WebSite y `Product` cuando hay ficha.
- `navegacionTienda.test.tsx` verifica `"@type":"Product"`.

## Sitemap y robots

- `api/sitemap.ts` sirve `/sitemap.xml`; `vercel.json` reescribe `/sitemap.xml` → `/api/sitemap`.
- `public/robots.txt` y `public/sitemap.xml` estáticos como respaldo.
- El endpoint depende de Firestore y del service account; en tests falla con 500 (preexistente).

## Analítica

- `src/lib/analytics.ts`: `trackEvent` (Plausible).
- `index.html` incluye el script de Plausible con `data-domain`.
- Métricas propias en `metricas/{productoId}` (ver [[04 Datos y Firestore]]).

## Moneda

`src/contexts/CurrencyContext.tsx`:

- Base **USD**; visualización USD o VES.
- Tasa desde `https://ve.dolarapi.com/v1/dolares/oficial`, refresco cada 5 min.
- Fallback `TASA_VES_FALLBACK = 36.5`; conserva la última tasa buena.
- `formatearPrecioMoneda(precioUSD, moneda, tasa)` y `formatearPrecioDual` para UI y WhatsApp.
- Preferencia en localStorage: `epikas_moneda`.

## Assets sociales

- `public/og-image.png` y `public/logo.png` se generan con `npm run assets` (no editar a mano).

## Relacionado

[[03 Rutas y navegación]] · [[11 Entorno y despliegue]]
