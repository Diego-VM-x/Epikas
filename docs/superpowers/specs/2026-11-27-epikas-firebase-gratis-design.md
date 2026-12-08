# Diseño: Epikas → Firebase gratis + imágenes en Tigris + mejora del catálogo

**Fecha:** 2026-11-27
**Estado:** Borrador para aprobación (nada implementado todavía)
**Autor:** sesión de brainstorming con el usuario

---

## 1. Intención y por qué

El usuario quiere tres cosas a la vez:

1. **Dejar Supabase** porque el plan gratuito pausa el proyecto tras 7 días de baja actividad (verificado en `supabase.com/pricing`, 2026). El catálogo quedaría offline hasta reactivarlo manualmente.
2. **Pasar login y datos a Firebase**, pero **sin tarjeta de crédito y sin coste** (“de forma gratuita me refiero”).
3. **Mejorar el catálogo y el diseño** siguiendo el ADN de marca documentado en `docs/marca/ADN-de-marca.md`.

La restricción de “gratis y sin tarjeta” es la que más cambia la arquitectura: descarta Firebase Storage y Cloud Functions (Spark no los incluye desde feb-2026) y descarta Cloudflare R2 (requiere método de pago para activarse, aunque su uso esté dentro de los 10 GB gratuitos).

---

## 2. Objetivos

- Migrar autenticación (email/contraseña + Google) a **Firebase Auth (Spark)**.
- Migrar datos del catálogo, favoritos, carrito, configuración del sitio, secciones y portada a **Cloud Firestore (Spark)**.
- Sacar las imágenes del catálogo a **object storage gratuito sin tarjeta**: **Tigris** (5 GB/mes, 10.000 PUT y 100.000 GET/mes, egress $0, “No card to start”, verificado en `tigrisdata.com/pricing`, 2026).
- Mantener el sitio funcionando en Vercel (plan gratuito actual) y el SEO existente.
- Corregir los defectos concretos encontrados en el código y alinear la interfaz al ADN de marca.

## 3. No objetivos

- No migrar a Supabase Pro ni pagar ningún servicio.
- No activar Firebase Blaze ni Cloud Functions.
- No cambiar el stack (React 18 + TypeScript + Vite 6 + Tailwind 4 + React Router).
- No crear app móvil, push notifications ni cambiar Plausible.
- No rehacer el panel de administración desde cero: se adapta el existente.

## 4. Anti-objetivos (qué sería un fracaso)

- Que el catálogo quede dependiente de un proyecto que se pausa por inactividad.
- Que las fotos desaparezcan o queden en URLs de terceros (`qwenlm.ai`).
- Que se rompan las rutas indexables `/producto/:slug`, `/privacidad`, `/terminos`.
- Que el panel de admin pierda la capacidad de subir imágenes.
- Que la factura deje de ser $0 o que se pida una tarjeta en algún paso.

---

## 5. Restricciones verificadas (2026)

| Servicio                | Plan gratis                                 | ¿Pide tarjeta?    | ¿Se pausa por inactividad?                      |
| ----------------------- | ------------------------------------------- | ----------------- | ----------------------------------------------- |
| Firebase Auth (Spark)   | 50.000 MAU, Google incluido                 | No                | No                                              |
| Cloud Firestore (Spark) | 1 GiB, 50K lecturas/día, 20K escrituras/día | No                | No (si excede cuota, se apaga hasta fin de mes) |
| Firebase Storage        | **No disponible en Spark** (solo Blaze)     | Sí                | —                                               |
| Cloud Functions         | **No disponible en Spark**                  | Sí                | —                                               |
| Tigris                  | 5 GB/mes, 10K PUT + 100K GET/mes, egress $0 | **No**            | No                                              |
| Cloudflare R2           | 10 GB/mes, egress $0                        | **Sí** (checkout) | No                                              |
| Supabase Free           | 500 MB DB, 1 GB archivos                    | No                | **Sí, tras 7 días**                             |
| Vercel Hobby            | Funciones serverless + hosting              | No                | No                                              |

Consecuencia: **Firebase para auth + datos; Tigris para archivos; una función serverless de Vercel para firmar las subidas.** Todo dentro de $0.

---

## 6. Enfoques considerados

### A. Migación completa a Firebase + Firebase Storage

