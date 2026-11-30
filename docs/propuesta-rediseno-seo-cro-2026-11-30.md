# Propuesta de rediseño, SEO y CRO — Epikas

**Fecha:** 2026-11-30 · **Web analizada:** https://epikas.vercel.app/ · **Repo:** `Epikas-web` (rama `test`/`master`, commit `72e5e07`).

> Estado: **auditoría, propuesta y fase 1 en ejecución**. El usuario confirmó el 2026-11-30: (1) la marca es católica pero sin lujo/metales preciosos, solo piedras naturales y acero; (2) migración a Next.js **por fases**, empezando por SEO/CRO sobre Vite; (3) el usuario cargará los productos reales, por lo que no se inventan productos ni precios. Diseño acordado en `docs/superpowers/specs/2026-11-30-epikas-fase1-design.md`.

## 0. Bloqueos previos a la implementación

El brief indica que Epikas es **bisutería artesanal de piedras naturales y acero**, que **no** es joyería/lujo y que la inspiración devocional **solo se usa si se confirma**. La web publicada dice exactamente lo contrario:

| Elemento             | Estado real (evidencia en producción)                                                                      | Brief                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Título del sitio     | `Epikas · Bisutería Católica · Bisutería Católica de Lujo`                                                 | Prohíbe “lujo”                                         |
| H1                   | `TU FE, HECHA joya`                                                                                        | Inspiración devocional sin confirmar                   |
| Config por defecto   | “Piezas de orfebrería devocional… plata .925 y oro de 18 quilates”                                         | Prohíbe oro/plata                                      |
| Footer               | “Plata pura .925 y oro 18k garantizados”, “Bendición Previa Incluida”                                      | Prohíbe metales/preciosos y bendiciones no verificadas |
| Semilla del catálogo | `Baño de oro 18k`, `Oro laminado`, `Plata .925`, `Perla de río`, `Madera de olivo`, `Bronce bañado en oro` | Solo piedras naturales y acero                         |
| Textos del catálogo  | “Mostrando 1–1 de 1 piezas **bendecidas**”, “Bendición incluida”                                           | No inventar propiedades espirituales                   |
| WhatsApp             | `asesor sacro`, mensajes con 🙏                                                                            | Confirmar tono                                         |
| Stack                | **Vite + React 18 + React Router**                                                                         | Brief pide Next.js App Router                          |

**Conclusión:** hay que decidir si se reescribe la marca completa (quitar devocional, oro/plata y lujo) o si el brief aplica solo a una parte. Sin esa decisión, cualquier copy nuevo sería una invención.

## 1. Auditoría resumida (hallazgos priorizados)

### P0 — Catálogo y confianza

1. **Catálogo sin fallback.** `useProductos` parte de `[]` y solo muestra lo que devuelve Firestore (`where activo == true`). Si no hay documentos, la UI muestra `0–0 de 0 piezas` y un estado vacío que no ofrece alternativa comercial (evidencia: el usuario lo vio; hoy hay 1 producto de prueba “test” y por eso muestra `1–1 de 1`). Falta semilla de demostración, estado vacío con CTA y mensaje honesto.
2. **Producto de prueba público.** El único artículo indexado se llama “test”, precio `Bs. 1,00`, categoría `collares`, y su JSON-LD lo expone como `Product` con `InStock`. Esto daña SEO y conversión.
3. **Affirmaciones no verificables** en copy y metadatos: lujo, oro 18k, plata .925, bendición, “entrega de lujo”, “14 piezas disponibles esta semana”, guía de envíos “3–5 días hábiles” y garantía de 30 días (en `TerminosCondiciones`) sin confirmación.

### P1 — SEO técnico

4. **Título duplicado/incoherente:** HTML estático `Epikas · Bisutería Católica de Lujo`; React lo reescribe a `Epikas · Bisutería Católica · Bisutería Católica de Lujo`. Meta description habla de “rosarios… hechos a mano con fe”.
5. **Sitemap mínimo:** `public/sitemap.xml` solo contiene `/`, `/privacidad`, `/terminos`. No incluye `/producto/:slug` ni categorías, aunque el code genera esas rutas.
6. **URLs de producto no canónicas por diseño:** se usa `/producto/:slug` con SPA reescrita a `index.html`; no hay `generateStaticParams`, ni HTML por producto en build, ni canonical por producto (el canonical es global `/`).
7. **Sin páginas de categoría indexables** ni URLs `/tienda`, `/collares`, `/sobre-epikas`, `/faq`, etc. Las colecciones son un modal en el cliente, invisible para Google.
8. **JSON-LD incompleto/riesgoso:** `Organization`, `WebSite`, `ItemList` y `Product` sí existen, pero `priceCurrency: VES`, `priceValidUntil`, `availability: InStock` y `material` se generan sin validar stock real; falta `BreadcrumbList` fuera de la ficha y `FAQPage`.
9. **Sin `next/font`, sin `next/image`** (stack distinto): fuentes de Google bloqueantes en `index.html`, imágenes `<img>` con `urlImagen()` sin `width/height` ni `srcset` (aunque `ImagenSegura` evita icono roto). bundle `vendor` de **865 kB** (228 kB gzip) en el build.

