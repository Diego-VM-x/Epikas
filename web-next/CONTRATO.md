# Contrato de la fase de migración Next.js (`web-next/`)

La app Next.js convive con la app Vite actual. Es la **tienda pública indexable**; el panel admin sigue en Vite hasta la siguiente fase.

## Datos honestos (confirmados por el usuario)

- Epikas es **bisutería artesanal católica**.
- Materiales: **piedras naturales y acero inoxidable**. Prohibido: lujo, alta joyería, joyería fina, oro, plata, metales preciosos, piedras preciosas, inversión, “joya” como promesa, bendiciones/propiedades espirituales o médicas.
- No inventar productos, precios, fotos, plazos de envío ni métodos de pago. El catálogo real lo carga el usuario en Firestore; si no hay productos se muestra un estado vacío honesto con CTA a WhatsApp.

## Env vars reutilizadas ( ya existen en Vercel)

`VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_SITE_URL` (opcional, default `https://epikas.vercel.app`), `WHATSAPP_NUMBER` fijo `584245307377`.

## Contrato de código (no cambiar firmas)

`src/lib/productos.ts`:

```ts
export interface ProductoWeb {
  id: string;
  slug: string;
  nombre: string;
  categoria: string;
  precio: number;
  material: string;
  descripcion: string;
  imagen: string;
  imagenes: string[];
  stock: number;
  disponible: boolean;
}
export const CATEGORIAS_WEB: { id: string; nombre: string; descripcion: string }[]; // rosarios, medallas, anillos, pulseras, collares
export async function obtenerProductos(): Promise<ProductoWeb[]>;
export function urlImagen(url: string): string; // Tigris -> /api/image?key=...
```

`src/lib/schema.ts`:

```ts
export function organizationSchema(): Record<string, unknown>;
export function websiteSchema(): Record<string, unknown>;
export function productoSchema(p: ProductoWeb): Record<string, unknown>;
export function breadcrumbSchema(items: { nombre: string; url: string }[]): Record<string, unknown>;
```

`src/components/SiteHeader.tsx`, `SiteFooter.tsx`, `WhatsAppCTA.tsx`, `ProductCard.tsx` (props `{ producto: ProductoWeb }`).

## Rutas App Router

`/`, `/tienda`, `/productos/[slug]`, `/[categoria]`, `/sobre-epikas`, `/preguntas-frecuentes`, `/envios-y-devoluciones`, `/contacto`, `/privacidad`, `/terminos`, `/sitemap.xml`, `/robots.txt`, `/api/image`.

## Reglas

- `generateStaticParams` para productos y categorías; `generateMetadata` con canonical, OG y Twitter por ruta.
- HTML servido por servidor con contenido real (no SPA vacía).
- Imágenes con `next/image` (`unoptimized` cuando la URL sea `/api/image?...`).
- Sin emojis; iconos SVG; superficies vino `#14050B`/`#1F1018`, marfil `#FDFBF7`, acento piedra `#8a6d1f`; esquinas suaves `rounded-lg`.
- Accesibilidad: un H1 por página, H2/H3 ordenados, botones ≥44px, foco visible, contraste AA.
- No añadir dependencias fuera de `next`, `react`, `react-dom`, `typescript`, `@types/*`. El cliente Firebase se lee por REST en build; no se añade firebase-admin.
