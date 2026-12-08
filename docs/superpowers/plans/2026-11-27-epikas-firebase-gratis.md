# Epikas: catálogo, Firebase gratis e imágenes en Tigris — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar Supabase sin pagar nada: mejorar catálogo/panel/mensajes, migrar auth y datos a Firebase Spark, guardar fotos en Tigris y entregar la guía para crear la base de datos.

**Architecture:** Fase 0 trabaja sobre el código actual (Supabase + seed) y arregla UI/copy. Fase 1 añade Firebase Auth + Firestore detrás de interruptores por dominio (`VITE_BACKEND`, `VITE_USE_FIREBASE_*`). Fase 2 mueve imágenes a Tigris con una función de Vercel que firma subidas. Fase 3 siembra un producto de ejemplo, elimina Supabase y publica la guía de configuración.

**Tech Stack:** React 18, TypeScript, Vite 6, Tailwind 4, Vitest + Testing Library, Firebase JS SDK v12, Firebase Admin SDK (servidor), Tigris (S3-compatible), Vercel Functions, `sharp`, `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`.

**Spec:** `docs/superpowers/specs/2026-11-27-epikas-firebase-gratis-design.md`

## Global Constraints

- Coste total $0/mes. **No activar Firebase Blaze ni Cloudflare R2** (ambos piden tarjeta).
- Admin exclusivo: `mjsdiegoverde@gmail.com` y `scmontesnorelys@gmail.com`; rol `admin` en `perfiles/{uid}`.
- **No migrar productos ni usuarios** de Supabase. Crear exactamente **un producto de ejemplo**.
- Mensajes de WhatsApp: empezar con `Hola Epikas 🙏`, máximo **un emoji**, decir «pieza», una sola pregunta, número `584245307377` centralizado en `src/lib/config.ts`.
- Paleta y tipografías según `docs/marca/ADN-de-marca.md`: vino `#14050B`, oro `#D4AF37`, marfil `#FDFBF7`; Cinzel / Cormorant Garamond / Jost. Oro 400 **nunca** como texto sobre claro (usar Oro 700 `#75591A`).
- Sin Cloud Functions (Spark no las incluye): firma de subidas en `/api/sign-upload` de Vercel.
- Cada fase termina con `npm run typecheck && npm run lint && npm test && npm run build` en verde.

## Review Focus

| Riesgo                                                   | Comportamiento esperado                                  | Prueba que lo fija                                                       |
| -------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------ |
| Número de WhatsApp equivocado en el botón «Asesor Sacro» | Todos los enlaces usan `584245307377`                    | Task 1 test `todos los enlaces usan el número oficial`                   |
| Falta `VITE_FIREBASE_*` en un entorno nuevo              | Error explícito con la variable faltante, no `undefined` | Task 5 test `getFirebaseConfig lanza error con el nombre de la variable` |
| Usuario no admin intenta escribir en Firestore           | Reglas deniegan escritura de productos/config            | Task 5 test `firestore.rules exige role admin`                           |
| Filtro recibe material/ocasión desconocido               | Devuelve «todos» en vez de ocultar productos             | Task 2 test `normalizarMaterialGrupo con valor desconocido`              |
| Archivo no imagen o >5 MB en el panel                    | Rechazo con mensaje antes de subir                       | Task 4 test `ImageUpload rechaza archivo inválido`                       |

## File Structure

