---
tipo: nota
area: datos
actualizado: 2026-12-08
tags: [epikas, firestore, datos]
---

# 04 Datos y Firestore

## Colecciones

| Ruta                                 | Uso                                         | Regla                                          |
| ------------------------------------ | ------------------------------------------- | ---------------------------------------------- |
| `productos/{id}`                     | Catálogo (`activo`, stock, precio, galería) | lectura pública; escritura admin               |
| `site_config/main`                   | Configuración global                        | lectura pública; escritura admin               |
| `portada_config/main`                | Textos de portada                           | lectura pública; escritura admin               |
| `page_sections/{id}`                 | Secciones de la landing y orden             | lectura pública; escritura admin               |
| `metricas/{productoId}`              | Contadores agregados                        | lectura pública; escritura **solo Admin SDK**  |
| `perfiles/{uid}`                     | `role: "user" \| "admin"`                   | el usuario lee el suyo; escritura solo consola |
| `favoritos/{uid}/items/{productoId}` | Favoritos por usuario                       | solo el dueño                                  |
| `carrito/{uid}/items/{productoId}`   | Carrito por usuario                         | solo el dueño                                  |
| `valoraciones/{id}`                  | Reseñas                                     | lectura pública; crear/editar/borrar el autor  |

`firestore.rules` es la fuente de verdad. No hay `firebase.json` ni step de deploy de reglas en CI: **hay que desplegarlas a mano** (`firebase deploy --only firestore:rules`) o no habrá sync entre dispositivos.

## Repositorios (`src/lib/firestore/`)

- `productos.ts`: `mapearProducto`, `suscribirProductos` (filtra `activo == true`), `guardarProducto` (merge; elimina `undefined`), `eliminarProducto` (soft delete `activo:false`), `borrarProducto`.
- `config.ts`: `leerConfig`, `guardarConfig`, `suscribirSecciones`, `guardarSecciones`.
- `favoritos.ts`: `suscribirFavoritos`, `escribirFavorito`, `toggleFavorito`.
- `carrito.ts`: `suscribirCarrito`, `upsertCarrito` (cantidad 0 borra la línea).

## Hooks

- `useProductos`: suscripción al catálogo + CRUD admin + `refetch`.
- `useFavoritosSupabase`: favoritos local-first (ver [[05 Favoritos y carrito]]).
- `useCartSupabase`: carrito con Firestore (el nombre es histórico).
- `usePageSections`, `usePortadaConfig`, `useEpikasTheme`, `useTema`, `useMetricas`.

## Escrituras sensibles

- **Métricas** (`vistas`, `clicks`, `favoritos`, `enCarrito`, `ventas`) viven en `metricas/{productoId}` y solo las escribe el servidor vía `api/metricas.ts` y `api/metricas-usuario.ts`.
- El cliente llama `incrementarMetrica` (fetch al endpoint) y nunca escribe la colección directamente.
- `escribirFavorito` lee antes de escribir para no duplicar métricas: si el estado ya coincide, retorna.

## Endpoints (`api/`, Vercel)

| Archivo                              | Función                                            |
| ------------------------------------ | -------------------------------------------------- |
| `health.ts`                          | Comprobación de Firestore + Tigris                 |
| `sign-upload.ts`                     | URL firmada para subir imagen                      |
| `images.ts`                          | Listar/borrar imágenes                             |
| `image.ts`                           | Servir/optimizar imagen                            |
| `sitemap.ts`                         | `/sitemap.xml` dinámico                            |
| `stock.ts`                           | Ajuste de stock                                    |
| `venta.ts`                           | Registrar venta                                    |
| `valoraciones.ts`                    | Crear/listar reseñas                               |
| `metricas.ts`, `metricas-usuario.ts` | Incrementar contadores                             |
| `mcp.ts`                             | Servidor MCP (herramientas sobre Firestore/Tigris) |
| `_credenciales.ts`                   | Service account desde env (no es endpoint)         |

Todas usan `firebase-admin` + `_credenciales.ts`; aceptan `FIREBASE_SERVICE_ACCOUNT_B64` o `FIREBASE_SERVICE_ACCOUNT_JSON`.

## Campos con `undefined`

Firestore los rechaza de forma síncrona. `CartContext.limpiarParaFirestore` y `guardarProducto` los eliminan antes de escribir. Si aparece el error `Unsupported field value: undefined`, revisar ahí.

## Relacionado

[[05 Favoritos y carrito]] · [[08 Autenticación y roles]] · [[11 Entorno y despliegue]]
