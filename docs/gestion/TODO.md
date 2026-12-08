# TODO — Epikas

> Última actualización: 2026-11-18

## ✅ Resuelto en v2.2.0 (rama `test`)

- [x] **Logo placeholder** — `public/logo.png` generado desde SVG (`npm run assets`).
- [x] **Og image** — `public/og-image.png` generado y referenciado con URL absoluta.
- [x] **Escalada admin** — roles en `perfiles` + `public.is_admin()` + trigger de campos inmutables.
- [x] **Secreto Google** — JSON eliminado del workspace (requiere rotación externa en Google Cloud).
- [x] **Env vars** — Supabase y SITE_URL movidos a `.env` / `.env.example`.
- [x] **CSP y cabeceras** — agregadas en `vercel.json`; sourcemaps desactivados.
- [x] **Service worker** — network-first para navegaciones.
- [x] **Rutas SEO** — producto, privacidad y términos con metadata y canonical propios.
- [x] **CI/CD** — lint + tests en CI, Vercel CLI oficial en CD, `npm ci`.
- [x] **Tests** — cobertura añadida para helpers, reducer del carrito y metadata.

## 🔴 Bugs conocidos

- [ ] Ninguno reportado en esta rama.

## ⚠️ Acciones externas pendientes

- [ ] **Rotar el `client_secret` de Google** en Google Cloud Console y actualizar el proveedor en Supabase.
- [ ] ~~Ejecutar `docs/archivo/supabase/schema.sql` en el proyecto real para migrar los roles~~ **Obsoleto:** Supabase está retirado; los SQL se archivaron solo como referencia.
- [ ] **Configurar variables `VITE_*`** en Vercel y en GitHub Secrets.
- [ ] **Registrar el dominio canónico en Plausible** si se usa dominio propio.
- [ ] **Generar sitemap dinámico** con los slugs de producto cuando el catálogo crezca.

## 🟡 Sugerencias de mejora

- [ ] **Checkout formal** — Integrar Stripe/MercadoPago en vez de solo WhatsApp.
- [ ] **Infinite scroll** — Lazy loading server-side si catálogo supera 100 productos.
- [ ] **Internacionalización completa** — Traducir todos los componentes al inglés (archivos en `src/i18n/` existen, toggle desactivado).
- [ ] **Gestión de imágenes mejorada** — Thumbnails, optimización automática, galería múltiple por producto.
- [ ] **Dashboard admin** — Estadísticas de ventas, pedidos, usuarios activos.
- [ ] **Búsqueda avanzada** — Filtros por precio, material, ocasión con URL query params.

## 🟢 Tareas pendientes

- [ ] Agregar test de integración para AdminPanel (guardar/editar/eliminar)
- [ ] Agregar test para CarritoModal (agregar/eliminar/cantidad)
- [ ] Configurar dominio personalizado en Vercel y actualizar `VITE_SITE_URL`
- [ ] Configurar `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID` en GitHub Secrets
- [ ] Configurar tablas Supabase: `carrito` y `portada_config`
- [ ] Configurar bucket Supabase Storage `productos` (público)
- [x] Optimizar bundle (code splitting por ruta)

## 🟣 Rendimiento — Reporte de cambios

> Último reporte de cambios: 2026-09-07

### 🔵 Implementado

- [x] **Code splitting por chunk** — `vite.config.js` configurado con `manualChunks` (admin, cart, pages, vendor, default).
- [x] **Lazy loading pesado** — `Portada` y `Catalogo` importados dinámicamente en `App.tsx` con `React.lazy` + `Suspense`.
- [x] **Múltiples chunks para AdminPanel** — `AdminPanel` agrupado en un chunk separado en `vite.config.js`.
- [x] **Chunks consolidados para suscripciones realtime** — `usePageSections`, `useProductos`, `useFavoritosSupabase`, `useEpikasTheme` agrupados en un chunk `supabase`.
- [x] **Chunks para gráficos** — `recharts` + d3 agrupado en un chunk `chart`.
- [x] **Chunks para motion** — `framer-motion` + dnd-kit agrupado en un chunk `motion`.
- [x] **Memoización `useMemo` en `Catalogo.tsx`** — filtrado + ordenamiento + paginación + conteo de categorías calculados con `useMemo`.
- [x] **`React.memo`** — `EpikasDynamicPage` y `renderSection` envueltos para evitar re-render por `sections` inmutables.
- [x] **Consolidación realtime** — `usePageSections` ahora usa un solo `supabase.channel()` en lugar de múltiples canales.
- [x] **Lista de scroll optimizada** — `Header` ahora usa `IntersectionObserver` en lugar de `scroll` event listener por scroll.
- [x] **`LazyImage` depurado** — reducido a un solo estado (`visible`), carga real de imagen con `loading="lazy"`.
- [x] **`CartContext` con `useCallback`** — todos los dispatchers son `useCallback` estables.

### 🟡 En progreso / por implementar

- [x] **Reales conectados a secciones individuales** — `usePageSections` usa un solo `supabase.channel()` consolidado + `Promise.all` para `reorderSections`.
- [x] **LazyImage depurado** — eliminado `cargando`; un solo estado `visible` + `IntersectionObserver`; `loading="lazy"` aplicado.
- [x] **CartContext callbacks** — todos los dispatchers (`addItem`, `removeItem`, etc.) envueltos en `useCallback` (ya estaba implementado previamente).

## ✅ Completados

### Diseño Atelier (v2)