Un solo ecosistema. **Descartado:** Storage exige Blaze (tarjeta), rompe la restricción.

### B. Firebase + Cloudflare R2

Mejor storage (10 GB y egress ilimitado). **Descartado:** R2 exige método de pago para activarse, aunque el consumo sea $0.

### C. Firebase + Tigris + función de firma en Vercel (ELEGIDO)

Todo gratis y sin tarjeta. Firestore cubre los datos con holgura para ~9–50 productos; Tigris cubre las imágenes con 5 GB (las 9 actuales optimizadas a WebP ocupan ~2 MB). La única pieza de servidor es una función de Vercel (gratis) que genera URLs prefirmadas, porque el navegador no puede guardar la clave secreta de Tigris.

**Coste esperado: $0/mes.** Trade-off: dos proveedores en vez de uno, y que las reglas de seguridad de Firestore deban hacer el trabajo que hoy hace RLS de Postgres (no hay Cloud Functions para custom claims).

### C.1 Decisión del asistente: origen de los datos de los filtros

Los selects de «Metal» y «Ocasión» no tenían campo en el modelo. Se añaden dos campos a `Producto`:

- `materialGrupo`: uno de `plata-925 | oro-18k | olivo | perlas`, derivado automáticamente del texto libre de `material` mediante una función de normalización (`incluye "plata"`, `incluye "oro"`, etc.).
- `ocasion`: uno o varios valores de `bautizo | comunion | confirmacion | boda | devocion`, derivado por defecto del texto de `descripcion` y **editable desde el panel de admin** para corregir cualquier caso.

La derivación se aplica a los 9 productos semilla y se expone en el formulario de admin. Así el filtro nunca queda decorativo y no se inventa metadata sin control del dueño.

### C.2 Decisión del asistente: corte entre fases

Se mantienen **las dos implementaciones en paralelo** (Supabase y Firebase) y se añade una variable de entorno `VITE_BACKEND=supabase|firebase` más un interruptor por dominio (`VITE_USE_FIREBASE_*`). Cada fase se despliega con el flag del dominio correspondiente en `firebase`; si falla, se revierte la variable a `supabase` sin revertir código. No se hacen escrituras duales: en cada dominio solo un backend es la fuente de verdad. Las comprobaciones de cada fase (favoritos, carrito, admin) se ejecutan antes de cambiar el flag del siguiente dominio.

### D. Quedarse en Supabase y añadir un ping semanal

Evita la pausa con una automatización. **Descartado:** no cumple el deseo de migrar a Firebase y sigue atado a Supabase.

---

## 7. Diseño de la solución

### 7.1 Capa de acceso a datos

Crear `src/lib/firebase.ts` (inicialización con variables `VITE_FIREBASE_*`) y un conjunto de hooks nuevos que sustituyan a los de Supabase, manteniendo **las mismas firmas** para no reescribir los componentes:

| Hook actual            | Nuevo hook                              | Colección Firestore                  |
| ---------------------- | --------------------------------------- | ------------------------------------ |
| `useProductos`         | `useProductos` (Firestore `onSnapshot`) | `productos/{id}`                     |
| `useFavoritosSupabase` | `useFavoritos`                          | `favoritos/{uid}/items/{productoId}` |
| `useCartSupabase`      | `useCarrito`                            | `carrito/{uid}/items/{productoId}`   |
| `usePageSections`      | `usePageSections`                       | `page_sections/{id}`                 |
| `useEpikasTheme`       | `useEpikasTheme`                        | `site_config/main`                   |
| `usePortadaConfig`     | `usePortadaConfig`                      | `portada_config/main`                |
| `AuthContext`          | `AuthContext` (Firebase Auth)           | `perfiles/{uid}`                     |

Migración por dominios, uno a la vez, para poder verificar cada paso. Los archivos de Supabase se eliminan al final.

### 7.2 Modelo de datos (Firestore)

- `productos/{id}`: `nombre`, `slug`, `categoria`, `precio`, `material`, `descripcion`, `imagenUrl`, `imagenPath`, `nuevo`, `favorito`, `activo`, `createdAt`.
- `perfiles/{uid}`: `email`, `role: "user" | "admin"`, `creadoEn`.
- `favoritos/{uid}/items/{productoId}` y `carrito/{uid}/items/{productoId}`: `cantidad`, `creadoEn`.
- `site_config/main`, `portada_config/main`, `page_sections/{id}`: mismos campos que hoy en Supabase.

