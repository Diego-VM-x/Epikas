# Informe de cambios — Cabecera, catálogo y ficha de producto

Fecha: 2026-12-05
Rama: `test`

## Solicitud

El usuario pidió corregir la cabecera entrecortada (sin carrito visible), unificar
el diseño de todos los botones con el enlace «Colecciones», ajustar márgenes,
quitar la apariencia semi translúcida del catálogo, mejorar los filtros
específicos, dar más margen superior a «CATÁLOGO ARTESANAL», colocar el panel
de filtros a la izquierda y muchos productos a la derecha en PC (móvil
intacto), y sustituir el modal de producto por una ficha navegable al estilo
Amazon con la foto más pequeña y toda la información ampliada.

## Cambios por archivo

| Archivo                                   | Cambio                                                                                                                                                                                                                       |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/Header.tsx`               | Sistema único de pastillas (`PASTILLA_BASE`, `PASTILLA`, `PASTILLA_ICONO`, `PASTILLA_ORO`, `PASTILLA_WHATSAPP`); enlaces con `enlace-nav`; bloque de acciones `shrink-0`; navegación desde 1600 px; carrito siempre visible. |
| `src/components/ControlAnimaciones.tsx`   | Acepta `className` para usar la pastilla compartida de la cabecera.                                                                                                                                                          |
| `src/components/Catalogo.tsx`             | Fondo opaco, más margen superior, panel sticky de 250 px a la izquierda, 4 columnas de productos a la derecha en PC, componente `FiltroSelect` con etiqueta y chevron propios. Móvil sin cambios.                            |
| `src/components/CatalogoPage.tsx`         | Compensa la cabecera fija cuando se incrusta (`conChrome=false`).                                                                                                                                                            |
| `src/components/ProductoPage.tsx`         | Ficha navegable en 3 zonas (galería / información / caja de compra), foto más pequeña, información siempre ampliada sin `<details>`, valoraciones integradas.                                                                |
| `src/components/ValoracionesProducto.tsx` | Nuevo: opiniones con estrellas SVG, promedio, alta y baja de valoración.                                                                                                                                                     |
| `src/components/DetalleModal.tsx`         | Eliminado: ya no se abre modal al ver un producto.                                                                                                                                                                           |
| `src/index.css`                           | Reglas responsive para la rejilla de 4 columnas del catálogo y la ficha de 3 zonas desde 1180 px.                                                                                                                            |
| `src/App.tsx`                             | `abrirProducto` navega a `/catalogo/:slug`; se retira `DetalleModal` y `setDetalle` del flujo.                                                                                                                               |
| `src/test/*`                              | Pruebas actualizadas y ampliadas para los nuevos layouts y la ficha sin modal.                                                                                                                                               |

## Verificación

- `npm run typecheck`: sin errores.
- `npm run lint` (archivos modificados): sin errores.
- `npm test`: 46 archivos, 288 pruebas, todas pasan.
- `npm run build`: compilación correcta.
- Comprobación en navegador (1234 px): sin scroll horizontal, carrito visible;
  catálogo con panel `sticky` de 250 px y 4 columnas de productos; ficha sin
  modal con columnas `300px 479px 300px` y caja de compra `sticky`.

## Decisiones

- Se mantuvo el stack (Vite + React + Tailwind v4) y los tokens de marca vino/oro.
- El panel de filtros se estrechó a 250 px para permitir 4 columnas de productos
  sin perder legibilidad.
- El diseño móvil del catálogo se conservó exactamente como estaba.
- No se inventaron materiales, precios ni testimonios: la ficha muestra solo
  los datos reales del producto.
- No se incluyeron en el commit archivos no rastreados ajenos al trabajo
  (`promp.*`, logos, `deepseek_text_*.txt`).

## Diseño detallado

Ver `docs/superpowers/specs/2026-12-04-cabecera-catalogo-ficha-producto-design.md`.
