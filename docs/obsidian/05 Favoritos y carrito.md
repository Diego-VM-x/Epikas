---
tipo: nota
area: comercio
actualizado: 2026-12-08
tags: [epikas, favoritos, carrito, local-first]
---

# 05 Favoritos y carrito

## Favoritos: local-first

`src/hooks/useFavoritosSupabase.ts` (el sufijo es histórico).

### Claves de localStorage

- Invitado: `epikas-favoritos:guest`
- Cuenta: `epikas-favoritos:<uid>`

Nunca se comparten entre cuentas.

### Comportamiento

1. Al montar, lee la clave correspondiente.
2. **Invitado:** el toggle escribe solo en localStorage; no toca Firestore.
3. **Al iniciar sesión:** une la lista de invitado con la de la cuenta, la guarda en la clave del uid y marca los ids de invitado como **pendientes de subir**; luego borra la clave de invitado.
4. **Snapshots de Firestore:** el servidor manda, salvo por los cambios pendientes.
5. **Pendientes:** `Map<productoId, boolean>` con los cambios no confirmados. En cada snapshot se reintentan; cuando el servidor ya refleja el estado (`activo ? remotos.has(id) : !remotos.has(id)`), se quitan del mapa.
6. **La caché local de la cuenta NO se sube** al arrancar: si algo se borró en otro dispositivo, manda el servidor y no resucita.

### Toggle optimista

`toggle(productoId)`:

- Calcula el siguiente estado, actualiza memoria + localStorage y lo marca pendiente.
- Si no hay uid, termina ahí.
- Si hay uid, llama `escribirFavorito`; un fallo se guarda en `error` pero **nunca revierte el corazón**.

### `escribirFavorito(uid, productoId, activo)`

- `getDoc` primero; si `activo === yaExiste`, retorna sin escribir ni medir.
- Si no, `setDoc`/`deleteDoc` y luego incrementa `favoritos` en métricas (global y por usuario), sin bloquear si falla.

### Por qué local-first

Firestore solo no bastaba: sin sesión o con reglas no desplegadas el clic no guardaba nada. Ahora el dispositivo es la fuente inmediata y Firestore el respaldo.

## Vista fusionada `/mi-seleccion`

- `src/pages/MiSeleccionPage.tsx`.
- Pestaña activa por URL: `?tab=favoritos` (cualquier otro valor = carrito).
- **PC:** dos pestañas superiores estilo Chrome (`role="tablist"`, activa unida al panel blanco con franja `oro-400`).
- **Móvil:** barra inferior fija (`md:hidden fixed inset-x-0 bottom-0 z-50`) con los dos destinos y contadores.
- Panel: `CarritoPanel` o `FavoritosPanel`.
- La página reconcilia **stock y precio del carrito con el catálogo vivo** antes de pasarlos al panel.

## Carrito

`src/contexts/CartContext.tsx`:

- Estado: `items: CartItem[]`, `saved: SavedItem[]`.
- Acciones: `ADD_ITEM`, `REMOVE_ITEM`, `UPDATE_QUANTITY`, `MOVE_TO_SAVED`, `MOVE_TO_CART`, `DELETE_SAVED`, `CLEAR_CART`, `LOAD_CART`, `MIGRATE_LOCALSTORAGE`.
- localStorage: `epikas-cart` y `epikas-saved`.
- Firestore: `carrito/{uid}/items`, con `limpiarParaFirestore` para quitar `undefined`.
- `ADD_ITEM` respeta stock; `UPDATE_QUANTITY` recorta a `Math.min(cantidad, stock)`.
- `saved` = "guardados para después"; ahora viven en la pestaña Favoritos.

### Paneles

- `CarritoPanel`: lista, selector de cantidad, quitar, mover a guardados, resumen y CTA WhatsApp.
  - **Las piezas agotadas se muestran para poder quitarlas, pero no entran al mensaje ni al total.**
  - Si no queda ninguna disponible, se oculta el CTA y se explica por qué.
  - En móvil el resumen **no** es sticky (solo `md:sticky`), para no quedar bajo la barra.
- `FavoritosPanel`: favoritos + guardados; permite quitar, agregar al carrito y mover guardados al carrito.

## Mensaje de WhatsApp

`src/lib/whatsappMensajes.ts`. Incluye piezas disponibles, cantidades y total en la moneda elegida. El enlace se abre en pestaña nueva.

## Deuda conocida

- Si un producto favorito se elimina del catálogo, el id sigue contando en el badge y no se puede quitar desde la UI.
- `error`/`loading` del hook no se muestran; el aviso de `App.tsx` es inalcanzable porque `toggle` no lanza.
- Con stock 0 el selector puede dejar `cantidad: 0` (reducer previo).

## Relacionado

[[04 Datos y Firestore]] · [[06 Catálogo y producto]] · [[13 Bugs y correcciones]]
