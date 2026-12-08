---
tipo: nota
area: operacion
actualizado: 2026-12-08
tags: [epikas, comandos, verificacion]
---

# 10 Comandos y verificación

Node >= 20 (`.nvmrc`). Instalar con `npm ci`.

| Comando                                      | Uso                                                        |
| -------------------------------------------- | ---------------------------------------------------------- |
| `npm run dev`                                | Dev server en `http://localhost:3000` (estricto, HMR 3000) |
| `npm run typecheck`                          | `tsc --noEmit` (incluye `src` y `api`)                     |
| `npm run lint`                               | ESLint global (puede fallar por `mcp-server/src/index.ts`) |
| `npm run mcp:smoke`                          | Prueba de solo lectura del MCP desplegado                  |
| `npm run mcp:smoke:full`                     | Prueba completa del MCP con escrituras y limpieza          |
| `npm run lint:fix`                           | ESLint con autofix                                         |
| `npm test`                                   | Vitest, una pasada                                         |
| `npx vitest run src/test/<archivo>.test.tsx` | Un archivo                                                 |
| `npm run build`                              | Build de producción en `dist/`                             |
| `npm run assets`                             | Regenera `og-image.png` y `logo.png`                       |
| `npm run format` / `format:check`            | Prettier                                                   |

## Orden de verificación del repo

```
typecheck → lint dirigido → test dirigido → build
```

El hook de pre-commit ejecuta `npx lint-staged` (ESLint + Prettier en modificados). Si el lint global está roto, usar `--no-verify` y lint dirigido.

## Lint dirigido (recomendado)

```powershell
npx eslint src/App.tsx src/pages/MiSeleccionPage.tsx <archivos tocados>
```

`npm run lint` puede fallar por un parse error preexistente en `mcp-server/src/index.ts`. `web-next/` ya se eliminó. No es del código de la app: usa ESLint dirigido.

## Seed y assets (necesitan `.env`)

```powershell
node --env-file=.env scripts/subir-imagen-ejemplo.mjs
node --env-file=.env scripts/seed-firestore.mjs
```

## Tests

Vitest con jsdom, `src/test/setup.ts`, timeout 20 s. Ver [[12 Tests y deuda técnica]] para el estado real.

## Git

- Trabajo sobre `master` (aprobado por el usuario); push publica en Vercel.
- Commits y textos en español.
- Los comandos git se lanzan por separado en PowerShell.

## Relacionado

[[11 Entorno y despliegue]] · [[12 Tests y deuda técnica]]
