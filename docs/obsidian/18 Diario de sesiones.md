---
tipo: diario
area: sesiones
actualizado: 2026-12-08
tags: [epikas, diario]
---

# 18 Diario de sesiones

> Apuntes libres, en orden inverso.

## 2026-12-08 · Mejoras al MCP de Epikas

- `editar_site_config` y `editar_portada`: ahora escriben campos planos (no `config_data` anidado), igual que lee la app.
- `leer_metricas_usuario`: autoriza con `ADMIN_UID` del servidor; `uid` es el objetivo (se puede consultar clientes no-admin).
- Validación de argumentos obligatorios con `requerido(campo)`.
- `eliminar_producto`: borra producto + métricas asociadas en batch.
- `listar_productos`: búsqueda por texto (`q`) y filtro `soloActivos` en memoria (sin índice compuesto de Firestore).
- Smoke test actualizado: 41 pruebas (39 lectura/escritura + 2 de validación).
- Commits: `c3c72f3`, `a6fa65a`.
  Una entrada por sesión de trabajo. Para bugs concretos usar [[13 Bugs y correcciones]].

## 2026-12-08 · Rutina de humo del MCP de Epikas

- Añadido `scripts/mcp-smoke-test.mjs`: prueba las 26 tools del endpoint `https://epikas.vercel.app/api/mcp` por JSON-RPC/SSE, verifica en Firestore y Tigris, y limpia lo creado.
- Resultado: 40/40 en modo completo y 23/23 en solo lectura; cero residuos (13 productos, 12 secciones, 2 ventas y 5 métricas al terminar).
- Hallazgos (documentados en [[13 Bugs y correcciones]]): `editar_site_config` escribe una forma que la web no lee; `leer_metricas_usuario` no puede consultar clientes; falta validación de esquema; `eliminar_producto` deja huérfanos; `subir_producto_con_foto` no sube foto; `listar_pedidos` siempre vacío.
- El `mcp-server/` local no compila (23 errores); el endpoint desplegado sí funciona.

## 2026-12-08 · Limpieza y organización del repo

- Eliminados `web-next/` (482 MB de restos de Next.js), `dist/` y `preview.log`.
- Logos originales a `assets/brand/`; `promp.md`/`promp.txt` a `docs/propuestas/`; `TODO.md` a `docs/gestion/`; `MCP_PROMPT.md` a `docs/mcp/`; `Rendimiento-report.md` e informes a `docs/auditorias/`.
- `docs/` reagrupado en `auditorias/`, `guias/`, `marca/`, `propuestas/` y `archivo/`.
- Supabase archivado en `docs/archivo/supabase/` (solo referencia).
- `.qwen/` y `.agents/` destrackeados (siguen en disco) y añadidos a `.gitignore`.
- Eliminado el hook legacy `src/hooks/useFavoritos.ts`.
- Referencias actualizadas en README, AGENTS, docs y este vault.
- Commit: `7224564`.
- Verificación: `typecheck` 0, ESLint sobre `src` 0 errores, 22/22 tests tocados y `build` 0.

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

## 2026-12-08 · Mejoras al MCP de Epikas

- `editar_site_config` y `editar_portada`: ahora escriben campos planos (no `config_data` anidado), igual que lee la app.
- `leer_metricas_usuario`: autoriza con `ADMIN_UID` del servidor; `uid` es el objetivo (se puede consultar clientes no-admin).
- Validación de argumentos obligatorios con `requerido(campo)`.
- `eliminar_producto`: borra producto + métricas asociadas en batch.
- `listar_productos`: búsqueda por texto (`q`) y filtro `soloActivos` en memoria (sin índice compuesto de Firestore).
- Smoke test actualizado: 41 pruebas (39 lectura/escritura + 2 de validación).
- Commits: `c3c72f3`, `a6fa65a`.

## 2026-12-08 · MCP: métricas huérfanas y listar_top_ventas

- `listar_top_ventas`: ahora devuelve `existe`, `nombre` y `categoria` (`null` si el producto ya no existe), evitando mostrar `nombre = id` para métricas huérfanas.
- Nueva tool `limpiar_metricas_huerfanas`: borra métricas de productos que ya no existen en la colección `productos`.
- Smoke test extendido: 43 pruebas (añadidas prueba de huérfanas en top_ventas y prueba de limpieza).
- Commits: `1ee6549`.
