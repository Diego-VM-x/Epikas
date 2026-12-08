# Configuración de Firebase y Tigris (gratis, sin tarjeta)

Guía para crear la base de datos y dejar la web funcionando con Firebase Spark + Tigris. **No hace falta ninguna tarjeta de crédito** y el coste es $0/mes mientras se respeten los límites indicados.

---

## 1. Crear el proyecto en Firebase

1. Entra a <https://console.firebase.google.com/> con tu cuenta de Google.
2. **Agregar proyecto** → nombre: `epikas-atelier` → desactiva Google Analytics (opcional) → **Crear proyecto**.
3. El plan **Spark** es el que viene por defecto. **No lo cambies a Blaze**.

## 2. Activar la autenticación

1. En el menú lateral: **Compilación → Authentication** → **Comenzar**.
2. Pestaña **Sign-in method**:
   - Habilita **Correo electrónico/Contraseña**.
   - Habilita **Google** y elige un correo de soporte.
3. Pestaña **Dominios autorizados**: agrega `localhost` y `epikas.vercel.app` (y tu dominio propio si lo tienes).
4. En **Usuarios**, crea manualmente estos dos correos con contraseña:
   - `mjsdiegoverde@gmail.com`
   - `scmontesnorelys@gmail.com`

> No se migran los usuarios antiguos de Supabase: se empieza desde cero. Si alguien intenta entrar con una cuenta vieja, debe registrarse de nuevo.

## 3. Crear la base de datos Firestore

1. **Compilación → Firestore Database** → **Crear base de datos**.
2. Modo: **Producción**. Ubicación: la más cercana (por ejemplo `us-central1`).
3. Pestaña **Reglas**: borra todo y pega el contenido de `firestore.rules` de este repositorio. **Publicar**.
4. Pestaña **Datos**: crea la colección `perfiles` y un documento por cada correo admin:
   - ID del documento = el **UID** que aparece en Authentication → Usuarios.
   - Campos:
     - `email` (string) = `mjsdiegoverde@gmail.com`
     - `role` (string) = `admin`
     - `creadoEn` (timestamp) = fecha actual

> El campo `role` **no se puede cambiar desde la web**. Solo se edita aquí, en la consola.

### Estructura de datos que usa la app

| Colección / documento                | Lectura       | Escritura          |
| ------------------------------------ | ------------- | ------------------ |
| `productos/{id}`                     | Pública       | Solo admin         |
| `site_config/main`                   | Pública       | Solo admin         |
| `portada_config/main`                | Pública       | Solo admin         |
| `page_sections/{id}`                 | Pública       | Solo admin         |
| `perfiles/{uid}`                     | Solo el dueño | Solo desde consola |
| `favoritos/{uid}/items/{productoId}` | Solo el dueño | Solo el dueño      |
| `carrito/{uid}/items/{productoId}`   | Solo el dueño | Solo el dueño      |

## 4. Obtener las claves del frontend

1. **Configuración del proyecto** (ícono de engranaje) → **Configuración general**.
2. En **Tus aplicaciones**, crea una app web (ícono `</>`). No hace falta Firebase Hosting.
3. Copia el objeto `firebaseConfig` y coloca cada valor en tu `.env`:
   - `apiKey` → `VITE_FIREBASE_API_KEY`
   - `authDomain` → `VITE_FIREBASE_AUTH_DOMAIN`
   - `projectId` → `VITE_FIREBASE_PROJECT_ID`
   - `storageBucket` → `VITE_FIREBASE_STORAGE_BUCKET`
   - `messagingSenderId` → `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `appId` → `VITE_FIREBASE_APP_ID`

Estas claves son públicas por diseño. **La service account nunca va en `VITE_*`**.

## 5. Crear el almacén de imágenes en Tigris

1. Regístrate en <https://console.tigrisdata.com/> (plan gratuito, **no pide tarjeta**).
2. Crea un bucket llamado `epikas-catalogo` (Standard).
3. En **Access Keys**, crea una clave y guarda el `Access Key ID` y el `Secret Access Key`.
4. Habilita el acceso público al bucket y copia la URL pública base (`https://...t3.storage.dev`).
5. Configura CORS en el bucket para permitir `PUT` desde `https://epikas.vercel.app` (y `http://localhost:3000` en desarrollo). Sin esta regla, el navegador bloqueará la subida aunque la URL firmada sea válida. El CSP de `vercel.json` ya incluye `https://t3.storage.dev`.
6. Completa en `.env`: `TIGRIS_ENDPOINT`, `TIGRIS_BUCKET`, `TIGRIS_ACCESS_KEY_ID`, `TIGRIS_SECRET_ACCESS_KEY`, `TIGRIS_PUBLIC_BASE_URL`.

