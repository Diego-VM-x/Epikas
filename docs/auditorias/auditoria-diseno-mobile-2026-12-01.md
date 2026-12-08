# Auditoría de diseño profesional y optimización de espacio · Móvil

> Fecha: 2026-12-01 · Repo: `Epikas-web` · Rama: `test` · Alcance: SPA Vite/React (`src/`), no `web-next/`.
> Estado: **auditoría + implementación de los P0** (hero compacto, filtros plegables, carrito en el header móvil y objetivos táctiles de 44 px). Los P1/P2 quedan como recomendación.
>
> Verificación tras los P0 (misma medición a 375 × 812): documento **6.866 px** (antes 7.327), hero **623 px** (antes 812), `#catalogo` en y=**1.040** (antes 1.229), barra de filtros **227 px** (antes ≈440) y carrito visible como botón de 44 × 44 en el header. `npm run build` OK; tests enfocados 51/52 (el único fallo es preexistente y proviene de cambios sin commitear del usuario en `headerActions`).

## 1. Método y alcance

1. Revisión de entrypoints, estilos y componentes: `index.html`, `src/index.css`, `src/App.tsx`, `Header`, `Portada`, `Colecciones`, `Catalogo`, `Sacramentos`, `DetalleModal`, `CarritoModal`, `Footer`.
2. Build de producción real (`npm run build`, OK) servido en `http://localhost:3001`.
3. Render a **375 × 812 CSS px** mediante un iframe a misma anchura (Chrome headless) y medición de `getBoundingClientRect()` / `getComputedStyle()` sobre el DOM vivo. Las capturas se tomaron en hero y catálogo.
4. Lighthouse sobre la misma build (viewport escritorio 1000 px): **Accessibility 100 / Best Practices 100 / SEO 100**, sin fallos. Importante: Lighthouse **no evalúa densidad móvil, objetivos táctiles ni distribución vertical**; por eso esta auditoría complementa esa nota con medidas reales a 375 px.
5. Reglas contrastadas con la guía `ui-ux-pro-max` (`ux`: mobile-first, breakpoints, touch spacing, text reflow; `html-tailwind`: gaps/breakpoints).

Limitación: las medidas de contenido dependen de los datos actuales de Firestore (en la medición hay **1 pieza** publicada). La estructura y los espaciados medidos no dependen de ese dato.

## 2. Evidencia medida a 375 × 812

| Métrica                       | Valor observado                                                                                 | Fuente                                                                                  |
| ----------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Alto total del documento      | **7.327 px** (≈ 9 pantallas)                                                                    | `documentElement.scrollHeight`                                                          |
| Header fijo                   | 56 px                                                                                           | `Header.tsx:179` (`h-16`)                                                               |
| Hero                          | **812 px = 100svh**, arranca a 56 px                                                            | `Portada.tsx:129`                                                                       |
| Primer contenido del hero     | y ≈ 140 px (pt-24 = 96 px)                                                                      | `Portada.tsx:129`                                                                       |
| H1 del hero                   | 3 líneas, 44 px mínimo, 99 px de alto                                                           | `Portada.tsx:176` (`clamp(2.75rem,6vw,5.5rem)`)                                         |
| Dos CTA del hero              | 56 px c/u, apilados, y ≈ 607–720                                                                | `Portada.tsx:311–332`                                                                   |
| Inicio del catálogo           | y = 1.229 px                                                                                    | `#catalogo.getBoundingClientRect()`                                                     |
| Barra de filtros del catálogo | **≈ 440 px** (4 campos en columna + 6 chips en 3 filas)                                         | `Catalogo.tsx:197–306`                                                                  |
| Primera tarjeta de producto   | y ≈ 745 dentro del catálogo → **no visible en la primera pantalla del catálogo**                | captura `epikas-mobile-catalogo.png`                                                    |
| Sección Sacramentos           | 1.766 px                                                                                        | `Sacramentos.tsx:96–…`                                                                  |
| Textos < 12 px detectados     | 20+ (9, 10 y 11 px) en badges, colecciones, catálogo y footer                                   | `getComputedStyle().fontSize`                                                           |
| Objetivos táctiles < 44 px    | chips de ocasión 34 px, filas de motivo 42 px, "favorito"/"Ver" 36 px, enlaces legales 13–16 px | `getBoundingClientRect()` + `Catalogo.tsx:566,633`, `Sacramentos.tsx:174`, `Footer.tsx` |
| Contraste                     | `#97741f` sobre `#fdfbf7` = **4,2:1** (falla AA en texto de 10 px)                              | `Catalogo.tsx:184` (`text-oro-600`); cálculo WCAG                                       |

## 3. Hallazgos priorizados

### P0-1 · La barra de filtros se come la primera pantalla del catálogo

**Evidencia**: `Catalogo.tsx:197–306`: `grid-cols-1` con 4 controles `min-h-11` + `gap-4`, más chips en `mt-4`/`pt-3` y `mb-10`. Medido: ~440 px; el contador "Mostrando 1–1 de 1 piezas" queda **debajo** de los filtros (`Catalogo.tsx:297–304`) y la primera pieza empieza en y≈745. En un teléfono de 812 px el usuario ve solo filtros, cero productos.