### 7.3 Reglas de seguridad (sin Cloud Functions)

- Lectura pública: `productos`, `site_config`, `portada_config`, `page_sections`.
- Escritura de productos/config: solo si `get(/databases/$(db)/documents/perfiles/$(request.auth.uid)).data.role == 'admin'`.
- Favoritos y carrito: solo el dueño (`request.auth.uid == uid`).
- El rol de admin **no se puede cambiar desde el cliente**: se asigna manualmente en Firebase Console durante la puesta en marcha y se documenta en el README.

### 7.4 Autenticación

- Email/contraseña y Google Sign-In en Spark.
- **Las contraseñas de Supabase no se pueden importar** (hash distinto). Si hay usuarios reales, hay que enviarles un reset de contraseña o darlos de alta de nuevo. Se documenta como paso de puesta en marcha; se asume base de usuarios pequeña.
- El `AuthContext` expone la misma interfaz (`user`, `signUp`, `signIn`, `signInWithGoogle`, `logout`, `esAdmin`) para no tocar los componentes.

### 7.5 Imágenes en Tigris

- Bucket público `epikas-catalogo` con dominio público (URL de Tigris o dominio propio).
- `src/lib/uploadImage.ts` deja de usar Supabase Storage: pide una URL prefirmada a `/api/sign-upload` (función de Vercel) y hace `PUT` directo a Tigris.
- La función verifica el ID token de Firebase (con `firebase-admin` en el servidor, usando un service account como variable de entorno de Vercel) y comprueba `role === 'admin'` antes de firmar.
- Script de migración: descargar las 9 imágenes de `src/data/seed.ts`, convertirlas a WebP con `sharp` (ya instalado) y subirlas; actualizar `seed.ts` con las nuevas URLs.
- En Firestore se guarda solo la URL pública, nunca el binario.

### 7.6 Mejoras de catálogo y diseño (fase previa, sin backend)

Defectos confirmados por lectura del código:

1. `Header.tsx`: el botón «Asesor Sacro» usa `wa.me/584241234567` en vez de `584245307377`.
2. `Header.tsx`: texto suelto «切换» junto al selector de moneda.
3. `Header.tsx`: subtítulo «Atelier & Alta Joyería Devocional» → «Atelier Sacro & Devocional».
4. `Catalogo.tsx`: los selects de «Metal» y «Ocasión» no tienen `onChange` y no filtran.
5. `Catalogo.tsx`: badge «Nuevo» duplicado; texto «piezas consagradas» → «piezas bendecidas».
6. `Catalogo.tsx`: tarjetas sin arco de catedral; botones WhatsApp en verde esmeralda, fuera de paleta.
7. `index.css`: contraseñas de color — el oro `#D4AF37` sobre claro tiene ratio 2.10:1; usar Oro 700 `#75591A` para texto dorado sobre marfil.

Cambios de diseño según `docs/marca/ADN-de-marca.md`: arcos de catedral en tarjetas de producto, CTA dorado con texto vino, tipografías Cinzel / Cormorant / Jost ya configuradas, filtros funcionales por material y ocasión, y estados vacíos con copy de marca.

---

## 8. Secuenciación (por fases)

1. **Fase 0 — Catálogo y diseño** (sin tocar backend): correcciones 1–7 y filtros funcionales. Entregable visible de inmediato, reversible.
2. **Fase 1 — Firebase Auth + Firestore**: hooks de productos, favoritos, carrito, config y secciones; reglas de seguridad; **un único producto de ejemplo** (no se migran los 9 ni los datos de Supabase).
3. **Fase 2 — Imágenes**: bucket Tigris, firma en Vercel, migración de fotos, panel de admin subiendo a Tigris.
4. **Fase 3 — Cierre**: eliminar Supabase, actualizar `.env.example`, README y tests; verificación completa (`typecheck`, `lint`, `test`, `build`).

Cada fase termina con la web funcionando. Si en algún punto aparece un problema, se puede seguir con Supabase hasta que la fase nueva esté validada.

---

## 9. Decisiones tomadas por el asistente (no acordadas explícitamente)

