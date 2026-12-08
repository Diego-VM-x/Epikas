# Inicio rápido · Epikas Atelier

Guía para el dueño del atelier: cómo entrar, crear piezas, subir fotos y enviar pedidos por WhatsApp.

---

## 1. Entrar

1. Abre la web y pulsa **Ingresar**.
2. Usa uno de estos correos: `mjsdiegoverde@gmail.com` o `scmontesnorelys@gmail.com`.
3. Cuando entres, verás el botón **Panel** en la cabecera.

## 2. Panel de administración

El panel tiene tres pestañas:

- **Productos** — crear, editar y borrar piezas.
- **Imágenes** — subir, copiar URL y borrar fotos del catálogo.
- **Tema Visual** — colores, tipografías y radios.
- **Secciones** — activar/desactivar y reordenar el contenido de la portada.

## 3. Crear una pieza

Pulsa **Nuevo producto** y completa:

| Campo             | Qué poner                                                                |
| ----------------- | ------------------------------------------------------------------------ |
| Nombre            | El nombre público, ej. _Rosario Luz de María_                            |
| Categoría         | Rosarios, collares, anillos, pulseras o medallas                         |
| Precio base (USD) | Un número positivo; la web muestra el equivalente en Bs                  |
| Material          | Texto exacto, ej. _Plata .925 · baño de oro 18k_                         |
| Stock (unidades)  | `0` = **Agotado** (se deshabilita la compra)                             |
| Grupo de material | Plata .925 / oro 18k / olivo / perlas — alimenta el filtro               |
| Ocasión           | Bautizo / comunión / confirmación / boda / devoción — alimenta el filtro |
| Descripción       | Material + significado + bendición, con voz de la marca                  |
| Imagen            | Arrastra el archivo o selecciónalo                                       |
| Etiquetas         | «Nuevo» y «Más devoto» solo cuando corresponda                           |

Mientras editas verás una **vista previa en vivo** con la foto, el nombre, el material, el precio y el estado (_Disponible_ o _Agotado_).

## 4. La foto

- Formatos: JPG, PNG o WebP. Máximo **5 MB**.
- Usa luz cálida, fondo limpio y sin texto incrustado.
- Arrastra el archivo al recuadro o haz clic para seleccionarlo.
- El sistema la guarda en Tigris en su formato original (JPG, PNG o WebP) y rellena la URL automáticamente: **no pegues enlaces a mano**. La conversión a WebP se usa solo en la imagen de ejemplo inicial.
- Para cambiarla: **Cambiar imagen**. Para quitarla: **Eliminar**.

## 5. Guardar y verificar

1. Pulsa **Agregar producto** o **Guardar cambios**.
2. Verás el aviso «Cambios guardados».
3. Abre el catálogo y comprueba la pieza, el precio, el badge de disponibilidad y los filtros.

## 6. Stock y disponibilidad

- `stock > 0` → la tarjeta muestra **Disponible** y los botones **Pedir por WhatsApp** y **Agregar** funcionan.
- `stock = 0` → la tarjeta muestra **Agotado** y ambos botones se deshabilitan.
- El carrito respeta el stock: no puedes agregar más unidades de las disponibles.

## 7. Pedidos por WhatsApp

Todos los enlaces usan el número oficial **+58 424 530 7377** y mensajes con una sola pregunta clara, por ejemplo:

> Hola Epikas 🙏 Quisiera pedir 2 × _Rosario Luz de María_ (Baño de oro 18k, Bs. 1.098,00). ¿Me confirman disponibilidad y costo de envío? Gracias.

## 8. Qué no hacer

- No subas capturas de pantalla ni fotos con marcas de agua.
- No pegues URLs de otros sitios en el campo de imagen.
- No escribas descripciones en mayúsculas ni con adjetivos genéricos («premium», «increíble»).
- No prometas protección mágica ni curación: la bendición se describe como rito.

## 9. Si algo falla

Revisa `docs/guias/CONFIGURACION-FIREBASE.md`: contiene el paso a paso para crear el proyecto, los dos usuarios admin, las reglas de la base de datos y el bucket de imágenes.
