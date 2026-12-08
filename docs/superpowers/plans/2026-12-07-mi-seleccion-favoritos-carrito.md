# Mi selección: favoritos + carrito Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hacer que favoritos funcione siempre (local-first) y fusionar favoritos y carrito en una vista propia `/mi-seleccion` con pestañas tipo Chrome en escritorio y barra inferior en móvil.

**Architecture:** Los favoritos pasan a vivir en `localStorage` como fuente inmediata y en Firestore como respaldo cuando hay sesión (unión al iniciar sesión, sin bloquear la UI si Firestore falla). La vista fusionada es una página nueva con pestañas controladas por `?tab=favoritos|carrito`; los paneles son componentes puros que reciben props y `CartContext` sigue siendo la única fuente del carrito.

**Tech Stack:** Vite + React 18 + TypeScript, Tailwind CSS v4, React Router v7, Firebase Auth/Firestore, Vitest + Testing Library (jsdom).

**Spec:** diseño aprobado en la conversación (2026-12-07); este plan lo implementa.

## Global Constraints

- Todo el texto de UI, comentarios y mensajes de commit en español (es-VE).
- La moneda base es USD; Bs solo se muestra con `PrecioDual` / `formatearPrecioMoneda`. Nunca se guarda un precio convertido.
- No trabajar en `web-next/`. No añadir rutas Next.js.
- Verificación en este orden: `npm run typecheck` → `npx eslint <archivos>` → `npx vitest run <tests>` → `npm run build`.
- `npm run lint` global falla por `web-next/.next/` y `mcp-server/src/index.ts`; usar ESLint dirigido a los archivos tocados.
- El nombre del archivo `src/hooks/useFavoritosSupabase.ts` se conserva porque varios tests lo mockean y AGENTS.md ya documenta que el sufijo es histórico; solo se reescribe su interior.
- `toggleFavorito` de `src/lib/firestore/favoritos.ts` se conserva con su firma actual para no romper `firestoreComercio.test.ts`.
- No inventar materiales, precios ni testimonios en los textos de la vista.

## Review Focus

- Un invitado (sin sesión) marca un corazón, recarga la página y el favorito sigue ahí; si Firestore rechaza la escritura, el corazón no se revierte ni rompe la vista.
- Un usuario que tenía favoritos de invitado inicia sesión: ve sus favoritos locales y remotos unidos, sin perder ninguno; los snapshots posteriores reflejan el servidor.
- Cantidad mayor al stock se recorta al stock; stock 0 muestra "Agotado" y el checkout de WhatsApp no incluye piezas agotadas.
- Entrar directo a `/carrito` o `/favoritos` redirige a `/mi-seleccion` con la pestaña correcta seleccionada.
- En móvil la barra inferior no tapa el botón de WhatsApp ni el total del carrito (padding inferior de la página y burbuja de WhatsApp por encima de la barra).

---

### Task 1: Favoritos local-first con sincronización opcional

**Files:**

- Modify: `src/lib/firestore/favoritos.ts`
- Modify: `src/hooks/useFavoritosSupabase.ts`
- Test: `src/test/favoritosLocal.test.tsx` (crear)

**Interfaces:**

- Consumes: `useAuth()` de `src/contexts/AuthContext.tsx` (`user.id`/`user.uid`), `suscribirFavoritos(uid, cb, onError?)` existente.
- Produces:
  - `export async function escribirFavorito(uid: string, productoId: string, activo: boolean): Promise<void>`
  - Hook `useFavoritosSupabase()` con la misma forma que hoy: `{ favoritos: string[]; toggle: (productoId: string) => Promise<void>; esFavorito: (productoId: string) => boolean; loading: boolean; error: Error | null }`.

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/favoritosLocal.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

const escribirFavorito = vi.fn(() => Promise.resolve());
vi.mock("../lib/firestore/favoritos", () => ({
  suscribirFavoritos: vi.fn(() => () => {}),
  escribirFavorito: (...args: unknown[]) => escribirFavorito(...args),
}));
const usuario = { current: null as null | { id: string; uid: string; email: string } };
vi.mock("../contexts/AuthContext", () => ({ useAuth: () => ({ user: usuario.current }) }));

import { useFavoritosSupabase } from "../hooks/useFavoritosSupabase";

