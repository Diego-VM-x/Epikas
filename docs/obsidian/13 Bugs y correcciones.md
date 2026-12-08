---
tipo: registro
area: bugs
actualizado: 2026-12-08
tags: [epikas, bugs, historial]
---

# 13 Bugs y correcciones

> Registro cronológico. Al arreglar algo, añadir entrada arriba con: síntoma, causa, arreglo, commit y test.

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
