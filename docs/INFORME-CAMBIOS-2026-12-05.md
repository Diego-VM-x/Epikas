# Informe de cambios — Cabecera, catálogo, ficha de producto y panel de administración

Fecha: 2026-12-05
Rama: `test`

## Solicitud

Corregir la cabecera entrecortada (sin carrito visible), unificar el diseño de
los botones con el enlace «Colecciones», ajustar márgenes, quitar la apariencia
semi translúcida del catálogo, mejorar los filtros específicos, colocar el panel
a la izquierda con muchos productos a la derecha en PC (móvil intacto), y
sustituir el modal por una ficha navegable estilo Amazon con la foto más
pequeña y toda la información ampliada.

Ajustes posteriores: reducir un poco el margen superior del catálogo (sin
quitarlo), eliminar el botón con aspecto de «revertir» entre moneda y admin,
y ampliar el panel de administración para editar todo lo nuevo.

Última iteración: aplicar los cambios de cabecera, catálogo y ficha también en
móvil, y dividir el panel de administración en dos secciones raíz
(«1. Landing page» y «2. Catálogo») con sus sub-secciones, usable en celular.

## Cambios por archivo

| Archivo                                   | Cambio                                                                                                                                                                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/Header.tsx`               | Pastillas unificadas; enlaces `enlace-nav`; bloque de acciones `shrink-0`; navegación desde 1600 px; carrito siempre visible. Se eliminó el botón de animaciones de la barra (sigue en el menú móvil y en el pie).          |
| `src/components/Catalogo.tsx`             | Fondo opaco; margen superior reducido a `pt-10 sm:pt-12`; panel sticky de 250 px a la izquierda; 4 columnas de productos a la derecha en PC; componente `FiltroSelect`. Móvil sin cambios.                                  |
| `src/components/ProductoPage.tsx`         | Ficha navegable en 3 zonas, foto más pequeña (300 px), información ampliada sin `<details>`, caja de compra sticky, valoraciones integradas.                                                                                |
| `src/components/ValoracionesProducto.tsx` | Opiniones con estrellas SVG, promedio, alta y baja de valoración.                                                                                                                                                           |
| `src/components/DetalleModal.tsx`         | Eliminado.                                                                                                                                                                                                                  |
| `src/components/AdminPanel.tsx`           | Nuevos campos editables: slug, materiales, medidas, cuidados, entrega, descripción corta, descripción completa, Destacada y Pieza de ejemplo. Navegación en dos áreas raíz («Landing page» / «Catálogo») con sub-secciones. |
| `src/components/SectionManager.tsx`       | Props `foco` y `modoOrden`: cada sub-sección muestra solo su bloque de la portada; «Orden» muestra todas las secciones. Índice de reordenamiento corregido para listas filtradas y estado vacío.                            |
| `src/index.css`                           | Reglas responsive para 4 columnas del catálogo y ficha de 3 zonas desde 1180 px.                                                                                                                                            |
| `src/App.tsx`                             | Navegación a `/catalogo/:slug`; se retira `DetalleModal`.                                                                                                                                                                   |
| `src/test/*`                              | Pruebas actualizadas: cabecera sin botón de animaciones, panel admin con los nuevos campos, layouts y ficha sin modal. Se añadieron pruebas de las dos áreas del panel, su apilado en móvil y el filtrado por sub-sección.  |

## Verificación

- `npm run typecheck`: sin errores.
- `npm run lint` (archivos modificados): sin errores.
- `npm test`: 46 archivos, 293 pruebas, todas pasan.
- `npm run build`: compilación correcta.
- Navegador (1234 px): sin scroll horizontal; controles de la barra = buscar,
  favoritos, moneda, ingresar, catálogo, WhatsApp, carrito, menú (sin
  animaciones); `padding-top` del catálogo 48 px; panel sticky y 4 columnas;
  ficha en `300px 479px 300px` con caja sticky.

## Decisiones

- El botón eliminado era el opt-in de animaciones (icono circular de flechas),
  que se confundía con «revertir». Se conserva en menú móvil y pie.
- El margen superior del catálogo se redujo de 80 px a 48 px en escritorio,
  manteniendo aire sobre «CATÁLOGO ARTESANAL».
- El panel admin ahora edita todo lo que aparece en la ficha tipo Amazon.
- El panel se reorganizó en dos áreas raíz: «Landing page» (Portada,
  Colecciones, Sobre Epikas, Sacramentos, Orden) y «Catálogo» (Productos,
  Textos, Imágenes). Arranca en «Catálogo → Productos».
- En móvil las áreas se apilan (`grid-cols-1 sm:grid-cols-2`) y las
  sub-secciones van en una fila con desplazamiento horizontal y botones de
  44 px, sin recortar etiquetas.
- No se inventaron materiales, precios ni testimonios.
- No se incluyeron archivos no rastreados ajenos al trabajo.

## Diseño detallado

Ver `docs/superpowers/specs/2026-12-04-cabecera-catalogo-ficha-producto-design.md`
y `docs/superpowers/specs/2026-12-05-panel-admin-por-areas-design.md`.
