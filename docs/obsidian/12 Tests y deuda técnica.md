---
tipo: nota
area: calidad
actualizado: 2026-12-08
tags: [epikas, tests, deuda]
---

# 12 Tests y deuda técnica

## Estado (última corrida completa: 2026-12-08)

- **254 tests OK**, 44 fallos en 10 archivos, todos **preexistentes**.
- Los archivos tocados por el trabajo reciente pasan: `favoritosLocal`, `miSeleccion`, `navegacionTienda`, `carritoStock`, `firestoreComercio`, `firestoreRulesSeguridad`, `cartFirestore`, `cartReducer`.

## Fallos preexistentes conocidos

| Archivo                        | Causa                                                    |
| ------------------------------ | -------------------------------------------------------- |
| `headerActions.test.tsx`       | Busca un enlace "contacta por WhatsApp" que ya no existe |
| `seoFase1.test.ts`             | `/api/sitemap` responde 500 en test                      |
| `catalogoResponsive.test.tsx`  | `useAuth must be used within an AuthProvider`            |
| `tarjetaProducto.test.tsx`     | `useAuth` sin provider (`TextoEditable`)                 |
| `seccionesCoherencia.test.tsx` | `useAuth` sin provider (`TextoEditable`)                 |

No son regresiones: aparecen al renderizar componentes que usan `TextoEditable`/`useAuth` sin montar el provider. No "arreglarlos" metiendo mocks a ciegas sin revisar el diseño del test.

## Suites nuevas del trabajo reciente

- `favoritosLocal.test.tsx`: invitado persiste, unión al iniciar sesión, no resucitar borrados, snapshot tardío no revierte, métricas.
- `miSeleccion.test.tsx`: paneles (stock, agotado, guardados, vacío) y vista (pestañas, `aria-selected`, WhatsApp, stock vivo).
- `navegacionTienda.test.tsx`: corazón del catálogo (regresión 2026-12-08).

## Deuda viva

- Faltan tests de redirecciones `/carrito` y `/favoritos`.
- No hay test del solapamiento móvil (barra vs. CTA) más allá de clases.
- `error`/`loading` de favoritos no se exponen en UI.
- `/mi-seleccion/` con barra final, canonical y scroll al cambiar pestaña.
- Cantidad 0 con stock 0 en el selector.
- Lint global roto por `web-next/` y `mcp-server/`.
- Reglas de Firestore sin deploy automatizado.

## Comandos

Ver [[10 Comandos y verificación]].

## Relacionado

[[13 Bugs y correcciones]] · [[15 Trampas y código heredado]]