- [x] **Rediseño completo** — Paleta burgundy/gold/pearl, header con announcement bar, hero con cathedral arch
- [x] **Header luxury** — 3 partes: blessings, Cuaresma highlight, WhatsApp+Admin. Brand center con logo imagen antes de texto
- [x] **Portada hero** — Badge pills, título con italic-gold, scripture, CTAs dorados, urgency badge, cathedral arch showcase
- [x] **Catálogo toolbar** — Search, material/occasion dropdowns, sort, category chips con contadores
- [x] **Taller section** — 7/5 grid, video showcase, 3 paso Roman numeral cards
- [x] **Sacramentos** — Checklist + WhatsApp CTA, 3-step guided form
- [x] **Footer** — Trust badges, 4-col grid, payment icons, copyright con links legales
- [x] **Colecciones** — Circular thumbnails carousel con hover effects
- [x] **Cinta marquee** — Phrases doradas con borde tenue

### Modales y UX

- [x] **Refactor modales** — DetalleModal, FavoritosModal, AdminPanel, ScrollProgress al tema atelier
- [x] **DetalleModal** — Botón "Agregar al Carrito" con qty selector + feedback "¡Agregado!"
- [x] **FavoritosModal** — Panel centrado con productos, click para detalle, eliminar
- [x] **CarritoModal Amazon-style** — centrado, backdrop blur, qty dropdown 1-10, "En stock" badge, subtotal, "Guardar para después", sección de guardados, toast notifications, Escape para cerrar
- [x] **Carrito en App root** — Modal renderiza en App.tsx (no dentro de Header)

### Carrito de compras

- [x] **CartContext** — useReducer con ADD/REMOVE/UPDATE/MOVE_TO_SAVED/CLEAR, persistencia localStorage
- [x] **Carrito per-user** — `useCartSupabase` syncs localStorage + Supabase, cross-tab realtime
- [x] **BotónAgregar en tarjetas** — Quantity selector 1-10 + botón "Agregar" dorado
- [x] **Compra Rápida eliminada** — Reemplazada por "Agregar al Carrito"

### Admin y edición

- [x] **AdminPanel** — CRUD completo con ImageUpload, categorías, precios, etiquetas
- [x] **Fix guardar producto** — `!p.id` para detectar nuevos vs existentes
- [x] **Real-time post-save** — `refetch()` después de guardar/eliminar
- [x] **Portada editable** — Admin puede editar título, subtítulo, escritura, badges, urgencia, producto destacado
- [x] **usePortadaConfig** — Supabase `portada_config` table + localStorage fallback

### Header y navegación

- [x] **i18n toggle eliminado**
- [x] **Admin-only Panel** — Botón Panel solo visible para admins
- [x] **Perfil + Logout** — Usuarios logueados ven icono perfil + email truncado + btn × logout
- [x] **Logo imagen** — `<img>` antes del texto EPIKAS, fallback si no existe

### Showcse Portada

- [x] **Badges eliminados** — Se removieron badges "Bendecida antes de enviar" y "Zoom Detalle"
- [x] **Imagen en marco** — overflow-hidden restaurado, badges fuera del clip area

### Currency

- [x] **MXN → VES** — formatearPrecio usa "Bs." con locale es-VE, actualizado en Header, AdminPanel, Catalogo, SchemaMarkup, TerminosCondiciones
- [x] **WhatsApp Venezuela** — Telefono cambiado a formato VE (placeholder, necesita número real)

### Mobile

- [x] **Header mobile** — Subtitle "Atelier & Alta Joyería Devocional" oculto en <640px
- [x] **Portada overlap fix** — z-0, pt-8/pt-32/pt-36 para evitar solapamiento con header

### Imágenes y performance

- [x] **Lazy loading** — LazyImage con IntersectionObserver, shimmer skeleton, blur→sharp
- [x] **Imágenes full-bleed** — Sin cathedral arch crop en tarjetas
- [x] **Gestión de imágenes** — Supabase Storage con ImageUpload (drag & drop, preview, progress)

### Paginación

- [x] **Catálogo paginado** — 12 items/página, controles numerados desktop, prev/next mobile
- [x] **Reset automático** — Página 1 al cambiar categoría/búsqueda

### Páginas legales

- [x] **Política de Privacidad** — Modal accesible desde footer
- [x] **Términos y Condiciones** — Modal accesible, texto actualizado a VES

### Infraestructura

- [x] **CI/CD** — GitHub Actions: CI (typecheck+build en PRs), CD (Vercel deploy en push)
- [x] **Tests unitarios** — Vitest configurado, 12 tests pasando
- [x] **.gitignore** — Env, IDE, OS, secrets (incluye client_secret.json)
- [x] **Tailwind v4** — `@import "tailwindcss"` + `@theme` block

### Supabase

- [x] **Conexión** — Cliente configurado, tablas: perfiles, productos, favoritos, pedidos
- [x] **Autenticación real** — Admins verificados por email + RLS
- [x] **Favoritos por usuario** — Supabase + realtime cross-tab
- [x] **Carrito per-user** — Sync localStorage + Supabase, realtime cross-tab

### SEO y PWA

- [x] **SEO** — Open Graph, Schema.org JSON-LD, sitemap.xml, robots.txt
- [x] **PWA** — manifest.json y service worker
- [x] **Favicon** — SVG con cruz

### Analytics

- [x] **Plausible Analytics** — Script en index.html, trackEvent/trackPageView

### Otros

- [x] **Scroll progress** — Gold gradient bar
- [x] **Animaciones** — Scroll reveal, shimmer, float, pulse