Límites gratis Tigris: **5 GB** de storage, **10.000** peticiones de escritura y **100.000** de lectura al mes, egress $0. Con 9–50 fotos en WebP estás muy por debajo.

## 6. Service account para la función de subida

1. En Firebase: **Configuración del proyecto → Cuentas de servicio**.
2. Genera una nueva clave privada (JSON) y guárdala en un lugar seguro.
3. En Vercel, crea la variable `FIREBASE_SERVICE_ACCOUNT_JSON` con el JSON **en una sola línea**.
4. También crea en Vercel todas las variables `VITE_*` de los pasos 4 y 5.

## 7. Producto de ejemplo

La web ya no usa Supabase: todos los dominios (auth, productos, favoritos, carrito, configuración y secciones) usan Firebase. Para crear la pieza de demostración:

```bash
node --env-file=.env scripts/subir-imagen-ejemplo.mjs
# copia la URL que imprime en IMAGEN_EJEMPLO_URL de .env
node --env-file=.env scripts/seed-firestore.mjs
```

Esto crea **una sola pieza**, sin migrar el catálogo antiguo.

El seed crea **una sola pieza** («Rosario Luz de María») con `stock: 6`, `materialGrupo: "oro-18k"` y `ocasion: ["devocion"]`. No migra los productos antiguos.

## 9. Gestión de imágenes desde la web

El panel de administración tiene la pestaña **Imágenes**:

- **Subir imagen**: selecciona un JPG/PNG/WebP de hasta 5 MB. Se guarda en Tigris mediante la función `/api/sign-upload`.
- **Listar**: muestra todas las fotos del bucket con miniatura, tamaño y fecha.
- **Copiar URL**: la URL pública se copia al portapapeles para pegarla en un producto o en el banner del inicio.
- **Eliminar**: borra el objeto de Tigris mediante `/api/images` (solo administradores).
- **Banner del inicio**: en _Secciones → Portada_, pega la URL copiada en el campo **Imagen de fondo del inicio** (`banner_url`) para cambiar el fondo del hero.

Ambas funciones verifican el token de Firebase y el rol `admin` en `perfiles/{uid}`. Un usuario normal no puede subir ni borrar imágenes.

## 10. Verificación

- [ ] Entrar con `mjsdiegoverde@gmail.com` y ver el botón **Panel**.
- [ ] Crear una pieza desde el panel con foto; comprobar que aparece en el catálogo.
- [ ] Poner `stock: 0` y comprobar que muestra **Agotado** y deshabilita la compra.
- [ ] Agregar al carrito y enviar el pedido por WhatsApp; revisar que el número es `+58 424 530 7377`.
- [ ] Probar los filtros de material y ocasión.
- [ ] `npm run typecheck && npm run lint && npm test && npm run build` en verde.

## 11. Límites y avisos

- Firestore Spark: **1 GiB**, **50.000 lecturas/día**, **20.000 escrituras/día**. Si se supera una cuota, el producto se apaga hasta fin de mes.
- Firebase Auth: **50.000 usuarios activos/mes** sin coste.
- Cloud Functions y Firebase Storage **no están en Spark**; por eso las imágenes van en Tigris y la firma de subidas en una función de Vercel.
- Supabase Free se pausa tras 7 días de inactividad; **Firebase Spark no se pausa por inactividad**.