**Impacto**: el catálogo —la conversión principal— parece vacío y obliga a dos desplazamientos antes de ver una pieza. Es el peor uso de espacio de la web.

**Acción concreta**: en móvil, dejar visible solo búsqueda + contador + una fila de categorías con scroll horizontal; ocultar Material/Ocasión/Orden dentro de un disclosure `<details>` ("Más filtros") y colapsar los chips en `flex overflow-x-auto no-scrollbar` con `min-h-11`. Objetivo: barra **≤ 140 px** y primera tarjeta visible antes de los 600 px del catálogo. Mover el contador `Mostrando…` arriba de la barra (`Catalogo.tsx:297`).

### P0-2 · Hero de 100svh deja el catálogo fuera del primer gesto

**Evidencia**: `Portada.tsx:129` (`min-h-svh … pb-10 pt-24`), `Portada.tsx:137` (`gap-7`), `Portada.tsx:176` (h1 mínimo 44 px, 3 líneas), `Portada.tsx:281–303` (badge de confianza de 2 líneas + frase duplicada), `Portada.tsx:311` (CTA apilados). Medido: 812 px para el hero, con ~84 px de vacío entre header y primer badge.

**Impacto**: en la primera pantalla solo hay copy y dos CTAs; no hay ni una pieza ni una pista visual del catálogo. El "Explorar catálogo" existe, pero compite con un segundo CTA de WhatsApp que **ya está fijo en el header** (`Header.tsx:328–342`).

**Acción concreta**: `min-h-[min(78svh,620px)]` y `pt-20` en `Portada.tsx:129`; `gap-5 sm:gap-9` en `:137`; `text-[clamp(2.25rem,8vw,5.5rem)]` en `:176`; unificar "Taller activo" y "Artesanía Mexicana de Fe" en una sola línea; convertir el segundo CTA en enlace texto secundario en móvil (WhatsApp ya es persistente). Objetivo: hero **≈ 560–620 px**, con el inicio del catálogo visible al primer scroll corto.

### P0-3 · El carrito desaparece del header en móvil

**Evidencia**: `Header.tsx:345–351` tiene el botón de carrito con `hidden … lg:inline-flex`; en móvil solo quedan WhatsApp (44 px) y hamburguesa (`Header.tsx:362–386`). El carrito se abre desde una fila del menú (`Header.tsx:429–434`).

**Impacto**: la acción de comercio más importante (revisar pedido) está a dos toques, sin contador visible, mientras que WhatsApp tiene presencia permanente. Rompe jerarquía de compra.

**Acción concreta**: mostrar el carrito como icono 44 × 44 con badge en el header móvil (mismo patrón que WhatsApp); dejar búsqueda/favoritos/moneda/animaciones dentro del menú (`FilaMovil`, `Header.tsx:44–66`, ya cumple 48 px). No añadir un third CTA nuevo: cambiar el que existe de sitio.

### P1-1 · Exceso de espacios en blanco y secciones largas

**Evidencia**: documento de 7.327 px; `Catalogo.tsx:180` `py-14`, `:183` `mb-10`, `:197` `mb-10`, `:311` estado vacío `py-20`; `Sacramentos.tsx:96` `py-14`, `:111` `mt-12 gap-10`; `Footer.tsx:70` `pt-16 pb-12`.

**Acción**: escala de ritmo vertical móvil 12/16/24/32 (`py-10 sm:py-20`, `mb-6 sm:mb-10`) y estado vacío `py-12 sm:py-20`. Ahorro estimado: **250–350 px** en el recorrido completo sin perder contenido.

### P1-2 · Microtipografía ilegible y contraste insuficiente

**Evidencia**: 9–11 px en `Catalogo.tsx:184` (10 px, `text-oro-600` = 4,2:1), `Portada.tsx:142,156,248,281`, `Colecciones.tsx` (9–10 px), `Footer.tsx:103` (8 px) y `:116,120` (10 px). Tracking de `0.3em` a 10 px (`Catalogo.tsx:184`) fuerza saltos de línea.