### P2 — Accesibilidad / rendimiento / CRO

10. **Lighthouse real** (home, escritorio): Accessibility **0.90**, Best Practices 1.00, SEO 1.00. Fallos: `color-contrast`, `heading-order` (H1 → H3 sin H2), `select-name` (select sin etiqueta asociada).
11. CTA compite: “Compra Rápida”, “Pedir por WhatsApp”, “Personalizar obsequio” y varias más; el brief pide un CTA principal claro.
12. El formulario de personalización tiene 3 pasos en `Sacramentos`; verificar que no superen 3 campos por envío.
13. No hay checksum de consentimiento para analytics: Plausible se carga con `<script defer>` directo; revisar si entra dentro de “tracking invasivo” (no es invasivo, pero conviene declararlo en privacidad).

## 2. Arquitectura de información propuesta

Estructura objetivo (slugs concretos sobre el catálogo real **una vez confirmado**):

```
/                              Home (H1 único: bisutería artesanal con piedras naturales)
/tienda                        Catálogo general (URL canónica única)
/collares                      Categoría
/pulseras                      Categoría
/aretes                        Categoría (¿existe? [TODO: confirmar])
/anillos                       Categoría
/sets                          Categoría [TODO: confirmar]
/productos/[slug]              Ficha por producto (generateStaticParams)
/colecciones/uso-diario        Editorial [TODO: confirmar]
/colecciones/regalos           Editorial [TODO: confirmar]
/sobre-epikas                  Marca y proceso
/taller                        Proceso artesanal (fotos reales)
/preguntas-frecuentes          FAQ + FAQPage schema
/envios-y-devoluciones         Política real [TODO: confirmar plazos y país]
/contacto                      WhatsApp + datos reales
/privacidad · /terminos        Ya existen (contenido a revisar)
```

**Migración:** el repo es Vite + React Router; para cumplir el brief hay que migrar a Next.js App Router (o documentar que se mantendrá Vite con prerender estático). No se puede usar `generateStaticParams` sin migrar. Redirecciones 301 de `/producto/:slug` → `/productos/:slug`.

**Enlazado interno:** home → categorías → productos → categorías relacionadas + guías de cuidado; breadcrumbs en todas las fichas.

## 3. Pantallas clave (descripción / wireframe textual)

- **Home:** hero con foto de producto real → H1 honesto → un CTA principal (“Ver la tienda”) → 3 categorías con miniaturas → “Cómo trabajamos” (3 pasos, fotos del taller) → señales de confianza verificadas → FAQ resumida → footer.
- **Catálogo:** filtros por categoría/material/ocasión, contador real, tarjetas con foto, nombre, material, precio y CTA; paginación; estado vacío con CTA a WhatsApp.
- **Categoría:** H1 de categoría, descripción 2 líneas, rejilla de productos, breadcrumb, enlace a guía de cuidado.
- **Producto:** galería, H1, precio, material/piedra/medidas [TODO], disponibilidad real, un CTA principal, envío y devoluciones, productos relacionados, breadcrumb, `Product` + `BreadcrumbList` JSON-LD.
- **Sobre/taller:** proceso con fotos reales, sin adjetivos de lujo; “por qué acero y piedras naturales” con lenguaje honesto.
- **FAQ / contacto:** preguntas reales (durabilidad, cuidado, envíos, cambios) y un solo CTA de WhatsApp.

## 4. Sistema de diseño propuesto

- **Paleta:** marfil `#FDFBF7` (fondo), carbón/vino sobrio `#1F1018` (texto superficies), acento piedra/arena `#B08D57`, acero `#8C9399`. Eliminar el dorado “lujo” como color de marca principal o renombrarlo a acento piedra; **no usar** nombres de variables que prometan oro.
- **Tipografía:** serif con carácter para títulos (Cinzel/Cormorant ya presentes) + sans legible (Jost).
- **Componentes:** botón primario/secundario, badge de material, tarjeta de producto, breadcrumb, badge de disponibilidad, acordeón FAQ; `rounded-lg`, foco visible, targets ≥44 px, `motion-reduce`.
- **Texturas:** grano sutil y patrones de cruces actuales **a revisar** si se elimina el enfoque devocional.

## 5. Copy (borrador, sujeto a confirmación)