- `src/lib/whatsappMensajes.ts` (nuevo) — constructores de los 8 mensajes canónicos.
- `src/lib/filtros.ts` (nuevo) — normalización de material/ocasión y predicado de filtro.
- `src/lib/backend.ts` (nuevo) — interruptores `usarFirebase(dominio)`.
- `src/lib/env.ts` (nuevo) — validación de variables Firebase/Tigris.
- `src/lib/firebase.ts` (nuevo) — init de Auth y Firestore.
- `src/lib/firestore/` (nuevo) — repositorios por dominio (productos, perfiles, favoritos, carrito, config).
- `src/lib/uploadImage.ts` (modificar) — firma Vercel + PUT a Tigris.
- `src/components/AdminPanel.tsx`, `ImageUpload.tsx`, `Catalogo.tsx`, `Header.tsx`, `Portada.tsx`, `DetalleModal.tsx`, `CarritoModal.tsx`, `Sacramentos.tsx` (modificar).
- `src/contexts/AuthContext.tsx` (modificar) — Firebase Auth manteniendo interfaz.
- `src/hooks/useProductos.ts`, `useFavoritosSupabase.ts`, `useCartSupabase.ts`, `usePortadaConfig.ts`, `useEpikasTheme.ts`, `usePageSections.ts` (modificar).
- `api/sign-upload.ts` (nuevo) — función Vercel.
- `firestore.rules`, `scripts/seed-firestore.mjs`, `scripts/subir-imagen-ejemplo.mjs` (nuevos).
- `docs/guias/CONFIGURACION-FIREBASE.md` (nuevo) — guía para crear proyecto, auth, base, reglas, Tigris y Vercel.
- `src/test/*.test.ts` (nuevos) — una prueba por riesgo y por dominio migrado.

---

### Task 1: Mensajes de WhatsApp y número oficial

**Files:**

- Create: `src/lib/whatsappMensajes.ts`, `src/test/whatsappMensajes.test.ts`
- Modify: `src/components/Header.tsx:104,211,299`, `Portada.tsx:232,345`, `Catalogo.tsx:372,528`, `DetalleModal.tsx:46`, `CarritoModal.tsx:87-98`, `Sacramentos.tsx:62-63,97`

**Interfaces:**

- Consumes: `WHATSAPP_NUMBER` y `enlaceWhatsApp(texto)` de `src/lib/config.ts` / `src/types.ts`.
- Produces: `mensajeEncargo(ocasion?: string)`, `mensajePiezaDestacada(nombre)`, `mensajeObsequio()`, `mensajePedido(cantidad, nombre, material, precio)`, `mensajeDetalle(nombre, precio, cantidad)`, `mensajeCarrito(items, total)`, `mensajeAsesor()`, `mensajeSacramento(datos)` — todas `string`.

