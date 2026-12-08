---
tipo: nota
area: tecnica
actualizado: 2026-12-08
tags: [epikas, arquitectura, stack]
---

# 02 Arquitectura y stack

## Stack

- **React 18 + TypeScript**, SPA con **Vite 6**.
- **Tailwind CSS 4** vía `@tailwindcss/vite`.
- **React Router 7** (`react-router-dom`).
- **Firebase 13**: Auth, Firestore cliente; `firebase-admin` en `api/`.
- **Tigris** (S3 compatible) para imágenes, con URLs firmadas.
- **Vitest 5 + Testing Library** (jsdom), ESLint 10 flat config, Prettier, Husky.
- Iconos propios en `src/components/icons.tsx` (no emojis en UI).

## Entry y providers

```
main.tsx
  └─ ErrorBoundary
      └─ BrowserRouter
          └─ App
              └─ CurrencyProvider
                  └─ AuthProvider
                      └─ CartProvider
                          └─ Routes → AppContent (o AdminPage)
```

- `main.tsx` aplica animaciones antes del primer paint y registra `public/sw.js`.
- `App.tsx` define `AppContent` (tienda) y monta los providers en `App`.
- `AuthContext` expone `user`, `isAdmin`, `signOut`.
- `CartContext` expone carrito + guardados y sincroniza con Firestore si hay sesión.
- `CurrencyContext` expone `moneda`, `tasa`, `convertir`, `formatearPrecioMoneda`.

## Carpetas

| Ruta                        | Contenido                                                   |
| --------------------------- | ----------------------------------------------------------- |
| `src/components/`           | UI de tienda, header/footer, catálogo, ficha, modales       |
| `src/components/seleccion/` | `CarritoPanel`, `FavoritosPanel`                            |
| `src/components/admin/`     | Panel admin por áreas                                       |
| `src/contexts/`             | Auth, Cart, Currency                                        |
| `src/hooks/`                | Productos, favoritos, carrito, secciones, tema, métricas    |
| `src/lib/firestore/`        | Repositorios: productos, favoritos, carrito, config         |
| `src/lib/`                  | Firebase, SEO, moneda/utilidades, métricas, WhatsApp, stock |
| `src/pages/`                | `MiSeleccionPage`, legales, `AdminPage`                     |
| `src/test/`                 | Vitest (jsdom)                                              |
| `api/`                      | Funciones serverless de Vercel                              |
| `scripts/`                  | Seed, subida de ejemplo, assets                             |

## Build (`vite.config.js`)

- `manualChunks`: `vendor` (React + lucide), `firebase`, `chart` (recharts/d3), `motion`, `admin`, `cart` (paneles + `CartContext`), `pages` (legales).
- `sourcemap: true`, `minify: true`.
- Dev server estricto en `0.0.0.0:3000` con HMR en 3000.
- **Ojo:** si borras un componente, revisa `manualChunks`: un entry inexistente rompe el build (pasó con `CarritoModal`).

## PWA y errores

- `public/sw.js` es network-first; no cachea datos de Firestore.
- `ErrorBoundary` envuelve toda la app.
- `React.StrictMode` activo en dev (doble efecto: cuidado con suscripciones y métricas).

## Relacionado

[[03 Rutas y navegación]] · [[04 Datos y Firestore]] · [[19 Mapa de archivos]]
