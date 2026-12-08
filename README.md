# Epikas · Bisutería Católica

Catálogo web de bisutería católica artesanal (rosarios, medallas, collares, anillos y pulseras) con panel de administración, autenticación de usuarios, favoritos por usuario y pedido por WhatsApp.

> **Backend actual (2026):** Firebase Auth + Cloud Firestore (plan Spark, gratis y sin tarjeta) e imágenes en Tigris (5 GB gratis, sin tarjeta). Supabase ya no se usa.
> Guías: `docs/guias/CONFIGURACION-FIREBASE.md` (crear base de datos y bucket) y `docs/guias/INICIO-RAPIDO.md` (uso del panel). ADN de marca: `docs/marca/ADN-de-marca.md`.

> **Repositorio:** [github.com/Diego-VM-x/Epikas](https://github.com/Diego-VM-x/Epikas)

## ✨ Características

- **Catálogo** con filtros por categoría, búsqueda y ordenamiento
- **Rutas indexables** por producto (`/producto/:slug`), privacidad y términos
- **Modal de detalle** con galería y enlace directo a WhatsApp
- **Autenticación de usuarios** con Supabase Auth (registro, login, logout, Google)
- **Favoritos por usuario** guardados en Supabase, accesibles desde cualquier dispositivo
- **Panel de administración** con CRUD de productos y editor de tema/secciones
- **PWA** instalable en dispositivos móviles
- **SEO** con Schema.org (`@graph`), Open Graph, sitemap y robots.txt
- **Diseño responsivo** con Tailwind CSS v4

## 🛠️ Stack tecnológico

- **React 18** + **TypeScript**
- **Vite 6** (build y dev server)
- **Tailwind CSS 4** (estilos)
- **Firebase Auth + Firestore** (autenticación, base de datos y reglas de seguridad)
- **Tigris** (object storage para las imágenes del catálogo)
- **React Router** (rutas públicas)
- **Vitest** + **ESLint** + **Prettier** + **Husky**

## 📦 Requisitos previos

- **Node.js 20 o superior** (ver `.nvmrc`)
- **npm 9 o superior**
- **Cuenta de Firebase** (plan Spark gratis) y **cuenta de Tigris** (plan gratuito) — ver `docs/guias/CONFIGURACION-FIREBASE.md`

## 🚀 Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/Diego-VM-x/Epikas.git
cd Epikas

# 2. Instalar dependencias
npm ci

# 3. Configurar variables de entorno
cp .env.example .env
# Completa VITE_FIREBASE_* y TIGRIS_* según docs/guias/CONFIGURACION-FIREBASE.md

# 4. Iniciar servidor de desarrollo
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`.

> ⚠️ Las claves del frontend (`VITE_FIREBASE_*`) son públicas por diseño. La **service account** de Firebase (`FIREBASE_SERVICE_ACCOUNT_JSON`) y las claves de Tigris solo deben existir en Vercel, nunca en el frontend.

## 📜 Scripts disponibles

| Comando             | Descripción                                    |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Servidor de desarrollo con HMR                 |
| `npm run build`     | Build de producción en `dist/`                 |
| `npm run typecheck` | Verificación de TypeScript                     |
| `npm test`          | Tests unitarios (Vitest)                       |
| `npm run lint`      | ESLint sobre todo el proyecto                  |
| `npm run lint:fix`  | ESLint con autofix                             |
| `npm run format`    | Prettier sobre todo el proyecto                |
| `npm run assets`    | Regenera `og-image.png` y `logo.png` desde SVG |

El hook de pre-commit ejecuta `lint-staged` (ESLint + Prettier en los archivos modificados).

## 🔐 Acceso de administrador

El rol se guarda en el documento `perfiles/{uid}` de Firestore (`role: "user" | "admin"`) y las reglas de `firestore.rules` impiden que un cliente lo modifique. Los administradores son:

- `mjsdiegoverde@gmail.com`
- `scmontesnorelys@gmail.com`

Para dar de alta a un admin: crea el usuario en Firebase Authentication y añade su UID como documento en `perfiles` con `role: "admin"`. Ver `docs/guias/CONFIGURACION-FIREBASE.md`, paso 3.

El panel está disponible en **`/admin`** y también como modal desde el header. La ruta comprueba la sesión y el rol; sin sesión muestra el acceso, y con una cuenta normal explica que falta el rol.

## 🌐 Rutas públicas

| Ruta              | Contenido                         |
| ----------------- | --------------------------------- |
| `/`               | Catálogo y secciones del sitio    |
| `/catalogo`       | Catálogo con filtros y ordenación |
| `/catalogo/:slug` | Ficha de producto indexable       |
| `/producto/:slug` | Ruta heredada que abre el modal   |
| `/admin`          | Panel de administración (privado) |
| `/privacidad`     | Política de Privacidad            |
| `/terminos`       | Términos y Condiciones            |

Mientras Firestore no tenga piezas publicadas, la web muestra 6 piezas de demostración
(`src/data/products/*.json`, todas con `esEjemplo: true`). Para borrarlas, elimina esos
archivos y despliega; la lista exacta está en `docs/auditorias/qa-final.md`.

El dominio canónico por defecto es `https://epikas.vercel.app`. cámbialo con `VITE_SITE_URL` y actualiza `index.html`, `sitemap.xml`, `robots.txt` y Plausible (`data-domain`) al usar un dominio propio.

## 🏗️ Estructura del proyecto

```
.
├── index.html                 # Entry point + SEO estático
├── package.json               # Dependencias, scripts, engines y lint-staged
├── eslint.config.js           # Configuración ESLint (flat config)
├── .prettierrc.json           # Configuración Prettier
├── .env.example               # Plantilla de variables de entorno
├── scripts/generate-assets.mjs# Generación de OG image y logo
├── firestore.rules             # Reglas de seguridad de Firestore
├── scripts/                    # Subida de imagen de ejemplo y seed
│   ├── schema.sql             # Esquema + RLS + roles
│   └── schema_site_config.sql # Tablas de configuración del sitio
├── public/
│   ├── og-image.png / logo.png# Assets sociales y PWA
│   ├── manifest.json
│   ├── robots.txt
│   ├── sitemap.xml
│   └── sw.js                  # Service worker (network-first)
└── src/
    ├── lib/
    │   ├── config.ts          # SITE_URL, SITE_NAME, WhatsApp
    │   ├── firebase.ts        # Cliente Firebase (env vars)
    │   ├── firestore/         # Repositorios de productos, favoritos, carrito y config
    │   └── utils.ts           # Ordenamiento y generación de slug
    ├── components/
    │   ├── PageMeta.tsx       # title/description/canonical por ruta
    │   ├── SchemaMarkup.tsx   # JSON-LD único con @graph
    │   └── ErrorBoundary.tsx  # Captura de errores de render
    └── ...
```

## 🌐 Despliegue

### Vercel

1. Conectar el repositorio en [vercel.com](https://vercel.com)
2. Agregar las variables `VITE_FIREBASE_*`, `TIGRIS_*`, `FIREBASE_SERVICE_ACCOUNT_JSON` e `IMAGEN_EJEMPLO_URL` (ver `.env.example`)
3. Agregar los secrets de GitHub `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` y las mismas `VITE_*`
4. Deploy automático en push a `master` (producción) y `test` (preview) mediante la Vercel CLI oficial

> Si cambias el dominio, recuerda registrarlo también en Plausible para no perder analítica.

## 📄 Licencia

Privado · Todos los derechos reservados.