- [ ] **Step 1: Write the failing test** in `src/test/whatsappMensajes.test.ts`
  - `todos los mensajes empiezan con "Hola Epikas 🙏" y contienen exactamente un emoji` — usar regex `/[\p{Extended_Pictographic}]/gu` sobre los 8 mensajes con datos de ejemplo.
  - `todos los enlaces usan el número oficial` — aserción sobre `enlaceWhatsApp(mensajeAsesor())` contiene `wa.me/584245307377`.
  - `mensajeCarrito incluye el total y una sola pregunta` — aserción sobre texto con 2 ítems.
  - `el mensaje de pedir respeta la disponibilidad` — con `stock: 0`, `mensajePedido` no genera enlace de compra (lo comprueba Task 11).

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/whatsappMensajes.test.ts`
      Expected: FAIL, módulo no encontrado.

- [ ] **Step 3: Implement `src/lib/whatsappMensajes.ts`**
      Textos exactos de la sección 13 del spec. Centralizar todos los `enlaceWhatsApp(...)` de los componentes en estas funciones. Corregir el número del Asesor Sacro a `WHATSAPP_NUMBER`.

- [ ] **Step 4: Run test to verify it passes**
      Run: `npx vitest run src/test/whatsappMensajes.test.ts`
      Expected: PASS.

- [ ] **Step 5: Commit**
      `git add src/lib/whatsappMensajes.ts src/test/whatsappMensajes.test.ts src/components && git commit -m "feat: centralizar y mejorar mensajes de WhatsApp"`

---

### Task 2: Catálogo — filtros funcionales y ADN visual

**Files:**

- Create: `src/lib/filtros.ts`, `src/test/filtros.test.ts`
- Modify: `src/types.ts:5-16`, `src/data/seed.ts`, `src/components/Catalogo.tsx:65-96,139-229,419-550`, `src/index.css:243-246`

**Interfaces:**

- Consumes: `Producto`, `Categoria` de `src/types.ts`.
- Produces:
  - `type MaterialGrupo = "plata-925" | "oro-18k" | "olivo" | "perlas"`
  - `type Ocasion = "bautizo" | "comunion" | "confirmacion" | "boda" | "devocion"`
  - `normalizarMaterialGrupo(material: string): MaterialGrupo | null`
  - `inferirOcasion(descripcion: string): Ocasion[]`
  - `coincideFiltros(p: Producto, f: {materialGrupo: MaterialGrupo | "todos"; ocasion: Ocasion | "todos"}): boolean`
  - `Producto` gana `materialGrupo?: MaterialGrupo`, `ocasion?: Ocasion[]` y `stock: number`; añadir `MATERIAL_GRUPOS` y `OCASIONES` como `readonly {id,label}[]`.
  - `estaDisponible(p: Producto): boolean` → `p.stock > 0`.

- [ ] **Step 1: Write the failing test** in `src/test/filtros.test.ts`
  - `normalizarMaterialGrupo("Plata .925 bañada en oro") === "plata-925"` y `"Bronce bañado en oro"` → `"oro-18k"`.
  - `normalizarMaterialGrupo("material inventado") === null` (valor desconocido no oculta la pieza).
  - `inferirOcasion("ideal para primera comunión")` incluye `"comunion"`.
  - `coincideFiltros` con `"todos"` en ambos campos devuelve `true` para cualquier producto.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/filtros.test.ts`
      Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/filtros.ts` y extender tipos**
      Reglas de normalización: contiene `plata` → plata-925; contiene `oro` → oro-18k; contiene `olivo` → olivo; contiene `perla` → perlas. Prioridad: plata > olivo > perlas > oro. `inferirOcasion` busca `bautiz|comunión|confirmación|bod|matrimonio`, si nada → `["devocion"]`. Añadir `stock` a los 9 productos de `seed.ts` (valores entre 0 y 14, al menos uno con 0 para probar «Agotado»).

- [ ] **Step 4: Cablear los selects de `Catalogo.tsx`**
      Añadir estado `materialGrupo` y `ocasion`, `onChange` en ambos `<select>`, combinar con `filtrados` y usar `coincideFiltros`. Quitar el badge «Nuevo» duplicado, cambiar «consagradas» por «bendecidas», aplicar `cathedral-arch` a la imagen de tarjeta, cambiar botones WhatsApp de `bg-emerald-700` a `bg-oro-400 text-vino-950`, mostrar badge «Agotado» y deshabilitar ambos CTA cuando `estaDisponible(p)` sea false.

- [ ] **Step 5: Run tests y verificación**
      Run: `npx vitest run src/test/filtros.test.ts && npm run typecheck && npm run lint`
      Expected: PASS.

- [ ] **Step 6: Commit**
      `git add src/lib/filtros.ts src/test/filtros.test.ts src/types.ts src/data/seed.ts src/components/Catalogo.tsx src/index.css && git commit -m "feat: filtros funcionales y catálogo alineado al ADN"`

---

### Task 3: Panel de admin — formulario, preview y validación

**Files:**

- Modify: `src/components/AdminPanel.tsx:35-57,148-192,251-381`
- Test: `src/test/adminPanelForm.test.tsx`

**Interfaces:**

- Consumes: `Producto`, `MATERIAL_GRUPOS`, `OCASIONES` de Task 2.
- Produces: formulario con dos selects nuevos y `onSave(producto)` sin cambios de firma.

- [ ] **Step 1: Write the failing test** con Testing Library
  - `muestra aviso si falta la imagen al guardar` — renderizar `AdminPanel` admin con producto sin imagen, completar nombre/precio, enviar y esperar texto `Agrega una imagen antes de guardar`.
  - `muestra preview en vivo del nombre escrito` — escribir en «Nombre» y aserción en el panel de vista previa.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/adminPanelForm.test.tsx`
      Expected: FAIL.

- [ ] **Step 3: Implementar el formulario**
      Añadir `materialGrupo`, `ocasion` y `stock` a `Formulario`/`FORM_VACIO`; campo numérico «Stock (unidades)» con validación `>= 0`; texto de ayuda bajo cada campo; validación de imagen; panel lateral de preview con foto, nombre, material, precio y estado «Disponible/Agotado»; alinear etiqueta de precio con `PrecioDual`. Confirmar antes de cambiar de pestaña con cambios sin guardar.

