---
tipo: nota
area: admin
actualizado: 2026-12-08
tags: [epikas, admin, panel]
---

# 07 Panel de administración

## Acceso

- Ruta `/admin/*` (`src/pages/AdminPage.tsx` → `src/components/admin/AdminApp.tsx`, lazy).
- Requiere sesión y `isAdmin`; el rol vive en `perfiles/{uid}.role`.
- Sin sesión muestra acceso; con cuenta normal explica que falta el rol.
- Un usuario **no puede** escribirse el rol desde el cliente (`firestore.rules` lo impide).

## Estructura

```
components/admin/
  AdminApp.tsx
  layout/        AdminLayout, AdminHeader, AdminSidebar, AdminContent
  components/    AdminButton, AdminCard, AdminEmpty, AdminInput,
                 AdminImageUpload, AdminPreview, AdminSection
  hooks/         useAdminAuth, useAdminActions
  views/
    catalogo/    CatalogoIndex, ProductoEditor, TextosCatalogo, ImagenesTigris
    landing/     LandingIndex, PortadaEditor, ColeccionesEditor,
                 NosotrosEditor, SacramentosEditor, OrdenSecciones
    configuracion/ ConfigGlobal
    marketing/   MetricasAdmin
```

## Qué permite

- **Catálogo:** listar, crear/editar producto, precios, stock, galería, textos.
- **Landing:** portada, colecciones, nosotros, sacramentos, orden de secciones (`@dnd-kit`).
- **Configuración:** nombre, moneda/tema y textos globales.
- **Métricas:** vistas, clicks, favoritos, en carrito, ventas (Recharts).

## Persistencia

- Productos: `guardarProducto` / `eliminarProducto` (`src/lib/firestore/productos.ts`).
- Secciones: `usePageSections` + `guardarSecciones`.
- Portada/config: `guardarConfig`.
- Imágenes: URL firmada + confirmación en Tigris.

## Reglas de oro

- El rol admin **solo** se edita en la consola de Firebase.
- No inventar testimonios, precios ni materiales en el editor.
- Los campos `undefined` se limpian antes de escribir o Firestore lanza.
- El panel usa el verde oscuro accesible para WhatsApp (tests de contraste).

## Historial de diseño

Ver `docs/superpowers/specs/2026-12-05-panel-admin-por-areas-design.md` y `docs/superpowers/tasks/progreso-admin.md`.

## Relacionado

[[04 Datos y Firestore]] · [[08 Autenticación y roles]] · [[09 SEO, analítica y moneda]]
