# Panel de administración por áreas: Landing page y Catálogo

Fecha: 2026-12-05
Rama: `test`

## Intención

Reorganizar el panel para que cubra la edición completa de la web en dos
áreas claras, y que los ajustes recientes (margen del catálogo, cabecera sin
botón de animaciones, campos de la ficha) apliquen también en móvil.

## Enfoques considerados

| Enfoque                                                                   | Trade-off                                                    | Decisión    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------- |
| A. Mantener tres pestañas planas                                          | No refleja la división Landing/Catálogo que pidió el usuario | Descartado  |
| B. Dos áreas raíz con sub-secciones, reutilizando los editores existentes | Cambia la navegación sin reescribir los formularios          | **Elegido** |
| C. Crear un panel nuevo desde cero                                        | Duplica lógica y rompe los tests existentes                  | Descartado  |

Motivo: los componentes `SectionManager`, `GaleriaAdmin` y el formulario de
productos ya funcionan; solo hacía falta una navegación de dos niveles que los
agrupe.

## Diseño

```
[Landing page] [Catálogo]          <- áreas raíz (1 col en móvil, 2 en sm+)
  Landing → Portada | Colecciones | Sobre Epikas | Sacramentos | Orden
  Catálogo → Productos | Textos | Imágenes
```

- El panel abre en Catálogo → Productos (la vista más usada).
- `SectionManager` acepta `foco` (componente a mostrar) y `modoOrden`
  (lista completa para reordenar). Así cada sub-sección muestra solo su
  bloque, salvo «Orden», que muestra todos.
- Las áreas se apilan en móvil; las sub-secciones van en una fila con
  desplazamiento horizontal y botones de 44 px.
- El margen superior del catálogo quedó en `pt-10 sm:pt-12` (40 px móvil,
  48 px escritorio), conservando aire sobre «CATÁLOGO ARTESANAL».
- La cabecera móvil conserva el carrito visible y ya no muestra el botón de
  animaciones (sigue en el menú móvil y en el pie).

## Restricciones

- No se cambió el modelo de datos ni las reglas de Firestore.
- No se inventaron materiales, precios ni testimonios.
- Español (es-VE) en toda la interfaz.

## Fuera de alcance

- No se rediseñó el footer, el hero ni las secciones públicas.
