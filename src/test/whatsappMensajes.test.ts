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
  material: "Baño de oro 18k · cuentas de cristal",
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
    material: "Plata .925",
    cantidad: "12 piezas",
    grabado: "Santiago · 12.Oct.2026",
    whatsapp: "+58 424 123 4567",
  }),
];

describe("mensajes de WhatsApp", () => {
  it("todos los mensajes empiezan con Hola Epikas 🙏 y contienen exactamente un emoji", () => {
    for (const mensaje of mensajes) {
      expect(mensaje.startsWith("Hola Epikas 🙏")).toBe(true);
      expect(mensaje.match(/\p{Extended_Pictographic}/gu) ?? []).toHaveLength(1);
    }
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
    expect(mensaje).toContain("*Subtotal: Bs. 1.098,00*");
    expect(mensaje.match(/\?/g) ?? []).toHaveLength(1);
  });
});