- [ ] **Step 4: Run test**
      Run: `npx vitest run src/test/adminPanelForm.test.tsx`
      Expected: PASS.

- [ ] **Step 5: Commit**
      `git commit -m "feat: mejorar formulario del panel de administración"`

---

### Task 4: Panel de admin — acciones, borrado y subida honesta

**Files:**

- Modify: `src/components/AdminPanel.tsx:398-545`, `src/components/ImageUpload.tsx:24-59,94-153`
- Test: `src/test/adminPanelAcciones.test.tsx`, `src/test/imageUpload.test.tsx`

**Interfaces:**

- Consumes: `subirImagen`, `eliminarImagen` de `src/lib/uploadImage.ts` (se mocarán).
- Produces: diálogo de confirmación accesible y `ImageUpload` sin barra falsa.

- [ ] **Step 1: Write the failing tests**
  - `adminPanelAcciones`: `las acciones son visibles sin hover` — aserción de que el botón con título «Editar» no tiene clase `opacity-0`; `el borrado pide confirmación` — click en eliminar y aserción de diálogo con «Eliminar pieza».
  - `imageUpload`: `rechaza archivo que no es imagen` y `rechaza archivo mayor a 5 MB` con los mensajes actuales.

- [ ] **Step 2: Run tests to verify they fail**
      Run: `npx vitest run src/test/adminPanelAcciones.test.tsx src/test/imageUpload.test.tsx`
      Expected: FAIL.

- [ ] **Step 3: Implementar**
      Acciones siempre visibles con `aria-label`; reemplazar mini-botón por diálogo; toast al guardar; estado vacío útil; en `ImageUpload` sustituir `setInterval` por estado indeterminado (`Subiendo imagen…`) y conservar drag & drop y validaciones.

- [ ] **Step 4: Run tests**
      Run: `npx vitest run src/test/adminPanelAcciones.test.tsx src/test/imageUpload.test.tsx`
      Expected: PASS.

- [ ] **Step 5: Commit**
      `git commit -m "feat: acciones accesibles y subida de imagen honesta en admin"`

---

### Task 5: Configuración Firebase, reglas y guía de creación de la base

**Files:**

- Create: `src/lib/env.ts`, `src/lib/firebase.ts`, `src/lib/backend.ts`, `firestore.rules`, `docs/guias/CONFIGURACION-FIREBASE.md`, `src/test/configFirebase.test.ts`
- Modify: `.env.example`, `vercel.json`

**Interfaces:**

- Consumes: `import.meta.env` de Vite.
- Produces:
  - `getFirebaseConfig(): FirebaseOptions` — lanza `Error("Falta VITE_FIREBASE_API_KEY")` (y análogos) si falta alguna.
  - `usarFirebase(dominio: "auth" | "productos" | "favoritos" | "carrito" | "config" | "secciones"): boolean`.
  - `auth`, `db` exportados desde `src/lib/firebase.ts`.

- [ ] **Step 1: Write the failing test** in `src/test/configFirebase.test.ts`
  - `getFirebaseConfig lanza error con el nombre de la variable` — `vi.stubEnv("VITE_FIREBASE_API_KEY", "")` y aserción del mensaje.
  - `firestore.rules exige role admin` — leer el archivo y aserción de que contiene `request.auth.uid`, `role == 'admin'` y `allow read: if true` para productos.
  - `usarFirebase respeta el flag por dominio` — stub de `VITE_USE_FIREBASE_PRODUCTOS`.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/configFirebase.test.ts`
      Expected: FAIL.

- [ ] **Step 3: Implementar configuración y reglas**
      Variables: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_BACKEND`, `VITE_USE_FIREBASE_*`. Reglas: lectura pública de `productos`, `site_config`, `portada_config`, `page_sections`; escritura solo admin; favoritos/carrito solo `request.auth.uid == uid`.

