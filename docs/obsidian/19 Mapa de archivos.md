---
tipo: referencia
area: archivos
actualizado: 2026-12-08
tags: [epikas, archivos, mapa]
---

# 19 Mapa de archivos

> Solo lo importante. Si un archivo no está aquí, buscarlo con `search` antes de asumir.

## Raíz

| Archivo            | Función                           |
| ------------------ | --------------------------------- |
| `index.html`       | Entry + SEO estático + Plausible  |
| `vite.config.js`   | Build, dev server, `manualChunks` |
| `vitest.config.ts` | Config de tests                   |
| `firestore.rules`  | Seguridad (fuente de verdad)      |
| `vercel.json`      | Rewrites, CSP, sitemap            |
| `.env.example`     | Variables                         |
| `AGENTS.md`        | Reglas operativas del repo        |

## `src/`

| Archivo     | Función                                             |
| ----------- | --------------------------------------------------- |
| `main.tsx`  | Render, ErrorBoundary, Router, SW                   |
| `App.tsx`   | Providers, rutas, `AppContent`, meta, header/footer |
| `types.ts`  | Tipos del dominio (`Producto`, `PageSection`, etc.) |
| `index.css` | Tailwind y utilidades de marca                      |

### contexts

| Archivo               | Función                                  |
| --------------------- | ---------------------------------------- |
| `AuthContext.tsx`     | Sesión, Google, `isAdmin`                |
| `CartContext.tsx`     | Reducer de carrito/guardados + Firestore |
| `CurrencyContext.tsx` | USD/VES, tasa, formateo                  |

### hooks

| Archivo                            | Función                           |
| ---------------------------------- | --------------------------------- |
| `useProductos.ts`                  | Catálogo + CRUD                   |
| `useFavoritosSupabase.ts`          | Favoritos local-first             |
| `useCartSupabase.ts`               | Carrito con Firestore (histórico) |
| `useFavoritos.ts`                  | Legacy local, **no usado**        |
| `usePageSections.ts`               | Secciones de landing              |
| `usePortadaConfig.ts`              | Config de portada                 |
| `useMetricas.ts`                   | Métricas                          |
| `useEpikasTheme.ts` / `useTema.ts` | Tema                              |

### lib

| Archivo                  | Función                              |
| ------------------------ | ------------------------------------ |
| `firebase.ts`            | Cliente Firebase (o demo)            |
| `config.ts`              | `SITE_URL`, nombre, WhatsApp         |
| `firestore/productos.ts` | Repositorio de productos             |
| `firestore/favoritos.ts` | `escribirFavorito`, `toggleFavorito` |
| `firestore/carrito.ts`   | `upsertCarrito`, suscripción         |
| `firestore/config.ts`    | Config y secciones                   |
| `catalogo.ts`            | Slug y helpers                       |
| `filtros.ts`             | Filtros/búsqueda/orden               |
| `stock.ts`               | Disponibilidad y cantidades          |
| `metricas.ts`            | Incrementos vía API                  |
| `whatsappMensajes.ts`    | Mensajes de asesor y pedido          |
| `uploadImage.ts`         | Subida a Tigris                      |
| `analytics.ts`           | Plausible                            |
| `utils.ts`               | Utilidades generales                 |
| `apiAuth.ts`             | Cabeceras con token                  |
| `_firebaseAdmin.ts`      | Admin SDK (donde aplique)            |

### components (tienda)

| Archivo                                                                               | Función                               |
| ------------------------------------------------------------------------------------- | ------------------------------------- |
| `Header.tsx`                                                                          | Membrete fijo, menú móvil, contadores |
| `Footer.tsx`                                                                          | Pie (solo landing)                    |
| `Catalogo.tsx`                                                                        | Catálogo, filtros, tarjetas           |
| `CatalogoPage.tsx`                                                                    | Página `/catalogo`                    |
| `ProductoPage.tsx`                                                                    | Ficha indexable                       |
| `EpikasDynamicPage.tsx`                                                               | Home por secciones                    |
| `Portada.tsx`, `Destacados.tsx`, `Colecciones.tsx`, `Nosotros.tsx`, `Sacramentos.tsx` | Secciones                             |
| `seleccion/CarritoPanel.tsx`                                                          | Carrito                               |
| `seleccion/FavoritosPanel.tsx`                                                        | Favoritos + guardados                 |
| `PageMeta.tsx`                                                                        | Meta por ruta                         |
| `SchemaMarkup.tsx`                                                                    | JSON-LD                               |
| `Reveal.tsx`, `ScrollProgress.tsx`, `ControlAnimaciones.tsx`                          | Animación                             |
| `ImagenSegura.tsx`, `LazyImage.tsx`                                                   | Imágenes                              |
| `PrecioDual.tsx`                                                                      | Precio USD/Bs                         |
| `Toast.tsx`                                                                           | Avisos                                |
| `AuthModal.tsx`                                                                       | Login/registro                        |
| `TextoEditable.tsx`                                                                   | Texto editable inline (usa `useAuth`) |

### components/admin

Ver [[07 Panel de administración]].

### pages

| Archivo                                              | Función         |
| ---------------------------------------------------- | --------------- |
| `MiSeleccionPage.tsx`                                | Vista fusionada |
| `AdminPage.tsx`                                      | `/admin`        |
| `PoliticaPrivacidad.tsx` / `TerminosCondiciones.tsx` | Legales         |

## `api/`

Ver tabla en [[04 Datos y Firestore]].

## `scripts/`

| Archivo                      | Función           |
| ---------------------------- | ----------------- |
| `seed-firestore.mjs`         | Datos de ejemplo  |
| `subir-imagen-ejemplo.mjs`   | Imagen de ejemplo |
| `generate-assets.mjs`        | OG/logo           |
| `borrar-producto-prueba.mjs` | Limpieza          |

## Relacionado

[[02 Arquitectura y stack]] · [[19 Mapa de archivos]]
