# Migración a Next.js por fases — Epikas

**Fecha:** 2026-11-30 · **Motivo:** la web no aparece en el buscador porque las fichas de producto se sirven como SPA: el HTML inicial solo contiene el `<title>` y el contenido se genera en el navegador. Google puede ejecutar JS, pero el rastreo es más lento y menos fiable; además no hay páginas de categoría ni URLs canónicas por producto en HTML.

## Fase 0 (hecha)

- Copy honesto, metadatos, canonical por ruta, sitemap dinámico, schema y accesibilidad AA en la app Vite actual.
- `npm test` 42/255, Lighthouse A11y/BP/SEO = 1.00.

## Fase 1 (esta fase)

Crear `web-next/`, una app Next.js 15 App Router que convive con la app Vite:

- **Rutas estáticas/indexables:** `/`, `/tienda`, `/productos/[slug]`, `/[categoria]`, `/sobre-epikas`, `/preguntas-frecuentes`, `/envios-y-devoluciones`, `/contacto`, `/privacidad`, `/terminos`.
- **HTML en servidor:** cada ficha y categoría se prerenderiza con `generateStaticParams`; `generateMetadata` por ruta con canonical, OG y Twitter.
- **Datos reales:** lectura de Firestore por REST en build (`VITE_FIREBASE_PROJECT_ID` + `VITE_FIREBASE_API_KEY`). Sin productos = estado vacío honesto con WhatsApp; nunca se inventan piezas.
- **Sitemap y robots** generados por Next (`app/sitemap.ts`, `app/robots.ts`).
- **Imágenes:** `next/image` con proxy `/api/image` hacia Tigris.
- **Sin dependencias nuevas** fuera de Next/React/TypeScript. Firebase Admin no se añade en esta fase.

## Verificación de la fase 1

- `next build` con credenciales reales prerenderiza `/productos/test`; `npm run verify:ssr` confirma HTML con nombre, precio, schema `Product`, CTA de WhatsApp, sitemap con `/productos/test` y `robots.txt` con `Allow: /`.
- Deploy público de la nueva app: `https://epikas-next-dl2pjbq4s-diego-vm-xs-projects.vercel.app/productos/test` devuelve contenido real sin JavaScript (verificado con `webfetch`), a diferencia de la app Vite actual.
- `npm audit --omit=dev` en `web-next`: 0 vulnerabilidades (Next 16.4.6).
- `/admin` redirige al alias de producción de la app Vite para no perder el panel durante la transición.

## Corte a producción realizado

- `epikas.vercel.app` apunta ahora al proyecto **`epikas-next`** (deploy de producción `2sRqCjDZSz3EjBeAwnCBiSmrHEdN`); el propio deploy muestra `Aliased https://epikas.vercel.app`.
- Verificado con `webfetch` sin autenticación: `/`, `/productos/test` y `/rosarios` devuelven HTML con contenido real y sin JavaScript.
- `sitemap.xml` público incluye categorías y `/productos/test`.
- El panel admin sigue disponible en `/admin`, que redirige al alias de producción de la app Vite; se desactivó la protección SSO de ese proyecto para que el alias público funcione.
- La app Vite original sigue desplegada en su proyecto `epikas` para administración; la tienda pública es Next.js.

## Fase 2 (siguiente)

- Mover el panel admin a `web-next` (o dejarlo en un subdominio `admin.epikas...`) y definir la fuente de datos única.
- Añadir `next/font`, optimización real de imágenes y caché ISR (`revalidate`) para precio/stock.
- Redirecciones 301 desde las rutas antiguas `/producto/:slug` a `/productos/:slug`.
- Verificar el sitio en Google Search Console: pedir indexación de un par de URLs y revisar cobertura.

## Fase 3

- Checkout real cuando se confirme el proveedor de pago; FAQ ampliada y guías de cuidado; SEO local.

## Sobre la visibilidad del repositorio

Sí, se puede poner en privado: GitHub permite repositorios privados en el plan gratuito. En Vercel, un repo privado funciona siempre que la integración de GitHub tenga acceso. Antes de hacerlo:

1. Confirmar que no hay secretos en el historial (ya verificado: `.env` y el JSON de servicio ignorados y nunca versionados).
2. Rotar la cuenta de servicio de Firebase si alguna vez se compartió el JSON local.
3. Cambiar en GitHub: **Settings → General → Danger Zone → Change repository visibility → Private**.

**Consecuencias:** se pierden forks/stars públicos y el código deja de ser visible; las URLs de producción siguen siendo públicas (la privacidad del repo no oculta la web). La CLI `gh` no está instalada en esta máquina; el cambio debe hacerse en la web de GitHub o instalando `gh`.