- **Tigris antes que R2** por la restricción “sin tarjeta”.
- **Enfoque por fases** antes que migración de golpe, para no dejar el catálogo caído.
- **Función serverless en Vercel** para firmar subidas, en lugar de Cloud Functions (Blaze).
- **Roles en un documento `perfiles/{uid}`** y reglas de Firestore, en lugar de custom claims.
- **WebP** para las imágenes migradas (sharp ya está en el proyecto).
- Se asumía que **no hay usuarios reales aún**; este punto y el origen de los datos siguen **pendientes de confirmación del usuario** (ver §11).

---

## 11. Respuestas del usuario (2026-11-27) — resuelto

1. **Usuarios:** sí los hay, pero se **reinician desde cero**. No se migra ninguna cuenta ni dato de usuario. Los únicos perfiles creados son los de administrador para `mjsdiegoverde@gmail.com` y `scmontesnorelys@gmail.com`. Se documenta el alta manual en Firebase Console y `role: "admin"` en `perfiles/{uid}`. Además se pide **mejorar la experiencia del panel de administración**.

2. **Productos:** **no se migra el catálogo todavía**. Se crea **un solo producto de ejemplo** para validar la interfaz. No se exporta nada de Supabase ni se re-siembran los 9 de `seed.ts`. El usuario quiere que se le indique **todo lo que debe hacer para guardar fotos e información**, y que se **redacten mejor los mensajes de WhatsApp**.

---

## 10. Lo que queda para el plan de implementación

El documento de plan (`writing-plans`) desglosará cada fase en tareas con archivos concretos, comandos de verificación y criterios de aceptación. En particular:

- Orden exacto de sustitución de hooks y puntos de verificación entre fases.
- Contenido literal de `firestore.rules`.
- Variables de entorno nuevas (`VITE_FIREBASE_*`, `TIGRIS_*`, service account).
- Diseño del endpoint `/api/sign-upload` y su prueba.
- Script de migración de imágenes y de semilla.
- Estrategia de tests: sustituir los mocks de Supabase por mocks de Firestore.

---

## 12. Guía para el dueño del atelier (se entrega junto al proyecto)

1. **Alta:** crea tu cuenta con uno de los dos correos de administrador en la pantalla de ingreso (Google o email/contraseña).
2. **Entrar al panel:** botón «Panel» en la cabecera. Pestañas: Productos / Tema Visual / Secciones.
3. **Crear el producto de ejemplo:** «Nuevo producto» y completar:
   - **Nombre**: el nombre público de la pieza (ej. _Rosario Luz de María_).
   - **Categoría**: rosarios / collares / anillos / pulseras / medallas.
   - **Precio**: valor base; la web muestra la conversión a Bs.
   - **Material**: texto libre exacto (ej. _Plata .925 · baño de oro 18k_).
   - **Grupo de material** (nuevo): plata 925 / oro 18k / olivo / perlas — alimenta el filtro.
   - **Ocasión** (nuevo): bautizo / comunión / confirmación / boda / devoción — alimenta el filtro.
   - **Descripción**: historia breve con material + significado + bendición (voz del ADN).
   - **Etiquetas**: «Nuevo» y «Más devoto» solo cuando corresponda.
4. **La foto:** arrastra el archivo al recuadro o selecciónalo. JPG/PNG/WebP, máximo 5 MB, buena luz, fondo limpio, sin texto incrustado. El sistema la convierte a WebP, la guarda en Tigris y rellena la URL automáticamente: **no hay que pegar ningún enlace a mano**. Para cambiarla, «Cambiar imagen»; para quitarla, «Eliminar».
5. **Guardar** y comprobar en el catálogo. Después se puede editar desde el icono de lápiz.
6. **Tema y secciones:** desde sus pestañas se cambian colores, tipografías, textos y el orden de las secciones sin tocar código.
7. **Qué no hacer:** no subir capturas ni fotos con marcas de agua; no pegar URLs de otros sitios; no escribir la descripción en mayúsculas ni con adjetivos genéricos («premium», «increíble»).

---

## 13. Mensajes de WhatsApp mejorados (textos canónicos a implementar)

Reglas: máximo **un emoji** por mensaje, empezar con «Hola Epikas 🙏», decir «pieza» en vez de «producto», incluir precio en Bs y terminar con **una sola pregunta concreta**. Botones en dorado/vino en vez de verde esmeralda.

