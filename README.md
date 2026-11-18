# Epikas · Bisutería Católica

Catálogo web de bisutería católica artesanal (rosarios, medallas, collares, anillos y pulseras) con panel de administración, autenticación de usuarios, favoritos por usuario y pedido por WhatsApp.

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
- **Supabase** (base de datos, autenticación y Row Level Security)
- **React Router** (rutas públicas)
- **Vitest** + **ESLint** + **Prettier** + **Husky**

## 📦 Requisitos previos

- **Node.js 20 o superior** (ver `.nvmrc`)
- **npm 9 o superior**
- **Cuenta de Supabase** (gratuita en [supabase.com](https://supabase.com))

## 🚀 Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/Diego-VM-x/Epikas.git
cd Epikas

# 2. Instalar dependencias
npm ci

# 3. Configurar variables de entorno
cp .env.example .env
# Edita .env con VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY y VITE_SITE_URL

# 4. Base de datos
#    Ejecuta supabase/schema.sql en el SQL Editor de Supabase.
#    Si solo necesitas las tablas de configuración, ejecuta también
#    supabase/schema_site_config.sql (ambos son idempotentes).

# 5. Iniciar servidor de desarrollo
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`.

> ⚠️ La **anon key** es pública por diseño, pero la **service_role key** nunca debe aparecer en el frontend ni en `.env`. Si algún `client_secret` de Google llegó a subirse a un repositorio, **rótalo en Google Cloud Console** antes de seguir.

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

El rol **ya no se define por emails hardcodeados en el frontend**. En la tabla `perfiles` de Supabase hay una columna `role` (`user` | `admin`) que es inmutable desde el cliente:

```sql
-- Ver admins
SELECT email, role FROM public.perfiles WHERE role = 'admin';

-- Promover a un usuario (ejecutar en el SQL Editor de Supabase)
UPDATE public.perfiles SET role = 'admin' WHERE email = 'usuario@ejemplo.com';
```

`supabase/schema.sql` crea la columna, migra los correos anteriores a `admin`, define `public.is_admin()` y añade un trigger que impide cambiar `email`/`role` desde la app. Todas las políticas RLS usan ese helper.

## 🌐 Rutas públicas

| Ruta              | Contenido                      |
| ----------------- | ------------------------------ |
| `/`               | Catálogo y secciones del sitio |
| `/producto/:slug` | Ficha de producto indexable    |
| `/privacidad`     | Política de Privacidad         |
| `/terminos`       | Términos y Condiciones         |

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
├── supabase/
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
    │   ├── supabase.ts        # Cliente Supabase (env vars)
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
2. Agregar las variables de entorno `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_SITE_URL`
3. Agregar los secrets de GitHub `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` y las mismas `VITE_*`
4. Deploy automático en push a `master` (producción) y `test` (preview) mediante la Vercel CLI oficial

> Si cambias el dominio, recuerda registrarlo también en Plausible para no perder analítica.

## 📄 Licencia

Privado · Todos los derechos reservados.
