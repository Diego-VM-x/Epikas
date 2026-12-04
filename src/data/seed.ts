import type { Producto } from "../types";

export const SEMILLA: Producto[] = [
  {
    id: "rosario-luz-de-maria",
    nombre: "Rosario Luz de María",
    categoria: "rosarios",
    precio: 549,
    material: "Acero inoxidable · cuentas · cordón de tela",
    descripcion:
      "Rosario de cinco misterios armado a mano con cuentas y detalles de acero inoxidable. El centro lleva la medalla de la Virgen y un crucifijo sencillo. Una pieza pensada para acompañar la oración diaria.",
    imagen:
      "https://image.qwenlm.ai/generated-images/4a2ce06d-c89a-465a-8c5c-76d7a5e47849/_result.png",
    imagenes: [
      "https://image.qwenlm.ai/generated-images/4a2ce06d-c89a-465a-8c5c-76d7a5e47849/_result.png",
      "https://image.qwenlm.ai/generated-images/faa01c03-487b-4c1c-8784-f71f98f3e6db/_result.png",
    ],
    valoraciones: [
      {
        autor: "María G.",
        estrellas: 5,
        comentario: "Quedó preciosa. La repetiré para regalar.",
        fecha: "2026-02-14",
      },
      {
        autor: "Carmen R.",
        estrellas: 4,
        comentario: "Muy buena terminación.",
        fecha: "2026-03-02",
      },
    ],
    stock: 6,
    materialGrupo: "cuentas",
    ocasion: ["devocion"],
    favorito: true,
  },
  {
    id: "medalla-virgen-milagrosa",
    nombre: "Medalla Virgen Milagrosa",
    categoria: "medallas",
    precio: 349,
    material: "Acero inoxidable · cinta de tela",
    descripcion:
      "Medalla de la Virgen Milagrosa en acero inoxidable, con relieve sencillo y cinta de tela ajustable. Una devoción clásica para llevar cerca del corazón o para regalar en un bautizo.",
    imagen:
      "https://image.qwenlm.ai/generated-images/faa01c03-487b-4c1c-8784-f71f98f3e6db/_result.png",
    imagenes: [
      "https://image.qwenlm.ai/generated-images/faa01c03-487b-4c1c-8784-f71f98f3e6db/_result.png",
      "https://image.qwenlm.ai/generated-images/5699feec-e3bf-46b1-9c8b-570ef8c8b939/_result.png",
    ],
    valoraciones: [
      {
        autor: "Ana V.",
        estrellas: 5,
        comentario: "El detalle del bautizo fue perfecto.",
        fecha: "2026-01-20",
      },
    ],
    stock: 4,
    materialGrupo: "acero",
    ocasion: ["bautizo", "devocion"],
  },
  {
    id: "anillo-cruz-benedictina",
    nombre: "Anillo Cruz Benedictina",
    categoria: "anillos",
    precio: 429,
    material: "Acero inoxidable",
    descripcion:
      "Banda de acero inoxidable con una cruz latina grabada. Disponible en varias tallas; al pedir indica la tuya por WhatsApp. Un recordatorio discreto de la fe para todos los días.",
    imagen:
      "https://image.qwenlm.ai/generated-images/4ae093a5-fc13-49cc-9d9b-101e836e2e10/_result.png",
    stock: 3,
    materialGrupo: "acero",
    ocasion: ["devocion"],
    nuevo: true,
  },
  {
    id: "pulsera-perlas-de-nazaret",
    nombre: "Pulsera Nazaret",
    categoria: "pulseras",
    precio: 329,
    material: "Cuentas · dije de acero · hilo de tela",
    descripcion:
      "Pulsera armada a mano con cuentas y un pequeño dije de acero. Delicada para la muñeca y pensada para primera comunión, confirmación o como detalle de damas en una boda religiosa.",
    imagen:
      "https://image.qwenlm.ai/generated-images/e6605f4c-5e00-4e32-b125-7294a97c9324/_result.png",
    imagenes: [
      "https://image.qwenlm.ai/generated-images/e6605f4c-5e00-4e32-b125-7294a97c9324/_result.png",
      "https://image.qwenlm.ai/generated-images/aa7f18d5-a9ef-421a-94fa-c9d7742686e2/_result.png",
    ],
    valoraciones: [
      { autor: "Luis P.", estrellas: 5, fecha: "2026-04-11" },
      {
        autor: "Rocío M.",
        estrellas: 4,
        comentario: "Ideal para la comunión.",
        fecha: "2026-04-18",
      },
    ],
    stock: 5,
    materialGrupo: "cuentas",
    ocasion: ["comunion", "confirmacion", "boda"],
    favorito: true,
  },
  {
    id: "collar-crucifijo-de-san-benito",
    nombre: "Collar Crucifijo de San Benito",
    categoria: "collares",
    precio: 499,
    material: "Acero inoxidable · cordón de tela",
    descripcion:
      "Crucifijo de protección con la medalla de San Benito, sobre cordón de tela de 50 cm. Una pieza de devoción sencilla, terminada a mano en nuestro taller.",
    imagen:
      "https://image.qwenlm.ai/generated-images/bfbd4903-d24a-4d0a-b2a9-c38f84cca419/_result.png",
    stock: 2,
    materialGrupo: "acero",
    ocasion: ["devocion"],
  },
  {
    id: "anillo-nuestra-senora",
    nombre: "Anillo Corona de María",
    categoria: "anillos",
    precio: 459,
    material: "Acero inoxidable",
    descripcion:
      "Anillo de acero inoxidable con la corona de la Virgen grabada en relieve alrededor de la banda. Tallas disponibles bajo pedido por WhatsApp.",
    imagen:
      "https://image.qwenlm.ai/generated-images/fbb71c53-3d0b-4788-abd8-ce3a106db24c/_result.png",
    stock: 0,
    materialGrupo: "acero",
    ocasion: ["devocion"],
  },
  {
    id: "rosario-de-olivo",
    nombre: "Rosario Cordón de Fe",
    categoria: "rosarios",
    precio: 289,
    material: "Cuentas · cordón de tela · tau de acero",
    descripcion:
      "Rosario de pulsera con cuentas ensartadas a mano, nudos de tela y un pequeño tau de acero. Práctico para rezarlo en cualquier lugar y fácil de llevar en el bolso.",
    imagen:
      "https://image.qwenlm.ai/generated-images/03548e33-97f6-417a-8583-70730cc21b30/_result.png",
    stock: 7,
    materialGrupo: "cuentas",
    ocasion: ["devocion"],
    nuevo: true,
  },
  {
    id: "medalla-san-benito",
    nombre: "Medalla de San Benito",
    categoria: "medallas",
    precio: 319,
    material: "Acero inoxidable · cordón de tela",
    descripcion:
      "La cruz de San Benito con su diseño tradicional en relieve, sobre cordón de tela de 42 cm. La medalla de protección más conocida de la Iglesia, en una versión sencilla para el día a día.",
    imagen:
      "https://image.qwenlm.ai/generated-images/5699feec-e3bf-46b1-9c8b-570ef8c8b939/_result.png",
    stock: 4,
    materialGrupo: "acero",
    ocasion: ["devocion"],
    favorito: true,
  },
  {
    id: "collar-sagrado-corazon",
    nombre: "Collar Sagrado Corazón",
    categoria: "collares",
    precio: 479,
    material: "Acero inoxidable · cuentas",
    descripcion:
      "El Sagrado Corazón con su llama y rayos, acompañado de cuentas ensartadas a mano. Cordón ajustable de 40 a 45 cm. Una pieza sencilla para quien vive esta devoción.",
    imagen:
      "https://image.qwenlm.ai/generated-images/aa7f18d5-a9ef-421a-94fa-c9d7742686e2/_result.png",
    stock: 2,
    materialGrupo: "acero",
    ocasion: ["devocion"],
    nuevo: true,
  },
];