| Lugar                           | Texto nuevo                                                                                                                                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Encargo personalizado (portada) | `Hola Epikas 🙏 Me gustaría un encargo personalizado. ¿Podrían ayudarme a elegir la pieza y el grabado? Mi ocasión es: ___.`                                                                                         |
| Pieza destacada (portada)       | `Hola Epikas 🙏 Me interesa *{nombre}*. ¿Está disponible y cuánto tarda el envío a Venezuela?`                                                                                                                       |
| Obsequio sacramental (catálogo) | `Hola Epikas 🙏 Quiero consultar un obsequio para un sacramento (bautizo / comunión / boda). ¿Me ayudan a elegir la pieza y el grabado?`                                                                             |
| Pedir desde tarjeta             | `Hola Epikas 🙏 Quisiera pedir {cantidad} × *{nombre}* ({material}, {precio}). ¿Me confirman disponibilidad y costo de envío? Gracias.`                                                                              |
| Ficha de detalle                | `Hola Epikas 🙏 Me interesa *{nombre}* ({precio}). Quisiera {cantidad} {pieza/piezas}. ¿La tienen disponible?`                                                                                                       |
| Carrito                         | `Hola Epikas 🙏 Quisiera confirmar este pedido:\n\n• {nombre} ({material}) ×{cantidad} — {precio}\n\n*Subtotal: {total}*\n\n¿Me confirman disponibilidad, envío y forma de pago? Gracias.`                           |
| Asesor Sacro (cabecera)         | `Hola Epikas 🙏 Quisiera hablar con el asesor sacro sobre un encargo personalizado.`                                                                                                                                 |
| Formulario sacramentos          | `Hola Epikas 🙏 Quisiera cotizar un encargo sacramental:\n\n• Sacramento: {sacramento}\n• Material: {material}\n• Cantidad: {cantidad}\n• Grabado: {grabado}\n• Mi WhatsApp: {whatsapp}\n\nGracias, quedo atento/a.` |

Nota: el número del «Asesor Sacro» se corrige al oficial `584245307377` y se centraliza en `lib/config.ts` para que no vuelva a haber dos números distintos.

---

## 15. Requisitos añadidos por el usuario (2026-11-27)

1. **Stock y disponibilidad:** cada producto tendrá `stock: number`. Se considera _disponible_ si `stock > 0`. El panel permite editar el stock; la tarjeta muestra «Disponible» o «Agotado»; los botones de pedir/agregar se deshabilitan cuando `stock === 0`; el carrito respeta el stock máximo y avisa al superarlo.
2. **Carrito más claro:** rediseñar `CarritoModal` con botones grandes, de alto contraste y fácilmente visibles (dorado con texto vino para la acción principal), cantidades editables con límites, resumen de disponibilidad por pieza y un CTA de WhatsApp siempre visible.

---

## 14. Mejoras del panel de administración

Basadas en lectura directa de `AdminPanel.tsx` e `ImageUpload.tsx`:

1. **Acciones siempre visibles:** hoy los botones de editar/borrar usan `opacity-0 group-hover:opacity-100`, invisible en táctil y teclado. Pasan a ser visibles con etiqueta accesible.
2. **Borrado con confirmación clara:** sustituir el mini-botón «¿Borrar?» por un diálogo accesible con «Cancelar / Eliminar pieza».
3. **Feedback al guardar:** toast de confirmación y vuelta a la lista con la fila editada resaltada, sin perder el scroll.
4. **Validación y ayuda por campo:** los nuevos selects `materialGrupo` y `ocasion`; aviso si falta imagen; texto de ayuda bajo cada campo («Así se verá en la tienda»).
5. **Vista previa en vivo:** panel lateral que muestra cómo quedará la tarjeta (foto, nombre, material, precio) mientras se edita.
6. **Precio sin ambigüedad:** la etiqueta actual dice «Precio (VES)» pero `PrecioDual` trata el valor como USD y muestra Bs. Alinear etiqueta y conversión.
7. **Subida de imagen honesta:** eliminar la barra de progreso falsa (un `setInterval`) y usar estado indeterminado real hasta que responda Tigris; conservar drag & drop.
8. **Pestañas sin pérdida silenciosa:** si hay cambios sin guardar, confirmar antes de cambiar de pestaña.
9. **Estados vacíos útiles:** «Aún no hay piezas. Crea la primera para probar el catálogo» con botón directo.
