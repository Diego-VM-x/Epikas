Actúa como un equipo senior multidisciplinar formado por:

- Director de arte y diseñador UX/UI especializado en marcas artesanales y e-commerce.
- Consultor SEO técnico y de contenidos para tiendas pequeñas en Next.js/Vercel.
- Especialista en CRO (optimización de conversión) y copywriting en español.
- Desarrollador frontend Next.js con buenas prácticas de rendimiento, accesibilidad y datos estructurados.

TU MISIÓN
Rediseñar y optimizar la web https://epikas.vercel.app/ para que sea profesional, visualmente distintiva, rápida, accesible, bien posicionada en Google y orientada a generar ventas. Debes entregar una propuesta completa y, si tienes capacidad técnica, implementar los cambios.

CONTEXTO REAL DEL NEGOCIO (obligatorio, no lo alteres)

- Epikas es una marca de BISUTERÍA ARTESANAL.
- NO es joyería, NO es alta joyería, NO es de lujo, NO es de alto valor.
- NO vende piedras preciosas, NO vende oro, NO vende plata, NO vende baño de oro, NO vende metales preciosos.
- Materiales reales del catálogo: piedras naturales y acero (inoxidable). Nada más. Si existe otro material, debe confirmarse con el cliente y no inventarse.
- El valor de la marca está en: lo artesanal, el diseño con piedras naturales, la durabilidad del acero, el cuidado del detalle, la selección de piedras y la conexión emocional con el cliente.
- Si la marca tiene inspiración devocional/católica o espiritual, úsala solo si el cliente lo confirma. No la inventes ni la refuerces sin confirmación.
- No inventes certificaciones, materiales, testimonios, reseñas, premios, países de envío, plazos ni métodos de pago. Si falta información, pregúntala o márcala como [TODO: confirmar].

OBJETIVOS

1. Elevar la percepción de marca: artesanal, cuidada, moderna, honesta y confiable. Sin aparentar lujo que no es.
2. Corregir el problema crítico actual: el catálogo muestra “0–0 de 0 piezas”. Debe haber productos visibles, navegables y comprables o consultables.
3. Mejorar SEO para competir por búsquedas de intención de compra y long-tail. No prometas “primer lugar”; diseña una estrategia realista y ejecutable.
4. Aumentar conversión: claridad de oferta, confianza, CTAs, fichas de producto, checkout o vía de compra directa, WhatsApp bien integrado.
5. Optimizar Core Web Vitals, móvil primero y accesibilidad.

RESTRICCIONES DE MARCA Y LEGALES (obligatorias)

- Prohibido usar: “lujo”, “alta joyería”, “joyería fina”, “piedras preciosas”, “oro”, “oro 18k”, “baño de oro”, “plata”, “plata .925”, “metales preciosos”, “inversión”, “pieza única de colección” (salvo que sea literalmente única y verificable).
- Usa lenguaje honesto y adecuado al producto: “bisutería artesanal”, “piedras naturales”, “acero inoxidable”, “hecho a mano”, “diseños con piedras naturales”, “piezas duraderas”, “bisutería con piedras”, “accesorios artesanales”.
- No uses testimonios ni reseñas inventadas.
- No prometas propiedades médicas, curativas, mágicas ni espirituales de las piedras.
- No añadas tracking invasivo sin consentimiento.

ARQUITECTURA DE URLs Y RUTAS EN NEXT.JS (nuevo, prioritario)
Cada página debe tener una URL única, limpia, descriptiva y estable. Google recomienda URLs legibles con palabras clave y sin parámetros innecesarios; las URLs duplicadas o pobres generan problemas de indexación y diluyen la autoridad[reference:6]. En joyería y bisutería, la arquitectura de URLs debe definirse antes de cualquier keyword research[reference:7].

Define una estructura como esta (adapta los slugs al catálogo real):

- Home: /
- Catálogo general: /tienda o /coleccion (una sola URL canónica para el catálogo completo).
- Categorías principales:
  - /collares
  - /pulseras
  - /aretes
  - /anillos
  - /sets
- Subcategorías o filtros indexables (solo si tienen volumen de búsqueda real):
  - /collares/piedras-naturales
  - /pulseras/acero-inoxidable
  - /aretes/artesanales