**Acción**: mínimo 12 px para etiquetas y 14 px para cuerpo en móvil; reducir `tracking-[0.3em]` a `0.16em` bajo `sm:`; sustituir `text-oro-600` por `text-oro-700` (#75591a, 6,35:1) sobre fondos claros. El resto de pares analizados cumplen: tinta/marfil 14,06:1, oro/vino 9,45:1, `#8a6d1f`/marfil 4,74:1.

### P1-3 · Objetivos táctiles por debajo de 44 px

**Evidencia**: medidos 34 px (chips de ocasión, `Sacramentos.tsx:174`), 42 px (motivos `py-3`), 36 px (favorito `Catalogo.tsx:566`, "Ver" `:633`), 13–16 px (enlaces legales del footer). La guía web recomienda ≥24 px con excepciones WCAG, pero para e-commerce conviene 44–48 px y 8 px de separación (`ui-ux-pro-max`, dominio `ux`: _Touch Spacing_ / _Touch Target Size_, y regla App UI 44 pt/48 dp).

**Acción**: `min-h-11` en chips del formulario y `h-11 w-11` en favorito/Ver; en footer, dar `min-h-11 inline-flex items-center` a los enlaces legales. Mantener `gap-2` (8 px) entre controles, que ya se cumple en `Header.tsx:222`.

### P1-4 · WhatsApp se repite seis veces en el recorrido

**Evidencia**: header fijo (`Header.tsx:328`), CTA del hero (`Portada.tsx:324`), tarjeta de producto (`Catalogo.tsx:682`), estado vacío (`Catalogo.tsx:328`), sección Sacramentos (`Sacramentos.tsx:127`) y footer. En móvil, hero + header aparecen **simultáneamente** en la misma pantalla.

**Impacto**: ruido visual y pérdida de jerarquía; cada CTA verde compite por el mismo gesto.

**Acción**: una entrada persistente (header) + una contextual por producto (tarjeta). El hero usa CTA primario "Explorar catálogo"; los bloques informativos usan enlace de texto, no botón verde.

### P2-1 · Carrusel de colecciones sin pista de desplazamiento

**Evidencia**: `Colecciones.tsx:47` usa `flex snap-x snap-mandatory gap-4 overflow-x-auto` con tarjetas `w-32 shrink-0` (`:50`); medido: quinta tarjeta en x=592–720, fuera del viewport. No hay indicador de "desliza".

**Acción**: añadir `no-scrollbar` + una pista textual ("Desliza para ver más →") o puntos de progreso, y `peek` de 16 px ya existente vía `px-4`.

### P2-2 · Paleta y componentes inconsistentes en escala

**Evidencia**: mezcla de `rounded-lg`, `rounded-xl`, `rounded-2xl` y `rounded-full` para el mismo nivel (toolbar `rounded-2xl` en `Catalogo.tsx:197`, tarjeta `rounded-lg` en `:518`, formulario `rounded-2xl` en `Sacramentos.tsx:144`). El token `--epikas-radius: 12px` (`index.css:49`) no se aplica de forma consistente.

**Acción**: definir 3 radios semánticos (control 8 px, tarjeta 12 px, modal 16 px) y usarlos en todos los componentes; el botón "Pieza del mes" aparece en **todas** las tarjetas (`Catalogo.tsx:541`) aunque sea dato falso — mostrarlo solo si el producto tiene una bandera real.

### P2-3 · Bloqueo del dev server al revisar imágenes

**Evidencia**: `npm run dev` muestra el overlay de Vite `Invalid loader value: "jpg"` para peticiones `/api/image?key=…jpg` (salida del servidor). En producción es una función de Vercel; en local no hay ruta `/api/*`.

**Acción**: documentar el uso de `npm run build` + servidor estático (o un proxy `/api` en `vite.config.js`) para revisar diseño con imágenes; no es un defecto visual de producción, pero estorba la revisión.

## 4. Presupuesto de espacio propuesto (375 × 812)

| Bloque                          | Actual            | Objetivo       | Ahorro              |
| ------------------------------- | ----------------- | -------------- | ------------------- |
| Header                          | 56                | 56             | 0                   |
| Hero                            | 812               | 560–620        | ≥ 190 px            |
| Primeros elementos del catálogo | barra 440 px      | barra ≤ 140 px | ≥ 300 px            |
| Estado vacío del catálogo       | 160 px de padding | 96 px          | 64 px               |
| Sacramentos                     | 1.766             | ≈ 1.500        | ≈ 266 px            |
| Documento total                 | 7.327             | ≈ 6.300        | ≈ 1.000 px (≈ 14 %) |

Regla de oro para el rediseño: **en la primera pantalla debe verse un producto o un CTA inequívoco hacia él**, y ningún control de filtro debe ocupar más del 20 % de la altura del viewport.

## 5. Cómo verificar los cambios

```bash
npm run build
python -m http.server 3001 --directory dist
# Medir a 375 px con un iframe del mismo ancho y getBoundingClientRect()
```

Comprobaciones mínimas tras aplicar parches:

- [ ] `scrollHeight` del documento < 6.600 px a 375 px (con el catálogo actual).
- [ ] Primera tarjeta visible antes de 600 px dentro de `#catalogo`.
- [ ] Ningún botón interactivo con alto < 44 px (salvo enlaces de texto con área ampliada).
- [ ] Ningún texto visible < 12 px.
- [ ] `#catalogo` empieza en y ≤ 1.050 px (hoy 1.229 px) y su primera tarjeta antes de 600 px dentro de la sección.
- [ ] Lighthouse mantiene 100/100/100 y `npm run typecheck && npm test` en verde.

> Nota: en el estado actual `npm run typecheck` y 3 archivos de test fallan por cambios sin commitear del usuario (`imagen_fit`, moneda en header). Esta auditoría no los tocó.