describe("favoritos local-first", () => {
  beforeEach(() => {
    localStorage.clear();
    escribirFavorito.mockClear();
    usuario.current = null;
  });
  afterEach(() => localStorage.clear());

  it("un invitado guarda y quita favoritos sin sesión ni Firestore", async () => {
    const { result } = renderHook(() => useFavoritosSupabase());
    await act(async () => {
      await result.current.toggle("p-1");
    });
    expect(result.current.esFavorito("p-1")).toBe(true);
    expect(JSON.parse(localStorage.getItem("epikas-favoritos:guest") ?? "[]")).toEqual(["p-1"]);
    expect(escribirFavorito).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.toggle("p-1");
    });
    expect(result.current.esFavorito("p-1")).toBe(false);
  });

  it("con sesión persiste por uid y sincroniza en segundo plano", async () => {
    usuario.current = { id: "u1", uid: "u1", email: "a@b.c" };
    const { result } = renderHook(() => useFavoritosSupabase());
    await act(async () => {
      await result.current.toggle("p-2");
    });
    expect(escribirFavorito).toHaveBeenCalledWith("u1", "p-2", true);
    expect(JSON.parse(localStorage.getItem("epikas-favoritos:u1") ?? "[]")).toEqual(["p-2"]);
  });

  it("si Firestore falla, el favorito local se conserva", async () => {
    usuario.current = { id: "u1", uid: "u1", email: "a@b.c" };
    escribirFavorito.mockRejectedValueOnce(new Error("permission-denied"));
    const { result } = renderHook(() => useFavoritosSupabase());
    await act(async () => {
      await result.current.toggle("p-3");
    });
    expect(result.current.esFavorito("p-3")).toBe(true);
    expect(result.current.error).not.toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/test/favoritosLocal.test.tsx`
Expected: FAIL — `escribirFavorito` no existe / el hook no guarda sin sesión.

- [ ] **Step 3: Add `escribirFavorito` in `src/lib/firestore/favoritos.ts`**

Firma exacta: `export async function escribirFavorito(uid: string, productoId: string, activo: boolean): Promise<void>`.
Si `activo`, `setDoc(ref, { creadoEn: serverTimestamp() }, { merge: true })`; si no, `deleteDoc(ref)`. Luego intenta `incrementarMetrica` e `incrementarMetricaUsuario` con delta `activo ? 1 : -1`, cada uno en su propio `try/catch` vacío (las métricas nunca bloquean el favorito). Reutiliza la referencia `doc(db, "favoritos", uid, "items", productoId)`. Mantén `toggleFavorito` intacto.

- [ ] **Step 4: Rewrite `src/hooks/useFavoritosSupabase.ts`**

Comportamiento exacto:

- Claves: `const claveInvitado = "epikas-favoritos:guest"` y `const claveUsuario = (uid: string) => \`epikas-favoritos:\${uid}\``.
- Estado `favoritos: string[]`, `loading`, `error`.
- Al cambiar `user?.id`: lee el array local de la clave correspondiente (`JSON.parse` dentro de `try/catch`, solo valores `string`). Si hay usuario, además lee `claveInvitado`, une sin duplicados, escribe el resultado en `claveUsuario(uid)`, elimina `claveInvitado` y llama `setFavoritos` con la unión.
- Si hay usuario, se suscribe con `suscribirFavoritos`. En el **primer** snapshot, une remotos + estado local actual y, por cada id local que no esté en remoto, llama `escribirFavorito(uid, id, true)` sin `await` (fire-and-forget). En snapshots posteriores, reemplaza el estado con los remotos. Todo snapshot se guarda también en `claveUsuario(uid)`.
- `toggle(productoId)`: calcula `activo = !favoritos.includes(productoId)`, actualiza el estado y `localStorage` de forma síncrona (optimista), y si hay usuario ejecuta `escribirFavorito(user.id, productoId, activo)` en `try/catch`; en el catch guarda el error en `error` y deja el estado local como está. La función **nunca lanza**.
- Limpia el error al cambiar de usuario. Devuelve la misma forma pública que hoy.
- No importes `getDoc` ni `toggleFavorito` desde el hook.

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run src/test/favoritosLocal.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 6: Verify types and commit**

Run: `npm run typecheck` → EXIT 0.

```bash
git add src/lib/firestore/favoritos.ts src/hooks/useFavoritosSupabase.ts src/test/favoritosLocal.test.tsx
git commit -m "fix(favoritos): guardar local primero y sincronizar con Firestore"
```

---

### Task 2: Paneles puros de carrito y favoritos

**Files:**

- Create: `src/components/seleccion/CarritoPanel.tsx`
- Create: `src/components/seleccion/FavoritosPanel.tsx`
- Test: `src/test/miSeleccion.test.tsx` (crear; se completa en Task 3)

**Interfaces:**

- Consumes: `CartItem`, `SavedItem` de `src/contexts/CartContext.tsx`; `PrecioDual`; `ImagenSegura`; `urlImagenOptimizada`, `srcSetImagen`; `useCurrency()` (`moneda`, `tasa`); `formatearPrecioMoneda`; `enlaceWhatsApp`, `mensajeCarrito`; iconos `IconoBolsa`, `IconoCorazonFill`, `IconoExplorar`, `IconoWhatsApp`.
- Produces:
  - `CarritoPanel({ items, totalItems, totalPrice, onUpdateQuantity, onRemove, onMoveToSaved, onVerProducto, onExplorar })` — tipos `items: CartItem[]`, `totalItems: number`, `totalPrice: number`, callbacks `(productoId: string, cantidad: number)`, `(productoId: string)`, `(productoId: string)`, `(producto: Producto)`, `() => void`.
  - `FavoritosPanel({ favoritos, guardados, onToggleFavorito, onAgregarAlCarrito, onMoverAlCarrito, onEliminarGuardado, onVerProducto, onExplorar })` — `favoritos: Producto[]`, `guardados: SavedItem[]`, callbacks con `productoId: string` / `producto: Producto`.

- [ ] **Step 1: Write the failing tests (subset de UI)**

En `src/test/miSeleccion.test.tsx` agrega los mocks de `CurrencyContext` (con `moneda: "USD"`, `tasa: 1`, `convertir: (n) => n`) y renderiza directamente los paneles con props. Asserts:

```tsx
it("el carrito muestra stock, total y checkout WhatsApp", () => {
  render(
    <CarritoPanel
      items={[itemStock2]}
      totalItems={2}
      totalPrice={1098}
      onUpdateQuantity={vi.fn()}
      onRemove={vi.fn()}
      onMoveToSaved={vi.fn()}
      onVerProducto={vi.fn()}
      onExplorar={vi.fn()}
    />,
  );
  expect(screen.getByText(/stock disponible: 2/i)).not.toBeNull();
  const link = screen.getByRole("link", { name: /pedir por whatsapp/i });
  expect(link.className).toContain("bg-emerald-700");
  expect(link.className).toContain("text-white");
});

it("favoritos lista piezas y guardados para después", () => {
  render(
    <FavoritosPanel
      favoritos={[producto]}
      guardados={[{ producto: producto2, guardadoEn: 1 }]}
      onToggleFavorito={vi.fn()}
      onAgregarAlCarrito={vi.fn()}
      onMoverAlCarrito={onMover}
      onEliminarGuardado={vi.fn()}
      onVerProducto={vi.fn()}
      onExplorar={vi.fn()}
    />,
  );
  expect(screen.getByText("Rosario Luz de María")).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /mover al carrito/i }));
  expect(onMover).toHaveBeenCalledWith("p-2");
  expect(screen.getByText(/guardados para después/i)).not.toBeNull();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/test/miSeleccion.test.tsx`
Expected: FAIL — módulos `seleccion/CarritoPanel` y `seleccion/FavoritosPanel` no existen.

- [ ] **Step 3: Implement `CarritoPanel`**

Requisitos:

- Estado vacío con `IconoBolsa`, texto "Tu carrito está vacío", párrafo "Agrega piezas del catálogo para comenzar tu pedido." y botón "Explorar catálogo" (`onExplorar`) con SVG.
- Cada ítem: imagen clicable (`onVerProducto`), nombre, material, `PrecioDual` del subtotal, badge `Stock disponible: N` o `Agotado` calculado con `Math.max(0, Number(item.producto.stock) || 0)`.
- Selector de cantidad con opciones `1..Math.max(stock, item.cantidad, 1)`, `onChange={() => onUpdateQuantity(id, Number(e.target.value))}`.
- Botón "Guardar para después" → `onMoveToSaved(id)`; botón "Eliminar" → `onRemove(id)`.
- Pie de compra fijo (`sticky bottom-0`) con `Subtotal (N artículos)`, `PrecioDual precioUSD={totalPrice}` y enlace `bg-emerald-700 ... text-white` "Pedir por WhatsApp" usando `enlaceWhatsApp(mensajeCarrito(...))`.
- Sin emojis; solo SVG. El botón de WhatsApp debe conservar `bg-emerald-700` y `text-white` (tests existentes dependen de esas clases).

- [ ] **Step 4: Implement `FavoritosPanel`**

Requisitos:

- Dos bloques: "Tus favoritos" (cuadrícula 1/2/3 columnas) y, si `guardados.length > 0`, "Guardados para después (N)".
- Cada tarjeta favorita: imagen clicable, nombre, `PrecioDual`, botón corazón lleno "Quitar de favoritos" → `onToggleFavorito(p.id)`, botón "Agregar al carrito" → `onAgregarAlCarrito(p)` (deshabilitado con `aria-disabled` y texto "Agotado" si `stock <= 0`).
- Cada guardado: imagen, nombre, precio, botones "Mover al carrito" → `onMoverAlCarrito(id)` y "Eliminar" → `onEliminarGuardado(id)`.
- Si no hay favoritos ni guardados: estado vacío con `IconoCorazonFill`, "Aún no tienes favoritos", "Presiona el corazón en cualquier pieza para guardarla aquí." y botón "Explorar catálogo" (`onExplorar`) con SVG.
- Usa `urlImagenOptimizada(p.imagenes?.[0] ?? p.imagen, 400)` y `ImagenSegura`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/test/miSeleccion.test.tsx`
Expected: PASS (los dos tests de paneles).

- [ ] **Step 6: Commit**

```bash
git add src/components/seleccion/CarritoPanel.tsx src/components/seleccion/FavoritosPanel.tsx src/test/miSeleccion.test.tsx
git commit -m "feat(seleccion): paneles de carrito y favoritos sin modal"
```

---

### Task 3: Página `/mi-seleccion` con pestañas Chrome (PC) y barra inferior (móvil)

**Files:**

- Create: `src/pages/MiSeleccionPage.tsx`
- Modify: `src/test/miSeleccion.test.tsx`

**Interfaces:**

- Consumes: `useCart()`; `CarritoPanel` y `FavoritosPanel` de Task 2.
- Produces: `export default function MiSeleccionPage(props: MiSeleccionPageProps)` con:

```ts
interface MiSeleccionPageProps {
  pestana: "favoritos" | "carrito";
  productos: Producto[];
  favoritos: string[];
  esFavorito: (id: string) => boolean;
  onToggleFavorito: (id: string) => void;
  onVerProducto: (p: Producto) => void;
  onNavegar: (tab: "favoritos" | "carrito") => void;
  onExplorar: () => void;
}
```

- Deriva `favoritosProductos = productos.filter((p) => esFavorito(p.id))` y `guardados = saved`.

- [ ] **Step 1: Write the failing page tests**

Añade a `src/test/miSeleccion.test.tsx` un mock de `useCart` (mismo patrón que `carritoStock.test.tsx`, incluyendo `saved`, `addItem`, `moveToSaved`, `moveToCart`, `deleteSaved`) y estos tests:

```tsx
it("ofrece las dos pestañas y navega entre ellas", () => {
  const onNavegar = vi.fn();
  render(
    <MiSeleccionPage
      pestana="carrito"
      productos={[]}
      favoritos={[]}
      esFavorito={() => false}
      onToggleFavorito={vi.fn()}
      onVerProducto={vi.fn()}
      onNavegar={onNavegar}
      onExplorar={vi.fn()}
    />,
  );
  fireEvent.click(screen.getAllByRole("tab", { name: /favoritos/i })[0]);
  expect(onNavegar).toHaveBeenCalledWith("favoritos");
  expect(screen.getAllByRole("tab", { name: /carrito/i }).length).toBeGreaterThanOrEqual(2);
});

it("mantiene la pestaña activa marcada y el carrito visible", () => {
  render(
    <MiSeleccionPage
      pestana="carrito"
      productos={[]}
      favoritos={[]}
      esFavorito={() => false}
      onToggleFavorito={vi.fn()}
      onVerProducto={vi.fn()}
      onNavegar={vi.fn()}
      onExplorar={vi.fn()}
    />,
  );
  expect(screen.getByRole("link", { name: /pedir por whatsapp/i })).not.toBeNull();
  const activas = screen
    .getAllByRole("tab", { name: /carrito/i })
    .filter((t) => t.getAttribute("aria-selected") === "true");
  expect(activas.length).toBe(2);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/test/miSeleccion.test.tsx`
Expected: FAIL — `MiSeleccionPage` no existe.

- [ ] **Step 3: Implement `MiSeleccionPage`**

Estructura exacta:

- `<section className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-14 lg:px-8">`.
- Encabezado: eyebrow "MI SELECCIÓN", `h1` "Lo que elegiste", subtítulo "Tus favoritos y las piezas listas para pedir, en un solo lugar."
- **Pestañas escritorio** (`hidden md:flex`, `role="tablist"`, `aria-label="Favoritos y carrito"`), pegadas al panel:
  - Contenedor `items-end gap-1 border-b border-stone-200`.
  - Botón base: `relative -mb-px inline-flex min-h-12 items-center gap-2 rounded-t-xl border px-5 py-3 text-sm font-semibold transition-colors`.
  - Activo: `border-stone-200 border-b-white bg-white text-vino-900` + `aria-selected="true"` + franja dorada superior con `before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full before:bg-oro-400`.
  - Inactivo: `border-transparent bg-stone-100/80 text-stone-500 hover:bg-stone-100 hover:text-vino-800`.
  - Etiqueta "Favoritos" con `IconoCorazonFill` y contador `badge`; "Carrito" con `IconoBolsa` y `totalItems`.
  - `id="tab-favoritos"` / `id="tab-carrito"`, `aria-controls` a `panel-favoritos` / `panel-carrito`.
- **Panel** (`role="tabpanel"`, `id="panel-<tab>"`, `aria-labelledby="tab-<tab>"`): `rounded-xl rounded-tl-none border border-stone-200 bg-white p-4 shadow-[0_18px_40px_rgba(20,5,11,0.06)] sm:p-6`.
- **Barra móvil** (`md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur`), `role="tablist"` con `aria-label="Favoritos y carrito"` y dos botones `role="tab"` de `min-h-14 flex-1`; activo con `border-t-2 border-oro-400 text-vino-900`, inactivo `text-stone-500`; cada uno con icono, etiqueta y contador.
- Cambiar pestaña siempre llama `onNavegar("favoritos" | "carrito")`; no mantiene estado interno.
- Pasa a los paneles: `onVerProducto`, `onExplorar`; en carrito `onUpdateQuantity={updateQuantity}`, `onRemove={removeItem}`, `onMoveToSaved={moveToSaved}`; en favoritos `onToggleFavorito`, `onAgregarAlCarrito={addItem}`, `onMoverAlCarrito={moveToCart}`, `onEliminarGuardado={deleteSaved}`.

- [ ] **Step 4: Run page tests to verify they pass**

Run: `npx vitest run src/test/miSeleccion.test.tsx`
Expected: PASS (todos los tests del archivo).

- [ ] **Step 5: Commit**

```bash
git add src/pages/MiSeleccionPage.tsx src/test/miSeleccion.test.tsx
git commit -m "feat(seleccion): vista fusionada con pestanas y barra movil"
```

---

### Task 4: Cablear rutas, retirar modales y actualizar tests existentes

**Files:**

- Modify: `src/App.tsx` (imports líneas 6-7 y 44, estados 137-139, `handleFavorito` 273-280, `handleFavoritosClick` 292, render 330-380, rutas 415-425)
- Delete: `src/components/CarritoModal.tsx`
- Delete: `src/components/FavoritosModal.tsx`
- Modify: `src/test/carritoStock.test.tsx`
- Modify: `src/test/iconosSVG.test.tsx`
- Modify: `src/test/seoFase1.test.ts`

**Interfaces:**

- Consumes: `MiSeleccionPage` de Task 3; `useFavoritosSupabase` (nombre sin cambios).
- Produces: rutas `/mi-seleccion`, redirecciones `/carrito` y `/favoritos`; `handleFavoritosClick` y `handleCarritoClick` sin compuerta de autenticación.

- [ ] **Step 1: Wire `App.tsx`**

- Borra los imports de `FavoritosModal` y `CarritoModal`; importa `MiSeleccionPage` desde `./pages/MiSeleccionPage`.
- Borra los estados `favoritosModalAbierto` y `carritoModalAbierto`.
- `handleFavoritosClick`: `navigate("/mi-seleccion?tab=favoritos")` (sin `if (!user)`).
- `handleCarritoClick`: `navigate("/mi-seleccion?tab=carrito")`.
- `handleToggleFavorito`: elimina la compuerta `if (!user) { setAuthModalAbierto(true); return; }`; conserva `try/catch` y el aviso.
- Calcula `const enMiSeleccion = location.pathname === "/mi-seleccion";` y `const pestanaSeleccion = new URLSearchParams(location.search).get("tab") === "favoritos" ? "favoritos" : "carrito";`.
- En `<main>`, primera rama: `enMiSeleccion ? <MiSeleccionPage pestana={pestanaSeleccion} productos={productosVisibles} favoritos={favoritos} esFavorito={esFavorito} onToggleFavorito={handleToggleFavorito} onVerProducto={abrirProducto} onNavegar={(tab) => navigate(\`/mi-seleccion?tab=\${tab}\`)} onExplorar={() => navigate("/catalogo")} /> : ...`.
- Elimina los dos componentes `<FavoritosModal ... />` y `<CarritoModal ... />` del render.
- Rutas: agrega `<Route path="/mi-seleccion" element={<AppContent />} />`; reemplaza `/carrito` por `<Route path="/carrito" element={<Navigate to="/mi-seleccion?tab=carrito" replace />} />` y agrega `<Route path="/favoritos" element={<Navigate to="/mi-seleccion?tab=favoritos" replace />} />`.

- [ ] **Step 2: Delete the modal components**

```bash
git rm src/components/CarritoModal.tsx src/components/FavoritosModal.tsx
```

- [ ] **Step 3: Update existing tests**

- `src/test/carritoStock.test.tsx`: elimina el bloque `vi.mock(...)` posterior al primer `describe`, el `import CarritoModal` y el `describe("diseño del carrito")`. El test del reducer se queda intacto.
- `src/test/iconosSVG.test.tsx`: elimina los imports de `CarritoModal`/`FavoritosModal` y los dos `it` "carrito usa WhatsApp verde..." y "favoritos muestra 'Explorar catálogo'...". El resto no cambia.
- `src/test/seoFase1.test.ts`: elimina `vi.mock("../components/FavoritosModal", ...)` y `vi.mock("../components/CarritoModal", ...)`; conserva el mock de `useFavoritosSupabase` (el archivo del hook mantiene su nombre).

- [ ] **Step 4: Run focused verification**

Run: `npx vitest run src/test/favoritosLocal.test.tsx src/test/miSeleccion.test.tsx src/test/carritoStock.test.tsx src/test/iconosSVG.test.tsx src/test/firestoreComercio.test.ts src/test/seoFase1.test.ts`
Expected: PASS. Si `seoFase1` falla por el 500 preexistente de `/api/sitemap`, verifica que el fallo sea el mismo de antes y no un import roto.

Run: `npm run typecheck` → EXIT 0.
Run: `npx eslint src/App.tsx src/pages/MiSeleccionPage.tsx src/components/seleccion/CarritoPanel.tsx src/components/seleccion/FavoritosPanel.tsx src/hooks/useFavoritosSupabase.ts src/lib/firestore/favoritos.ts src/test/miSeleccion.test.tsx src/test/favoritosLocal.test.tsx` → sin errores nuevos (solo warnings preexistentes de `App.tsx`).

- [ ] **Step 5: Build and manual route check**

Run: `npm run build` → EXIT 0.
Run: `npm run dev`, abrir `http://localhost:3000/carrito` y `/favoritos`: deben redirigir a `/mi-seleccion?tab=carrito` y `?tab=favoritos`. Verificar en móvil (ancho < 768px) que la barra inferior cambia de pestaña y que el botón de WhatsApp sigue visible por encima.

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/test/carritoStock.test.tsx src/test/iconosSVG.test.tsx src/test/seoFase1.test.ts
git commit -m "feat(seleccion): rutas /mi-seleccion y retiro de modales flotantes"
```

---

## Self-Review

- **Cobertura del diseño:** favoritos local-first (Task 1), paneles de carrito/favoritos con stock y guardados (Task 2), pestañas Chrome y barra inferior (Task 3), rutas y retiro de modales (Task 4). La sincronización de favoritos de invitado al iniciar sesión está en Task 1, Step 4.
- **Consistencia de nombres:** `escribirFavorito`, `useFavoritosSupabase`, `MiSeleccionPage`, `CarritoPanel`, `FavoritosPanel` se usan igual en todas las tareas.
- **Riesgos cubiertos:** Firestore caído (test de error en Task 1), stock 0 (Task 2), rutas antiguas (Task 4), solapamiento de la barra móvil (padding `pb-28` y burbuja de WhatsApp existente en `bottom-20`).