- [ ] **Step 4: Redactar `docs/guias/CONFIGURACION-FIREBASE.md`**
      Pasos numerados: (1) crear proyecto Firebase, (2) activar Auth email/Google y dominios autorizados, (3) crear Firestore y pegar reglas, (4) copiar config a `.env`, (5) crear los dos usuarios admin y poner `role: "admin"` en `perfiles/{uid}`, (6) crear bucket Tigris y claves, (7) variables de Vercel, (8) verificar con el script de seed. Incluir capturas de campos en texto y valores exactos de las variables.

- [ ] **Step 5: Run test y typecheck**
      Run: `npx vitest run src/test/configFirebase.test.ts && npm run typecheck`
      Expected: PASS.

- [ ] **Step 6: Commit**
      `git commit -m "feat: configuración Firebase, reglas y guía de base de datos"`

---

### Task 6: Auth — Firebase Auth manteniendo la interfaz actual

**Files:**

- Modify: `src/contexts/AuthContext.tsx`, `src/components/Header.tsx:2`, `src/types.ts`
- Test: `src/test/authContext.test.tsx`

**Interfaces:**

- Consumes: `auth`, `db`, `usarFirebase("auth")` de Task 5.
- Produces: `AuthContext` con `{ user: UsuarioApp | null, esAdmin, signUp, signIn, signInWithGoogle, logout }`; `UsuarioApp = { uid, email, nombre }`.

- [ ] **Step 1: Write the failing test**
  - `expone esAdmin true para el correo autorizado` — mock de `signInWithEmailAndPassword` y del documento `perfiles/{uid}` con `role: "admin"`.
  - `logout limpia el usuario` — llamar `logout()` y aserción de `user === null`.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/authContext.test.tsx`
      Expected: FAIL.

- [ ] **Step 3: Implementar AuthContext**
      `onAuthStateChanged` → leer `perfiles/{uid}` para `role`; proveer misma interfaz; cuando `usarFirebase("auth")` sea false, delegar a la implementación Supabase actual (se mantiene hasta Fase 3). Cambiar `Header` para importar `UsuarioApp` en vez de `User` de Supabase.

- [ ] **Step 4: Run test y typecheck**
      Run: `npx vitest run src/test/authContext.test.tsx && npm run typecheck`
      Expected: PASS.

- [ ] **Step 5: Commit**
      `git commit -m "feat: autenticación Firebase bajo flag"`

---

### Task 7: Firestore — productos, favoritos y carrito

**Files:**

- Create: `src/lib/firestore/productos.ts`, `src/lib/firestore/favoritos.ts`, `src/lib/firestore/carrito.ts`
- Modify: `src/hooks/useProductos.ts`, `src/hooks/useFavoritosSupabase.ts`, `src/hooks/useCartSupabase.ts`
- Test: `src/test/firestoreComercio.test.ts`

**Interfaces:**

- Consumes: `db` de Task 5, `UsuarioApp` de Task 6.
- Produces:
  - `suscribirProductos(cb: (ps: Producto[]) => void): () => void`
  - `guardarProducto(p: Producto): Promise<void>`
  - `eliminarProducto(id: string): Promise<void>` (soft-delete `activo: false`)
  - `suscribirFavoritos(uid, cb)`, `toggleFavorito(uid, productoId)`
  - `suscribirCarrito(uid, cb)`, `upsertCarrito(uid, productoId, cantidad)`

- [ ] **Step 1: Write the failing tests** (mocando Firestore)
  - `suscribirProductos ignora productos con activo false`.
  - `toggleFavorito crea y borra el documento en favoritos/{uid}/items/{id}`.
  - `upsertCarrito con cantidad 0 elimina la línea`.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/firestoreComercio.test.ts`
      Expected: FAIL.

- [ ] **Step 3: Implementar repositorios y cablear hooks**
      Usar `onSnapshot`, `doc`, `collection`, `setDoc`, `deleteDoc`, `serverTimestamp`. Los hooks conservan su firma y eligen backend con `usarFirebase(dominio)`.

- [ ] **Step 4: Run tests**
      Run: `npx vitest run src/test/firestoreComercio.test.ts && npm run typecheck`
      Expected: PASS.

