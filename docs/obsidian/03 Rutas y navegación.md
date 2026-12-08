---
tipo: nota
area: navegacion
actualizado: 2026-12-08
tags: [epikas, rutas, navegacion]
---

# 03 Rutas y navegación

## Tabla de rutas (`App.tsx`)

| Ruta                       | Render                                                 |
| -------------------------- | ------------------------------------------------------ |
| `/`                        | `AppContent` → home dinámica                           |
| `/producto/:slug`          | ficha/modal heredado                                   |
| `/catalogo`                | `CatalogoPage conChrome={false}`                       |
| `/catalogo/:slug`          | `ProductoPage conChrome={false}`                       |
| `/mi-seleccion`            | vista fusionada, pestaña por `?tab=favoritos\|carrito` |
| `/carrito`                 | redirige a `/mi-seleccion?tab=carrito`                 |
| `/favoritos`               | redirige a `/mi-seleccion?tab=favoritos`               |
| `/admin/*`                 | `AdminPage` (lazy + Suspense)                          |
| `/privacidad`, `/terminos` | `AppContent` con modal legal                           |
| `*`                        | redirige a `/`                                         |

## Cómo decide `AppContent`

Orden de ramas:

1. `enMiSeleccion` → `MiSeleccionPage`.
2. `slugCatalogo || slugRuta` → `ProductoPage`.
3. `esRutaCatalogo` → `CatalogoPage`.
4. Si no, home (`EpikasDynamicPage`).

`pestanaSeleccion` se deriva de `URLSearchParams(location.search).get("tab") === "favoritos"`; cualquier otro valor cae en carrito.

## Header fijo

`Header` es `fixed inset-x-0 top-0 z-50` con alturas `h-16` (móvil), `sm:h-20`, `lg:h-[5.5rem]`.

Consecuencia: toda página que no sea home debe reservar esa altura.

- `CatalogoPage` con `conChrome=false`: `pt-16 sm:pt-20 lg:pt-[5.5rem]`.
- `MiSeleccionPage`: `pt-24 sm:pt-28 lg:pt-32` (header + aire).
- `ProductoPage`: revisar su propio padding si se toca.

## Detalles de navegación

- `useEffect` hace `scrollTo(0,0)` al cambiar `pathname` o `search`. Cambiar de pestaña en `/mi-seleccion` vuelve arriba; es intencional por ahora.
- El header abre siempre `/mi-seleccion` mediante `handleFavoritosClick`/`handleCarritoClick`; ya no exige sesión.
- Pie (`Footer`) **solo** en la landing (`location.pathname === "/"`).
- Burbuja de WhatsApp fija en toda la tienda (`fixed bottom-20 right-4 z-40`); en móvil convive con la barra inferior de `/mi-seleccion` (la sección deja `pb-40`).

## Deuda conocida

- `/mi-seleccion/` con barra final cae en home (comparación estricta de `pathname`).
- `aplicarMetaRuta` usa `metaPath` por defecto `/`: la canonical de `/mi-seleccion` apunta a la home.
- Faltan tests de las redirecciones `/carrito` y `/favoritos`.

## Relacionado

[[09 SEO, analítica y moneda]] · [[12 Tests y deuda técnica]]
