import { describe, expect, it } from "vitest";
import { enlaceWhatsApp } from "../types";
import {
  mensajeAsesor,
  mensajeCarrito,
  mensajeDetalle,
  mensajeEncargo,
  mensajeObsequio,
  mensajePedido,
  mensajePiezaDestacada,
  mensajeSacramento,
} from "../lib/whatsappMensajes";

const producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios" as const,
  precio: 549,
  material: "Acero inoxidable · piedras naturales",
  descripcion: "Rosario artesanal.",
  imagen: "https://example.com/rosario.webp",
  stock: 6,
};

const mensajes = [
  mensajeEncargo("bautizo"),
  mensajePiezaDestacada(producto.nombre),
  mensajeObsequio(),
  mensajePedido(2, producto.nombre, producto.material, "Bs. 1.098,00"),
  mensajeDetalle(producto.nombre, "Bs. 549,00", 1),
  mensajeCarrito([{ producto, cantidad: 2, precio: "Bs. 1.098,00" }], "Bs. 1.098,00"),
  mensajeAsesor(),
  mensajeSacramento({
    sacramento: "bautizo",
    material: "Acero inoxidable",
    cantidad: "12 piezas",
    grabado: "Santiago · 12.Oct.2026",
    whatsapp: "+58 424 123 4567",
  }),
];

describe("mensajes de WhatsApp", () => {
  it("todos los mensajes empiezan con Hola Epikas o PEDIDO y solo usan emojis compatibles", () => {
    const EMojisCompatibles = /[\u{1F4F1}\u{1F4AC}]/u; // 📱 💬
    for (const mensaje of mensajes) {
      const sinEmoji = mensaje.replace(EMojisCompatibles, "").trimStart();
      expect(sinEmoji.startsWith("Hola Epikas") || sinEmoji.startsWith("PEDIDO")).toBe(true);
      expect(mensaje).not.toContain("🙏");
      // Solo se permiten los emojis compatibles definidos arriba
      const pictografos = mensaje.match(/\p{Extended_Pictographic}/gu) ?? [];
      for (const p of pictografos) {
        expect(EMojisCompatibles.test(p)).toBe(true);
      }
      expect(mensaje).not.toMatch(/asesor sacro/i);
    }
  });

  it("el mensaje del asesor mantiene la finalidad católica sin términos retirados", () => {
    const mensaje = mensajeAsesor();
    expect(mensaje).toMatch(/asesor/i);
    expect(mensaje).toMatch(/encargo personalizado/i);
    expect(mensaje).not.toMatch(/sacro|bendici[oó]n|bendecid[ao]/i);
  });

  it("todos los enlaces usan el número oficial", () => {
    for (const mensaje of mensajes) {
      expect(enlaceWhatsApp(mensaje)).toContain("wa.me/584245307377");
    }
  });

  it("el mensaje del carrito incluye el total y una sola pregunta", () => {
    const mensaje = mensajeCarrito(
      [{ producto, cantidad: 2, precio: "Bs. 1.098,00" }],
      "Bs. 1.098,00",
    );
    expect(mensaje).toContain("*Total: Bs. 1.098,00*");
    expect(mensaje.match(/\?/g) ?? []).toHaveLength(1);
  });
});