- [ ] **Step 5: Commit**
      `git commit -m "feat: catálogo, favoritos y carrito en Firestore"`

---

### Task 8: Firestore — configuración del sitio, portada y secciones

**Files:**

- Create: `src/lib/firestore/config.ts`
- Modify: `src/hooks/usePortadaConfig.ts`, `src/hooks/useEpikasTheme.ts`, `src/hooks/usePageSections.ts`
- Test: `src/test/firestoreConfig.test.ts`

**Interfaces:**

- Consumes: `db`, `usarFirebase("config" | "secciones")`.
- Produces: `leerConfig<T>(docId)`, `guardarConfig(docId, datos)`, `suscribirSecciones(cb)`, `guardarSecciones(secciones)`.

- [ ] **Step 1: Write the failing tests**
  - `guardarConfig escribe en site_config/main`.
  - `suscribirSecciones devuelve las activas ordenadas por order_index`.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/firestoreConfig.test.ts`
      Expected: FAIL.

- [ ] **Step 3: Implementar y cablear los tres hooks** conservando firmas y con fallback a Supabase según flag.

- [ ] **Step 4: Run tests y verificación de fase**
      Run: `npx vitest run src/test/firestoreConfig.test.ts && npm run typecheck && npm run lint && npm run build`
      Expected: PASS. Fase 1 completa.

- [ ] **Step 5: Commit**
      `git commit -m "feat: configuración y secciones en Firestore"`

---

### Task 9: Imágenes en Tigris + firma en Vercel

**Files:**

- Create: `api/sign-upload.ts`, `scripts/subir-imagen-ejemplo.mjs`
- Modify: `src/lib/uploadImage.ts`, `src/components/ImageUpload.tsx`, `package.json`, `.env.example`, `vercel.json`, `docs/guias/CONFIGURACION-FIREBASE.md`
- Test: `src/test/uploadImage.test.ts`

**Interfaces:**

- Consumes: `auth` (ID token), `db` (rol admin), variables `TIGRIS_*`, `FIREBASE_SERVICE_ACCOUNT_JSON`.
- Produces: `subirImagen(archivo: File, productoId: string): Promise<string | null>`; `eliminarImagen(url: string): Promise<void>`; POST `/api/sign-upload` devuelve `{ url, publicUrl, key }`.

- [ ] **Step 1: Write the failing test** con `vi.stubGlobal("fetch", ...)`
  - `subirImagen pide URL firmada y hace PUT a Tigris` — aserción de dos llamadas fetch y de que la URL devuelta es la pública.
  - `sin token no se firma nada` — endpoint responde 401.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/uploadImage.test.ts`
      Expected: FAIL.

