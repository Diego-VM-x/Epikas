---
tipo: registro
area: bugs
actualizado: 2026-12-08
tags: [epikas, bugs, historial]
---

# 13 Bugs y correcciones

> Registro cronológico. Al arreglar algo, añadir entrada arriba con: síntoma, causa, arreglo, commit y test.

## 2026-12-08 · Hallazgos de la rutina de humo del MCP (sin corregir)

La rutina `scripts/mcp-smoke-test.mjs` pasó 40/40 pruebas contra el endpoint real (`/api/mcp`), pero detectó estos problemas:

- **`editar_site_config` corregido:** ahora escribe campos planos dentro de `site_config/main` (no un objeto `config_data` anidado), igual que la app. Commit `c3c72f3`.
- **`leer_metricas_usuario` corregido:** autoriza con `ADMIN_UID` del servidor (como las demás tools) y `uid` es el objetivo a consultar, así sí se pueden leer métricas de clientes no-admin. Commit `c3c72f3`.
- **Sin validación de esquema corregida:** se añade `requerido(campo)` que lanza error si falta un argumento obligatorio. Commit `c3c72f3`.
- **`eliminar_producto` corregido:** borra producto y métricas asociadas en un batch de Firestore. Commit `c3c72f3`. Nueva tool `limpiar_metricas_huerfanas` para borrar métricas de productos ya eliminados. Commit `1ee6549`.
- **`listar_top_ventas`:** incluye campo `existe` para identificar métricas de productos ya borrados.
- **`listar_pedidos`:** documentación aclaratoria — la colección `pedidos` no se usa en la app (los pedidos se gestionan por WhatsApp), por eso siempre está vacía.
- **`subir_producto_con_foto`:** documentación aclaratoria — solo crea el producto con una URL de imagen existente; la subida real de archivos está en `/api/sign-upload`.
- **`listar_productos` corregido:** acepta búsqueda por texto (`q` sobre nombre, slug, material y categoría) y filtra `soloActivos` en memoria para no requerir un índice compuesto de Firestore. Commit `a6fa65a`.
- **IDs JSON-RPC:** los clientes deben enviar `id` entero (los decimales provocan `-32700 Parse error`).
- **`mcp-server/src/index.ts` no compila** (23 errores de sintaxis): falta el handler `CallToolRequestSchema`, la lista de tools está truncada y duplicada, y cinco tools se invocan sin estar declaradas. El endpoint desplegado (`api/mcp.ts`) sí funciona; el paquete local está roto.

## 2026-12-08 · El corazón del catálogo no guardaba

- **Síntoma:** en `/catalogo`, pulsar el corazón no agregaba a favoritos; no cambiaba el estado ni el contador.
- **Causa:** `CatalogoPage.tsx` pasaba `favoritos={[]}`, `esFavorito={() => false}` y `onToggleFavorito={() => undefined}`. La página nunca usó los favoritos reales.
- **Arreglo:** `CatalogoPage` recibe `favoritos`, `esFavorito` y `onToggleFavorito` desde `App.tsx` y los pasa a `Catalogo`.
- **Commit:** `bfff0cf`.
- **Test:** `navegacionTienda.test.tsx` (dos casos: llama al toggle y refleja el favorito).

## 2026-12-08 · Texto de `/mi-seleccion` debajo del membrete

- **Síntoma:** el título y las pestañas quedaban ocultos bajo el header fijo.
- **Causa:** la sección solo tenía `pt-6`; el header mide 4/5/5.5 rem y es `fixed`.
- **Arreglo:** `pt-24 sm:pt-28 lg:pt-32`.
- **Commit:** `bfff0cf`.

## 2026-12-08 · El pie aparecía en todas las rutas

- **Causa:** `<Footer>` se renderizaba siempre en `AppContent`.
- **Arreglo:** se renderiza solo si `location.pathname === "/"`.
- **Commit:** `bfff0cf`.

## 2026-12-07 · Favoritos no guardaba sin Firestore

- **Síntoma:** sin sesión o con reglas no desplegadas, el corazón mostraba un toast pero no guardaba.
- **Causa:** el hook dependía solo de `getDoc`/`setDoc` en `favoritos/{uid}/items`.
- **Arreglo:** local-first: localStorage (`epikas-favoritos:guest` / `:uid`) + sincronización opcional. Toggle optimista que nunca lanza.
- **Commit:** `e69815e`.
- **Test:** `favoritosLocal.test.tsx`.

## 2026-12-07 · Crash del carrito por `undefined` y bucle de escritura

- **Causa:** Firestore rechaza `undefined` de forma síncrona; además el eco de la suscripción disparaba escrituras.
- **Arreglo:** `limpiarParaFirestore` y firma de items para distinguir cambios locales de ecos.
- **Commit:** `33f7e70`.

## 2026-12-07 · Hallazgos de la revisión final (commit `829969a`)

- **Resumen tapado en móvil:** el resumen del carrito era `sticky bottom-0` y quedaba bajo la barra inferior. Ahora solo `md:sticky`; `pb-40` en la página.
- **Checkout con agotadas:** el mensaje y el total incluían piezas con stock 0. Ahora se filtran; sin disponibles se oculta el CTA.
- **Stock congelado:** la tarjeta guarda una foto del producto. `MiSeleccionPage` reconcilia stock/precio con el catálogo vivo.
- **Snapshot revertía optimista:** un snapshot posterior borraba un favorito cuya escritura falló. Ahora los cambios no confirmados viven en `pendientesRef` y se reintentan.
- **Caché de cuenta resucitaba borrados:** la unión se aplicaba también a la lista de la cuenta. Ahora solo la de invitado se marca pendiente.
- **Métricas duplicadas/negativas:** `escribirFavorito` lee antes y solo mide si el estado cambia.
- **Test:** `favoritosLocal`, `miSeleccion`, `firestoreComercio`.

## Plantilla

Usar [[99 Plantillas/Bug]].
