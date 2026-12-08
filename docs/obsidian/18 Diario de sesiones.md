---
tipo: diario
area: sesiones
actualizado: 2026-12-08
tags: [epikas, diario]
---

# 18 Diario de sesiones

> Apuntes libres, en orden inverso. Una entrada por sesión de trabajo. Para bugs concretos usar [[13 Bugs y correcciones]].

## 2026-12-08 · Base de conocimiento + fixes del catálogo y layout

- Se creó este vault (`docs/obsidian/`) como primera lectura del proyecto.
- Corregido el corazón del catálogo: `CatalogoPage` pasaba un no-op; ahora recibe los props reales de `App.tsx`. Tests de regresión en `navegacionTienda.test.tsx`.
- `/mi-seleccion` reserva la altura del header fijo (`pt-24 sm:pt-28 lg:pt-32`).
- El pie solo se renderiza en la landing.
- Commits publicados: `bfff0cf`.
- Verificación: typecheck 0, ESLint dirigido 0 errores, 22/22 tests tocados, build 0.

## 2026-12-07 · Favoritos local-first y vista fusionada

- Diagnóstico: favoritos dependía solo de Firestore; sin sesión/reglas no guardaba.
- Implementado local-first con pendientes y unión invitado→cuenta.
- Creados `CarritoPanel` y `FavoritosPanel`; eliminados `CarritoModal`, `FavoritosModal`, `BotonCarrito`.
- Nueva `/mi-seleccion` con pestañas Chrome (PC) y barra inferior (móvil).
- Revisión final: 1 crítico + 4 importantes corregidos con TDD.
- Commits: `e69815e`, `ada9bc7`, `391c2a6`, `c18ee79`, `829969a`.
- Suite completa: 254 OK, 44 fallos preexistentes.

## Plantilla

Usar [[99 Plantillas/Sesión]].
