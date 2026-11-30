# Diseño acordado — Fase 1 (Vite, SEO/CRO/copy honesto)

## Intento

Rediseñar la web de Epikas para que sea una bisutería **artesanal católica** honesta: piedras naturales y acero inoxidable, sin lenguaje de lujo, oro, plata, metales preciosos, inversión ni propiedades espirituales/médicas. Preparar el terreno para migrar a Next.js por fases.

## Decisiones del usuario (2026-11-30)

1. Identidad: **piedras/acero, pero sí católica**. Se mantiene la inspiración devocional, se eliminan lujo, metales preciosos y bendiciones/resultados no verificables.
2. Stack: **migración a Next.js por fases**. Esta fase se ejecuta sobre Vite + React Router sin migrar aún el panel admin.
3. Catálogo: el usuario cargará los **productos reales**. No se inventan productos, precios ni fotos; mientras tanto se muestran estados vacíos honestos con CTA a WhatsApp.

## Alcance de la fase 1

- Copy y metadatos honestos en todo el sitio (título, descripción, H1, segmentos de confianza, colecciones, WhatsApp, pie legal).
- Catálogo sin contadores engañosos (`0–0 de 0`) y con estado vacío útil; un solo CTA principal por ficha.
- SEO: canonical por producto, metadatos dinámicos, JSON-LD con disponibilidad/precio reales, sitemap dinámico preparado para los productos reales.
- Accesibilidad: encabezados ordenados, `label` en selects, contraste y foco.
- Base visual artesanal (superficies cálidas, acento piedra, foto protagonista), sin promesas de lujo.
- Tests actualizados; suite, typecheck, lint y build en verde; deploy a `test`, `master` y producción.

## No incluido en esta fase

- Migración completa a App Router (`generateStaticParams`, ISR, `next/image`, `next/font`).
- Checkout de pago real (se mantiene carrito + WhatsApp hasta confirmar método).
- Contenido nuevo (guías, FAQ completa, blog) hasta tener datos reales.

## Riesgos

- Registros antiguos de Firestore pueden contener oro/plata/lujo: se sanea en la capa de lectura.
- El único producto público actual («test») debe ser reemplazado por datos reales del usuario.
- El panel admin sigue en Vite: la futura migración debe preservar la fuente de datos Firestore.