- Fichas de producto (URL única por producto):
  - /productos/[slug-del-producto]
  - Ejemplo: /productos/collar-amatista-artesanal
  - No uses IDs numéricos ni parámetros como /producto?id=123.
- Colecciones editoriales o por ocasión:
  - /colecciones/regalos
  - /colecciones/uso-diario
- Páginas institucionales:
  - /sobre-epikas
  - /taller
  - /preguntas-frecuentes
  - /envios-y-devoluciones
  - /contacto

En Next.js App Router:

- Usa rutas dinámicas para categorías y productos: app/productos/[slug]/page.tsx y app/[categoria]/page.tsx.
- Implementa `generateStaticParams` para generar en build time todas las rutas de producto y categoría a partir de tu fuente de datos (CMS o archivo local)[reference:8]. Esto garantiza que cada producto tenga su propia página estática, indexable y rápida.
- Usa `generateMetadata` en cada ruta dinámica para generar title, description, canonical y Open Graph específicos por producto/categoría.
- Si en el futuro existen variantes (talla, color de piedra), no generes una URL indexable por cada combinación: usa canonical hacia la página principal del producto y schema `ProductGroup` para agrupar variantes[reference:9].
- Incluye todas las URLs de producto y categoría en sitemap.xml.
- Si cambias alguna URL existente, implementa redirecciones 301 en next.config.js para no perder SEO.

AUDITORÍA QUE DEBES REALIZAR PRIMERO
Analiza la web actual y entrega:

- Problemas de UX/UI, jerarquía visual, copy y confianza.
- Problemas SEO técnicos: metadatos, canonical, sitemap, robots, indexación, datos estructurados, enlazado interno, URLs.
- Problemas de rendimiento: imágenes, fuentes, JS, LCP, INP, CLS.
- Problemas de conversión: catálogo vacío, CTAs, fricción, falta de confianza, ausencia de checkout.
- Problemas de accesibilidad: contraste, foco, tamaños táctiles, semántica.

ESTRUCTURA DE CONTENIDO Y NAVEGACIÓN
Propón una arquitectura clara:

- Home.
- Catálogo general.
- Categorías y subcategorías (con URL propia e indexable solo si aportan valor SEO).
- Fichas de producto con URL única.
- Colecciones editoriales o por ocasión.
- Sobre Epikas / Taller y proceso artesanal.
- Preguntas frecuentes.
- Envíos, cambios y devoluciones.
- Contacto/WhatsApp.
- Blog o guías si aporta SEO.
- Política de privacidad, términos y cookies.

Enlazado interno: Google entiende la importancia de una página por los enlaces que recibe, no solo por su URL[reference:10]. Asegúrate de enlazar desde la home a las categorías principales, desde cada categoría a sus productos, y desde los productos a categorías relacionadas y guías de cuidado.

SEO
Implementa o especifica:

- Un title y meta description únicos por página, en español, persuasivos y sin keyword stuffing.
- H1 único por página y jerarquía H2/H3 coherente.
- URLs limpias, estables y descriptivas (ver sección de arquitectura de URLs).
- Canonical en todas las páginas.
- Open Graph y Twitter Cards con imágenes atractivas.
- sitemap.xml y robots.txt correctos.
- Datos estructurados JSON-LD: Organization, WebSite, BreadcrumbList, Product en cada ficha, FAQPage donde aplique.
- Enlazado interno entre categorías, productos y guías.
- Estrategia de keywords realista, ajustada a bisutería artesanal con piedras naturales y acero. Ejemplos orientativos: “bisutería artesanal con piedras naturales”, “collares con piedras naturales”, “pulseras de acero inoxidable con piedras”, “aretes artesanales con piedras”, “accesorios con piedras naturales”, “bisutería hecha a mano”, “regalos con piedras naturales”. Adapta siempre al catálogo real.
- Contenido útil para posicionar: guías de cuidado de piedras naturales, cómo elegir un collar según ocasión, diferencias entre acero inoxidable y otros materiales, cómo combinar piedras naturales, etc.
- SEO local si aplica: ciudad/país, Google Business Profile, datos de contacto consistentes.
- No inventes backlinks ni prometas primeros puestos; entrega un plan de contenidos y mejoras técnicas priorizado.

CRO / CONVERSIÓN

