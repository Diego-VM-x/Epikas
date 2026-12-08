---
tipo: registro
area: decisiones
actualizado: 2026-12-08
tags: [epikas, decisiones, adr]
---

# 14 Decisiones

> Decisiones con contexto y coste. Formato ligero de ADR.

## 2026-12-08 · Limpieza agresiva del repo

- **Decisión:** borrar `web-next/`, `dist/` y logs; archivar Supabase; destrackear `.qwen/` y `.agents/`; reagrupar `docs/`.
- **Por qué:** el repo arrastraba 482 MB de restos y 349 archivos de skills duplicadas; los docs estaban dispersos.
- **Coste:** `.qwen/` y `.agents/` dejan de estar versionados; los SQL de Supabase solo quedan como referencia.

## 2026-12-08 · El vault vive en el repo

- **Decisión:** `docs/obsidian/`, versionado, con `AGENTS.md` apuntando al índice.
- **Por qué:** el usuario no lo abrirá en Obsidian; es la primera lectura del agente y debe viajar con el código.
- **Coste:** duplica algo de `AGENTS.md` y hay que mantenerlo.

## 2026-12-08 · Pie solo en la landing

- **Decisión:** `Footer` condicionado a `/`.
- **Por qué:** pedido explícito; catálogo, ficha y selección cierran con su contenido.
- **Coste:** el usuario pierde navegación de pie fuera de la home.

## 2026-12-07 · Favoritos local-first

- **Decisión:** localStorage como fuente inmediata; Firestore como respaldo.
- **Por qué:** Firestore-only fallaba sin sesión o sin reglas desplegadas.
- **Coste:** dos fuentes que reconciliar; requiere lógica de pendientes.

## 2026-12-07 · Mantener `useFavoritosSupabase.ts`

- **Decisión:** conservar el nombre aunque ya no use Supabase.
- **Por qué:** tests y `AGENTS.md` asumen el sufijo histórico; renombrar no aporta.
- **Coste:** nombre engañoso.

## 2026-12-07 · Vista fusionada `/mi-seleccion`

- **Decisión:** una sola página con pestañas; `/carrito` y `/favoritos` redirigen.
- **Por qué:** pedido del usuario; evita modales flotantes y duplicación.
- **Coste:** una ruta más y estado en query string.

## 2026-12-07 · Trabajar sobre `master`

- **Decisión:** commits directos a `master` (aprobado).
- **Coste:** cada push despliega.

## 2026-12-07 · Eliminar `BotonCarrito.tsx`

- **Decisión:** borrarlo (importaba `CarritoModal`, ya eliminado, y nadie lo montaba).
- **Coste:** se pierde un botón flotante que no estaba en uso.

## 2026-12-07 · Cambiar `manualChunks` `cart`

- **Decisión:** el chunk apunta a los paneles nuevos + `CartContext`.
- **Por qué:** `CarritoModal` ya no existe y el build rompía.
- **Coste:** solo cambia el troceado del bundle.

## 2026-12-07 · No usar Supabase

- **Decisión:** Firebase Auth/Firestore + Tigris.
- **Por qué:** migración ya hecha; Supabase queda como resto.

## Base USD

- **Decisión:** precios en USD; Bs solo visualización.
- **Coste:** depende de una API externa de tasa; hay fallback.

## Plantilla

Usar [[99 Plantillas/Decisión]].
