# Progreso — Rediseño del panel de administración + MCP (Epikas)

**Fecha de inicio:** 2026-12-05  
**Enfoque:** Opción A — admin desde 0 (diseño blanco) + servidor MCP en el mismo repo.

## Fase 1: Panel de administración (COMPLETADA)

- [x] `src/components/admin/` completo (layout, vistas Landing/Catálogo/Configuración, componentes base, hooks)
- [x] `src/components/admin/AdminApp.tsx` con routing interno por dominio
- [x] `src/pages/AdminPage.tsx` renderiza `AdminApp`
- [x] Eliminar `AdminPanel.tsx` viejo y tests obsoletos
- [x] `src/App.tsx` + `vite.config.js` actualizados
- [x] typecheck → OK (0 errores)
- [x] test → 271 tests pasando
- [x] build → dist/ generado exitosamente
- [x] 2 commits sin push en rama `test` (568e569, 2901e62)

## Fase 2: Métricas de tienda (para el MCP) — EN CURSO

- [x] `src/lib/metricas.ts` — colección `metricas` en Firestore, increment atómico de vistas/clicks/favoritos
- [x] `src/hooks/useMetricas.ts` — hook para leer métricas
- [x] `ProductoPage.tsx` — registra vista al montar ficha de producto
- [x] `Catalogo.tsx` — registra clic al ir a ficha y al agregar al carrito
- [ ] typecheck → pendiente (hecho, OK)
- [ ] test → en ejecución (background)
- [ ] build → pendiente
- [x] Commit métricas sin push

## Fase 3: Servidor MCP (mismo repo, carpeta `mcp-server/`)

- [ ] `mcp-server/package.json` con @modelcontextprotocol/sdk, firebase-admin, dotenv
- [ ] `mcp-server/index.ts` — servidor MCP (transporte stdio + opcional HTTP/SSE)
- [ ] Inicializar Firebase Admin con FIREBASE_SERVICE_ACCOUNT_JSON
- [ ] Herramientas de lectura: listar productos, obtener producto, secciones landing, portada, imágenes Tigris, métricas, top productos, resumen tienda
- [ ] Herramientas de escritura: crear/editar/eliminar producto, editar portada, editar sección, subir imagen
- [ ] Verificación de rol admin en cada tool de escritura
- [ ] Documentar configuración de cliente MCP (Gemini Android, navegador, Antigravity, OpenCode)
- [ ] Commit MCP sin push

## Clientes objetivo del MCP

- App Gemini de Android
- Navegador web
- Antigravity
- OpenCode
