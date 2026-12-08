---
tipo: indice
actualizado: 2026-12-08
tags: [epikas, indice, moc]
---

# Epikas · Base de conocimiento

> **Léeme primero.** Este vault es la primera lectura del proyecto para ahorrar tokens: con este índice basta para orientarse; abre solo las notas del área que necesites.

## Protocolo de lectura (para el agente)

1. Leer **solo** este archivo.
2. Abrir la nota del área concreta (tabla de abajo).
3. Si el repo contradice una nota, **gana el repo**: corregir la nota en el momento.
4. Registrar lo nuevo: bug → [[13 Bugs y correcciones]]; decisión → [[14 Decisiones]]; trabajo de la sesión → [[18 Diario de sesiones]].

No leer el repo completo si la nota ya responde. No repetir recon ya documentado.

## Mapa de notas

| Nota                             | Qué contiene                                             |
| -------------------------------- | -------------------------------------------------------- |
| [[01 Visión general]]            | Producto, público, objetivos, flujos, moneda             |
| [[02 Arquitectura y stack]]      | Stack, entry, providers, carpetas, build, PWA            |
| [[03 Rutas y navegación]]        | Rutas, ramas de `AppContent`, header fijo, redirecciones |
| [[04 Datos y Firestore]]         | Colecciones, reglas, repositorios, hooks                 |
| [[05 Favoritos y carrito]]       | Local-first, claves, pendientes, carrito, checkout       |
| [[06 Catálogo y producto]]       | Tarjetas, filtros, ficha, stock, imágenes                |
| [[07 Panel de administración]]   | `/admin`, vistas, guardado, métricas                     |
| [[08 Autenticación y roles]]     | Auth, Google, admin en `perfiles`, reglas                |
| [[09 SEO, analítica y moneda]]   | Meta, JSON-LD, sitemap, Plausible, USD/Bs                |
| [[10 Comandos y verificación]]   | Scripts, orden de verificación, lint roto                |
| [[11 Entorno y despliegue]]      | Variables, Vercel, GitHub Actions, Tigris                |
| [[12 Tests y deuda técnica]]     | Suites, fallos preexistentes, pendientes                 |
| [[13 Bugs y correcciones]]       | Registro cronológico de bugs y fixes                     |
| [[14 Decisiones]]                | Decisiones con contexto y coste                          |
| [[15 Trampas y código heredado]] | `web-next/`, Supabase, sufijos históricos                |
| [[16 Marca y contenido]]         | Voz, identidad, materiales, precios                      |
| [[17 Glosario]]                  | Términos del dominio y del repo                          |
| [[18 Diario de sesiones]]        | Apuntes libres por sesión                                |
| [[19 Mapa de archivos]]          | Qué hace cada archivo importante                         |

## Estado actual (2026-12-08)

- Rama viva: `master`; consulta el último commit con `git log -1`.
- Favoritos **local-first** (localStorage) y sincronización opcional con Firestore.
- Vista fusionada `/mi-seleccion`: pestañas Chrome en PC, barra inferior en móvil; `/carrito` y `/favoritos` redirigen.
- El corazón del catálogo ya guarda (antes `CatalogoPage` pasaba un no-op).
- El pie solo se muestra en la landing; `/mi-seleccion` reserva la altura del header fijo.
- Sin `firebase.json` ni deploy de reglas en CI: las reglas de `favoritos`/`carrito` deben desplegarse a mano para sync entre dispositivos.

## Cómo mantenerlo

- Una nota = un área. No crear notas de una línea.
- Enlazar con `[[...]]`; el índice debe seguir siendo corto.
- Fechas en formato `YYYY-MM-DD`; frontmatter `actualizado`.
- No duplicar `AGENTS.md`: aquí va el detalle, allí las reglas operativas.
