# Progreso — Rediseño del panel de administración (Epikas)

**Fecha de inicio:** 2026-12-05  
**Enfoque:** Opción A — reescribir `AdminPanel.tsx` desde 0 como app de admin dedicada en `/admin`, diseño blanco, organizada por dominio (Landing / Catálogo / Configuración / Imágenes), con preview y superficie para MCP.

## Estado general

- [x] Design doc aprobado por el usuario
- [x] Explorar archivos actuales del admin y libs de Firestore
- [x] Crear carpeta `src/components/admin/` con componentes base
- [x] Crear hooks `useAdminAuth` y `useAdminActions`
- [x] Vista: Landing (PortadaEditor, ColeccionesEditor, NosotrosEditor, SacramentosEditor, OrdenSecciones, LandingIndex)
- [x] Vista: Catálogo (CatalogoIndex, ProductoEditor, TextosCatalogo, ImagenesTigris)
- [x] Vista: Configuración (ConfigGlobal)
- [x] Raíz `AdminApp.tsx` con layout blanco y routing interno por dominio
- [x] Conectar `AdminPage.tsx` para renderizar `AdminApp`
- [x] Eliminar `AdminPanel.tsx` viejo y actualizar `App.tsx` + `vite.config.js`
- [x] typecheck → OK (0 errores)
- [ ] lint → warnings menores (no bloqueantes, errores son de web-next/)
- [ ] test → en ejecución
- [ ] build → pendiente
- [ ] Pruebas con credenciales: mjsdiegoverde@gmail.com / 33403446
- [x] Commit inicial sin push

## Commits realizados (sin push)

- [x] Commit 1: Estructura base del admin (componentes, hooks, layout, AdminApp)

## Secciones terminadas y testeadas

- [x] Todas las vistas creadas y typecheck pasa
- [ ] Tests pasando
- [ ] Build pasando
