# Rediseño de cabecera, catálogo y ficha de producto

Fecha: 2026-12-04
Repo: Epikas-web (Vite + React 18 + TS + Tailwind v4)

## Objetivo (pedido del usuario)

1. La barra superior está entrecortada y el carrito de compras no se ve.
2. Unificar el diseño de todos los botones de la cabecera tomando como
   referencia el enlace **Colecciones** (enlace de navegación con subrayado
   dorado deslizante).
3. Ajustar los márgenes de los extremos para que no se oculte información.
4. El catálogo se ve semi translúcido: aplicar el mismo diseño, ya corregido.
5. Mejorar el diseño de los filtros específicos (material, ocasión, orden,
   calificación).
6. Dar más margen superior al bloque CATÁLOGO ARTESANAL.
7. En PC: panel de filtros + búsqueda a la izquierda, productos a la
   derecha, con muchos productos visibles y el panel siempre a la vista.
   En móvil: exactamente el diseño actual.
8. Al abrir un producto del catálogo no debe abrirse el modal pestaña:
   debe abrirse la página del producto dentro de la web principal, con la
   imagen un poco más pequeña y toda la información (materiales, medidas,
   cuidados, entrega, descripción) ya ampliada, al estilo de una ficha de
   Amazon.

## Enfoques considerados

| Enfoque                                                                                                                | Qué implica                                                        | Decisión                                                             |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| A. Ajustes mínimos sobre el código actual                                                                              | Header con parche de clases; el modal se sigue usando              | Descartado: no resuelve la trunca ni el pedido de página de producto |
| B. Reestructuración por zonas (cabecera en tres bloques, catálogo en dos columnas, ficha en tres columnas tipo Amazon) | Mismo stack y tokens; se reorganiza layout, no se reescribe la app | **Elegido**                                                          |
| C. Rediseño completo con librería de UI (shadcn)                                                                       | Otras dependencias y otra identidad visual                         | Descartado: contradice el ADN de marca y el stack actual             |

Motivo: el repositorio ya tiene un sistema de botones (src/components/Botones.tsx),
tokens de color y una identidad vino/oro. El problema no es el sistema sino
la composición: la cabecera concentra demasiadas acciones en una rejilla
1fr auto 1fr que desborda, el catálogo usa un panel de filtros a todo lo
ancho y la ficha esconde la información en details cerrados.

## Restricciones

- Tailwind v4 sin archivo de configuración: los tokens viven en src/index.css.
- Los tests existentes (src/test/) describen el comportamiento esperado; se
  actualizan solo donde el pedido cambia la regla (cabecera y modal).
- No se inventan materiales, precios ni testimonios: la ficha muestra
  exactamente los datos del producto y, si faltan, un texto honesto.
- Español (es-VE) en toda la interfaz.
- Verificación: typecheck -> lint -> test -> build.

## Diseño

### 1. Cabecera (src/components/Header.tsx)

```
[logo EPIKAS]   [Colecciones · Sobre Epikas · Pedidos personalizados]   [buscar][favoritos][USD][anim][Panel][WhatsApp][carrito]
```

- Un único token PASTILLA para todos los botones de acción de la barra:
  misma altura (min-h-11), mismo radio (rounded-full), mismo borde
  (border-oro-400/35), misma tipografía (uppercase, tracking-[0.14em]) y
  mismo hover (hover:bg-oro-400 hover:text-vino-950).
  - El carrito mantiene el relleno dorado y WhatsApp el verde: cambia el
    color, no la forma.
  - Los iconos solos (buscar, favoritos, animaciones) usan la misma pastilla
    en versión circular.
- Navegación: los enlaces usan el diseño de Colecciones (enlace-nav con
  subrayado dorado deslizante en hover/activo).
- Sin desbordes: la barra pasa a max-w-[1240px] en pantallas normales y
  2xl:max-w-[1600px]; las acciones son compactas y el bloque derecho no
  puede encogerse (shrink-0), de modo que el carrito queda siempre visible.
  La navegación aparece a partir de xl (1280 px); por debajo, el menú móvil
  la sustituye.
- Márgenes: px-4 sm:px-6 lg:px-8 2xl:px-10, con gap adaptativo, para que la
  fila extrema no quede pegada al borde ni se recorte.

### 2. Catálogo (src/components/Catalogo.tsx)

- Fondo de sección opaco (bg-marfil-50), sin patrón de puntos que lo hace
  ver semi translúcido; el panel de filtros y las tarjetas se leen nítidos.
- pt-16 sm:pt-20 para que el bloque CATÁLOGO ARTESANAL respire.
- PC (lg+): rejilla lg:grid-cols-[290px_minmax(0,1fr)].
  - Izquierda: panel de filtros sticky (lg:sticky lg:top-24), con búsqueda
    arriba, filtros específicos apilados y etiqueta + chips de categoría.
    lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto para que nunca tape el
    contenido.
  - Derecha: rejilla de productos de 3 columnas -> muchas piezas visibles.
- Móvil: se conserva el diseño actual (panel arriba, 2 columnas de
  productos, filtros avanzados plegables).
- Filtros específicos: cada uno pasa a un bloque con icono, etiqueta
  visible y select con chevron propio, borde y foco dorado; se agrupan en
  una tarjeta Filtros específicos.

### 3. Ficha de producto (src/components/ProductoPage.tsx)

- Se elimina el modal DetalleModal del flujo de la tienda: el catálogo
  navega a /catalogo/:slug (ruta ya existente y con la cabecera/pie global).
  La ruta antigua /producto/:slug muestra la misma ficha.
- PC: tres columnas al estilo Amazon:
  xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)_300px]
  - Galería (izquierda): imagen más pequeña (max-w-[320px] mx-auto), con
    miniaturas verticales.
  - Información (centro): título, precio, estrellas, descripción corta,
    variantes, y todos los bloques de información ya ampliados (Materiales,
    Medidas, Cuidados, Entrega, Descripción completa): se sustituyen los
    details cerrados por secciones siempre visibles.
  - Caja de compra (derecha): precio, disponibilidad, cantidad, Añadir al
    carrito, Pedir por WhatsApp, sticky.
- Móvil: una columna; barra inferior fija de compra (ya existente).
- Se traslada a la ficha el bloque de valoraciones que vivía en el modal
  (listado, promedio y alta/baja de valoración) para no perder la función.

## Fuera de alcance

- No se cambia el modelo de datos ni las reglas de Firestore.
- No se toca web-next/ (restos de una migración revertida).
- No se rediseña el footer, el hero ni las secciones de la home.
