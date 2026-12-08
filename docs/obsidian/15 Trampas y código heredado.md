---
tipo: nota
area: riesgos
actualizado: 2026-12-08
tags: [epikas, trampas, legado]
---

# 15 Trampas y código heredado

## `web-next/` no es la app

Restos de una migración a Next.js revertida: solo `.next`, `node_modules`, `.env.local`. No trabajar ahí ni crear rutas Next. Además rompe `npm run lint` con miles de errores de `web-next/.next/build/chunks/*`.

## Supabase retirado

- `supabase/*.sql` son restos.
- `src/hooks/useFavoritos.ts` era un hook legacy (clave `epikas-favoritos-v1`); **se eliminó** en la limpieza del 2026-12-08.
- `VITE_BACKEND`, `VITE_USE_FIREBASE_*` en `src/lib/env.ts` solo se usan en tests.
- Los workflows inyectan secrets `VITE_SUPABASE_*` obsoletos.

## Sufijos históricos

- `useFavoritosSupabase` y `useCartSupabase` **ya usan Firestore**.
- `ProductoPage`/`ProductoModal` pueden convivir; revisar antes de borrar.

## i18n sin montar

`src/i18n/` y `LanguageToggle.tsx` existen, pero el provider no está montado: la UI no está traducida al inglés.

## `docs/propuestas/promp.md` y la propuesta de rediseño

`docs/propuestas/promp.md` y `docs/propuestas/propuesta-rediseno-seo-cro-2026-11-30.md` contradicen la identidad implementada (niegan lo devocional/lujo/metales preciosos). Son **propuesta**, no requisitos. No inventar materiales, precios ni testimonios.

## Assets generados

`public/og-image.*` y `public/logo.*` se regeneran con `npm run assets`. No editar PNG a mano.

## Service worker

`public/sw.js` es network-first. Si un cambio no aparece en producción, revisar caché del SW.

## Build y chunks

`vite.config.js` lista entradas explícitas en `manualChunks`. Borrar un archivo listado rompe el build hasta actualizar el chunk.

## Skills de agentes destrackeadas

`.qwen/` y `.agents/` contienen skills duplicadas de herramientas de agentes. Se sacaron de git (`git rm --cached`) y se añadieron a `.gitignore`; siguen en disco.

## Rutas con barra final

Las comparaciones de `pathname` son estrictas (`=== "/mi-seleccion"`, `=== "/catalogo"`). `/mi-seleccion/` cae en la home.

## Firestore y `undefined`

Cualquier objeto con claves `undefined` lanza al escribir. Limpiar antes (ver `limpiarParaFirestore`).

## Reglas no desplegadas

No hay `firebase.json`. Favoritos y carrito funcionan en local, pero el sync entre dispositivos y las métricas requieren reglas desplegadas.

## Lint global

`npm run lint` no es una señal fiable. Usar ESLint dirigido. Hay un parse error preexistente en `mcp-server/src/index.ts:410`.

## Relacionado

[[12 Tests y deuda técnica]] · [[11 Entorno y despliegue]]
