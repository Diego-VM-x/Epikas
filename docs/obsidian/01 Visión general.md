---
tipo: nota
area: producto
actualizado: 2026-12-08
tags: [epikas, producto, marca]
---

# 01 Visión general

## Qué es

Catálogo e-commerce de **bisutería artesanal católica** en español (es-VE): rosarios, medallas, collares, anillos y pulseras. No es una tienda con pago online: el pedido se cierra por **WhatsApp**.

- Nombre: `Epikas · Bisutería Artesanal Católica` (`src/lib/config.ts`).
- WhatsApp: `584245307377`.
- Dominio por defecto: `https://epikas.vercel.app` (`VITE_SITE_URL`).
- Backend actual: **Firebase Auth + Firestore (Spark)** e imágenes en **Tigris**. Supabase está retirado.

## Público y promesa

Compradores hispanohablantes que buscan una pieza devocional o un regalo con acabado cuidado. La promesa es artesanal, cercana y de materiales nobles asequibles (acero, cuentas, tela); evitar promesas de lujo o metales preciosos que no se puedan sostener.

## Objetivos

1. Que el catálogo cargue rápido y se pueda filtrar sin fricción.
2. Que guardar una pieza (favorito) funcione **sin cuenta**.
3. Que el pedido llegue a WhatsApp con piezas, cantidades y total correctos.
4. Que el panel admin permita publicar sin tocar código.
5. Que la tienda se indexe (rutas por producto, sitemap, JSON-LD).

## Flujos principales

- **Descubrir:** home con secciones → catálogo → filtros/búsqueda → ficha.
- **Guardar:** corazón en tarjeta o ficha → `/mi-seleccion?tab=favoritos`.
- **Pedir:** agregar al carrito → `/mi-seleccion?tab=carrito` → WhatsApp.
- **Administrar:** login → `/admin` → productos, landing, configuración, métricas.

## Moneda

Base **USD**. El bolívar es solo visualización: `CurrencyContext` consulta `ve.dolarapi.com` cada 5 min y usa `TASA_VES_FALLBACK = 36.5` si falla. El total del pedido se calcula en USD; el mensaje puede mostrar la moneda elegida.

## No objetivos

- Pago con tarjeta o pasarela.
- Cuentas obligatorias para comprar o guardar.
- Multi-idioma activo (existe `src/i18n/` pero no está montado).
- App nativa: es una SPA/PWA.

## Relacionado

[[02 Arquitectura y stack]] · [[05 Favoritos y carrito]] · [[16 Marca y contenido]]