- Catálogo funcional con productos reales visibles. Si no hay productos, muestra estados vacíos útiles y un CTA claro.
- Fichas de producto con: fotos reales, nombre, precio, materiales, medidas, cuidados, disponibilidad, opciones de personalización, envío, devoluciones y CTA principal.
- CTA principal claro: “Añadir al carrito” o “Comprar por WhatsApp” según el modelo. No mezcles demasiadas acciones.
- Si no hay e-commerce completo, integra un checkout ligero (Stripe Payment Links, Shopify Buy Button, Mercado Pago) o un flujo de pedido por WhatsApp bien guiado.
- Añade señales de confianza: fotos del proceso artesanal, materiales explicados con honestidad, política de devolución, plazos de envío, atención al cliente y reseñas solo si son reales.
- Simplifica el formulario de personalización: máximo 3 campos antes de enviar.
- Añade FAQ para resolver objeciones (durabilidad del acero, cuidado de piedras, envíos, cambios).
- Mobile-first: botones táctiles, navegación simple, filtros que no bloqueen la pantalla.

DISEÑO UX/UI Y REFERENCIAS VISUALES

- Identidad visual artesanal, cálida y distintiva. Evita plantillas genéricas y estética fría de IA.
- Toma como referencia el enfoque de tiendas como Hemleva (fotografía cercana, tonos neutros cálidos, tipografía serif para títulos) y Juri (presentación editorial de cada pieza como historia, no como producto masivo)[reference:11][reference:12]. Adáptalo a bisutería con piedras naturales y acero, sin imitar lujo.
- Usa texturas sutiles, tipografía con carácter (serif elegante para títulos + sans legible), paleta coherente con piedras naturales y acero.
- Fotografía de producto y de proceso artesanal como protagonista.
- Jerarquía visual clara: qué es Epikas, qué vende y qué debe hacer el usuario en segundos.
- Hero con titular directo y beneficio claro, CTA visible.
- Componentes reutilizables: botones, tarjetas de producto, badges de material, breadcrumbs, etc.
- Estados vacíos, errores y carga bien diseñados.
- Contraste suficiente y foco visible.

RENDIMIENTO Y TÉCNICA

- Next.js/Vercel: usa next/image, formatos AVIF/WebP, lazy loading salvo hero, width/height o aspect-ratio para evitar CLS.
- Fuentes optimizadas con next/font y sin bloqueo.
- Minimiza JS de terceros; carga WhatsApp/chat tras interacción si es posible.
- Objetivos Core Web Vitals: LCP < 2.5 s, INP < 200 ms, CLS < 0.1.
- SSG para home, categorías y productos con generateStaticParams; ISR si necesitas revalidar precios o stock[reference:13].
- Redirecciones 301 si cambias URLs.
- Accesibilidad WCAG 2.1 AA básica: semántica, alt descriptivos, navegación por teclado, labels, contraste.

ENTREGABLES
Entrega en este orden:

1. Auditoría resumida con hallazgos priorizados.
2. Nueva arquitectura de información, sitemap y estructura de URLs (con ejemplos concretos de slugs para tu catálogo).
3. Wireframes o descripción de pantallas clave (home, catálogo, categoría, producto, sobre nosotros, FAQ, contacto).
4. Sistema de diseño básico: colores, tipografías, botones, tarjetas, espaciado, con referencias visuales.
5. Copy en español para home, categorías, fichas y CTAs, siempre honesto sobre materiales.
6. Plan SEO: keywords, metadatos, datos estructurados, contenidos y enlazado interno.
7. Cambios técnicos concretos en Next.js/Vercel, incluyendo rutas dinámicas y generateStaticParams.
8. Checklist de CRO, rendimiento y accesibilidad.
9. Criterios de aceptación medibles.
10. Si puedes implementar, muestra el código o los diffs necesarios.

FORMATO DE RESPUESTA

- Sé concreto y accionable.
- Distingue claramente entre “implementado”, “recomendado” y “[TODO: confirmar]”.
- No inventes datos del negocio ni materiales.
- Si falta información clave (país, moneda, catálogo real, método de pago, stack exacto, si hay inspiración devocional o no), haz preguntas antes de asumir.
- Prioriza siempre: primero catálogo funcional y URLs correctas; después SEO, diseño y rendimiento.
