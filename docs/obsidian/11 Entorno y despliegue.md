---
tipo: nota
area: operacion
actualizado: 2026-12-08
tags: [epikas, entorno, deploy, vercel]
---

# 11 Entorno y despliegue

## Variables

Copia `.env.example` a `.env`. Sin `VITE_FIREBASE_*`, `src/lib/firebase.ts` usa una config demo: la UI monta pero no hay datos remotos.

Públicas (van al bundle):

- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
- `VITE_SITE_URL`

Solo servidor/Vercel (nunca con `VITE_`):

- `FIREBASE_SERVICE_ACCOUNT_JSON` o `FIREBASE_SERVICE_ACCOUNT_B64`
- `TIGRIS_*` (bucket, endpoint, credenciales)
- `AWS_*` si aplica
- `IMAGEN_EJEMPLO_URL`

## Tigris

El bucket necesita CORS y política S3 para subir/borrar fotos. Ver `docs/guias/VERCEL-ENV.md`.

## Vercel

- `vercel.json` reescribe todo lo que no es `/api/` a `index.html`; `/sitemap.xml` → `/api/sitemap`.
- CSP definido en `vercel.json`.
- Deploy automático en push a `master` (producción) y `test` (preview) vía Vercel CLI.

## GitHub Actions

- `ci.yml`: PRs a `test`/`master`.
- `deploy.yml`: usa Vercel CLI 66.2.0.
- Los workflows aún inyectan secrets `VITE_SUPABASE_*` obsoletos.

## Firebase

- Plan Spark (gratis, sin tarjeta).
- Reglas: `firestore.rules`; **sin `firebase.json`**, así que se despliegan a mano.
- Guías: `docs/guias/CONFIGURACION-FIREBASE.md`, `docs/guias/INICIO-RAPIDO.md`.

## Servicio MCP

`api/mcp.ts` y `mcp-server/` exponen herramientas sobre Firestore/Tigris. El parse error de `mcp-server/src/index.ts:410` es preexistente y afecta al lint global.

## Relacionado

[[10 Comandos y verificación]] · [[04 Datos y Firestore]]
