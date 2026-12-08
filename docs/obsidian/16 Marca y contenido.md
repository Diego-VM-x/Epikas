---
tipo: nota
area: contenido
actualizado: 2026-12-08
tags: [epikas, marca, contenido]
---

# 16 Marca y contenido

Fuente de verdad: `README.md`, `docs/marca/ADN-de-marca.md`, `docs/guias/CONFIGURACION-FIREBASE.md`, `docs/guias/INICIO-RAPIDO.md`.

## Identidad

- Bisutería artesanal católica, hecha a mano.
- Materiales que se pueden sostener: **acero, cuentas y tela**. No prometer oro, plata ni piedras preciosas si la pieza no lo es.
- Tono: devocional, cercano y cuidado; sin grandilocuencia ni claims de lujo.
- Paleta: vino (`vino-900/950`), oro (`oro-300/400/500`), marfil (`marfil-50/100`), piedra (`stone-*`).
- Tipografía display para títulos; textos en español de Venezuela.

## Reglas de contenido

1. No inventar testimonios, precios, materiales ni medidas.
2. Cada pieza debe poder describirse con lo que existe en Firestore.
3. Los textos de la landing se editan desde el panel; no hardcodear contenido nuevo.
4. Mantener el español en UI, comentarios y commits.
5. Cuidado con promesas de envío/entrega: se coordinan por WhatsApp.

## Tensiones abiertas

- `docs/propuestas/promp.md` y la propuesta SEO/CRO contradicen la identidad actual. Tratarlos como propuesta.
- La migración a Next.js fue revertida; no reintroducir rutas Next.

## WhatsApp

- Número: `584245307377`.
- Mensajes generados en `src/lib/whatsappMensajes.ts` (asesor y carrito).
- Verde accesible (`emerald-700`) para los CTA.

## Relacionado

[[01 Visión general]] · [[06 Catálogo y producto]] · [[15 Trampas y código heredado]]