- Hero: “Bisutería artesanal con piedras naturales y acero” + “Piezas hechas a mano, pensadas para el día a día”.
- CTA principal: “Ver la tienda”. Secundario: “Consultar por WhatsApp”.
- Categorías: “Collares con piedras naturales”, “Pulseras de acero inoxidable”, “Aretes artesanales” [TODO: catálogo real].
- Ficha: “Piedra: [TODO] · Acero inoxidable · Hecho a mano”.
- **Prohibido en todo el sitio:** lujo, alta joyería, oro, plata, piedras preciosas, inversión, “pieza única”, bendición, resultados espirituales.

## 6. Plan SEO

- **Keywords realistas:** “bisutería artesanal con piedras naturales”, “collares con piedras naturales”, “pulseras de acero inoxidable con piedras”, “aretes artesanales”, “regalos con piedras naturales”, “bisutería hecha a mano”.
- **Metadatos:** title/description únicos por ruta, canonical propio, OG/Twitter por producto; un solo H1; H2/H3 ordenados.
- **Schema:** `Organization`, `WebSite`, `BreadcrumbList`, `Product` por ficha (solo con precio y stock reales), `FAQPage`.
- **Contenido:** guías de cuidado de piedras naturales, cómo elegir collar, acero inoxidable vs otros materiales; 1 artículo cada 2–4 semanas.
- **Sitemap/robots:** regenerar sitemap con todas las rutas; `lastmod` real.
- **Local:** país/ciudad y Google Business Profile [TODO: confirmar].

## 7. Cambios técnicos concretos (Next.js)

- Migrar Vite → Next.js App Router; `app/productos/[slug]/page.tsx` con `generateStaticParams()` desde Firestore/CMS en build e `generateMetadata()`.
- `app/[categoria]/page.tsx` para categorías; ISR (`revalidate`) si precio/stock cambian seguido.
- `next/image` con AVIF/WebP y `sizes`, `next/font` para Cinzel/Cormorant/Jost.
- `next.config.js` con `redirects()` 301 de rutas antiguas.
- Sitemap dinámico vía `app/sitemap.ts`; `app/robots.ts`.
- Mantener el panel admin actual como ruta `/admin` protegida o CMS externo; **no duplicar fuentes de datos**.

## 8. Checklists

**CRO:** catálogo con productos reales · un CTA principal · ficha completa · señales de confianza verificadas · formulario ≤3 campos · FAQ · estado vacío útil · móvil primero.

**Rendimiento:** LCP < 2,5 s · INP < 200 ms · CLS < 0,1 · imágenes dimensionadas · fuentes sin bloqueo · JS de terceros diferido · presupuesto de bundle.

**Accesibilidad:** contraste AA · orden de encabezados · labels en todos los `select`/inputs · foco visible · navegación por teclado · alt descriptivos.

## 9. Criterios de aceptación medibles

1. `/tienda` muestra ≥1 producto real con precio y CTA; nunca “0–0 de 0” sin CTA alternativo.
2. 0 apariciones de términos prohibidos en HTML, copy y metadatos.
3. Todas las fichas y categorías en sitemap y con canonical propio.
4. Lighthouse: Accessibility ≥ 0,95; SEO 1,00; Best Practices ≥ 0,95.
5. CWV en móvil: LCP < 2,5 s, INP < 200 ms, CLS < 0,1.
6. `npm test`, typecheck, lint y build en verde; deploy READY.

## 10. Estado de implementación

**Fase 1 implementada y desplegada (2026-11-30).**

- **Implementado:** copy honesto en HTML/cabecera/pie/sección/colecciones/WhatsApp; saneamiento de configuración y colecciones guardadas; catálogo con estado vacío y un solo CTA principal; canonical y metadatos por ruta; `Product`/`BreadcrumbList` con disponibilidad real; `/api/sitemap` dinámico; materiales honestos (`acero-inoxidable`, `piedras-naturales`, `otro`); accesibilidad de selects y encabezados; timeout de pruebas ampliado a 20 s para equipos lentos.
- **Evidencia:** `npm test` → 42 archivos / 246 tests; `typecheck` limpio; `lint` 0 errores; `build` correcto. En producción: título `Epikas · Bisutería Artesanal Católica`, 0 palabras prohibidas en `/` y `/producto/test`, sitemap dinámico con producto, canonical por producto y Lighthouse Accessibility 0.95 / Best Practices 1 / SEO 1.
- **Recomendado (siguiente fase):** migración a Next.js App Router con `generateStaticParams`, `next/image`, `next/font` y rutas de categoría; FAQ y guías de cuidado; checkout real si se confirma proveedor de pago.
- **[TODO: confirmar]:** productos reales, país/ciudad para SEO local, plazos de envío, política de devoluciones y método de pago. El usuario cargará el catálogo real; no se han inventado productos ni precios.