- [ ] **Step 3: Implementar**
      Añadir dependencias `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `firebase-admin`. El endpoint verifica el ID token con Firebase Admin, comprueba `role === 'admin'` en `perfiles/{uid}` y devuelve una URL prefirmada PUT para la key `catalogo/{productoId}/{timestamp}.webp`. `uploadImage.ts` hace el PUT y devuelve la URL pública. Convertir a WebP en cliente o en el script antes de subir.

- [ ] **Step 4: Run test y typecheck**
      Run: `npx vitest run src/test/uploadImage.test.ts && npm run typecheck`
      Expected: PASS.

- [ ] **Step 5: Commit**
      `git commit -m "feat: imágenes del catálogo en Tigris"`

---

### Task 10: Producto de ejemplo, cierre de Supabase y verificación final

**Files:**

- Create: `scripts/seed-firestore.mjs`, `docs/guias/INICIO-RAPIDO.md`
- Modify: `.env.example`, `README.md`, `vercel.json`, `src/test/*` (quitar mocks de Supabase)
- Delete: `src/lib/supabase.ts`, `src/hooks/useFavoritosSupabase.ts` (si ya no se usan), dependencia `@supabase/supabase-js`

**Interfaces:**

- Consumes: todo lo anterior.
- Produces: un producto en `productos` con `imagenUrl` apuntando a Tigris y la guía `docs/guias/INICIO-RAPIDO.md` con el paso a paso del usuario.

- [ ] **Step 1: Write the failing test** in `src/test/seedFirestore.test.ts`
  - `el script siembra exactamente un producto` — mocando el SDK, aserción de una sola llamada `setDoc`.
  - `el producto semilla incluye materialGrupo y ocasion`.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/seedFirestore.test.ts`
      Expected: FAIL.

- [ ] **Step 3: Implementar seed y limpieza**
      `scripts/subir-imagen-ejemplo.mjs` sube una foto de ejemplo a Tigris; `scripts/seed-firestore.mjs` escribe un producto («Rosario Luz de María») con esa URL, `materialGrupo: "oro-18k"`, `ocasion: ["devocion"]` y `stock: 6`. Eliminar imports y dependencias de Supabase que ya no se usen. Actualizar `.env.example`, README, CSP de `vercel.json` (añadir dominios de Firebase y Tigris a `connect-src`/`img-src`) y redactar `docs/guias/INICIO-RAPIDO.md` con la guía de la sección 12 del spec.

- [ ] **Step 4: Run full verification**
      Run: `npm run typecheck && npm run lint && npm test && npm run build`
      Expected: todo PASS, cero dependencias de Supabase en `src/`.

- [ ] **Step 5: Commit**
      `git commit -m "feat: firebase completo, producto de ejemplo y guía de inicio"`

---

### Task 11: Stock y carrito con botones claros

**Files:**

- Modify: `src/contexts/CartContext.tsx`, `src/components/CarritoModal.tsx`, `src/components/Catalogo.tsx`, `src/components/DetalleModal.tsx`
- Test: `src/test/carritoStock.test.tsx`

**Interfaces:**

- Consumes: `Producto.stock`, `estaDisponible(p)` de Task 2, `useCart()`.
- Produces: `addItem(producto, cantidad?)` respeta `stock`; el carrito muestra estado por pieza y nunca permite cantidad > stock.

- [ ] **Step 1: Write the failing tests**
  - `no permite agregar más unidades que el stock` — producto con `stock: 2`, llamar `addItem(p, 5)`, aserción de cantidad `2`.
  - `muestra «Agotado» y deshabilita el CTA` — renderizar tarjeta con `stock: 0`, aserción de texto y de `button disabled`.
  - `el botón principal del carrito es visible y tiene alto contraste` — aserción de clases `bg-oro-400` y `text-vino-950`, y de que no contiene `opacity-0`.

- [ ] **Step 2: Run test to verify it fails**
      Run: `npx vitest run src/test/carritoStock.test.tsx`
      Expected: FAIL.

- [ ] **Step 3: Implementar**
      `CartContext` limitacantidad a `producto.stock` y avisa cuando se alcanza el máximo; `CarritoModal` se rediseña con filas de alto contraste, controles `− / + / eliminar` siempre visibles, etiqueta «Disponible (n)» o «Agotado», resumen fijo con total y CTA grande dorado; `Catalogo.tsx` y `DetalleModal.tsx` deshabilitan pedir/agregar si `stock === 0`.

- [ ] **Step 4: Run verification**
      Run: `npx vitest run src/test/carritoStock.test.tsx && npm run typecheck && npm run lint && npm run build`
      Expected: PASS.

- [ ] **Step 5: Commit**
      `git commit -m "feat: stock y carrito con acciones claras"`

---

## Self-Review

- **Spec coverage:** secciones 1–15 cubiertas: UI y mensajes (Tasks 1–4), Firebase y base de datos (Tasks 5–8), imágenes (Task 9), producto de ejemplo y guía (Task 10), stock y carrito (Task 11), mejoras del panel (Tasks 3–4).
- **Step scan:** cada paso tiene un resultado comprobable; los textos exactos de WhatsApp y los nombres de campos están fijados en el spec/Interfaces.
- **Type consistency:** `MaterialGrupo`, `Ocasion`, `UsuarioApp` y las firmas de repositorios se definen una sola vez y se reutilizan.
- **Review Focus:** los cinco riesgos tienen prueba asignada en Tasks 1, 2, 3/5, 4 y 5 respectivamente.
- **Proportion:** el plan fija decisiones y firmas; los cuerpos de código quedan al implementador.
