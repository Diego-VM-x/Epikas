/**
 * Textos canónicos de WhatsApp.
 * Reglas: voz clara, emojis compatibles (📱 💬 que WhatsApp renderiza sin problemas)
 * y una pregunta concreta. Se evitan caracteres raros que se vean como �.
 */

export interface ItemCarritoMensaje {
  producto: { nombre: string; material: string };
  cantidad: number;
  precio: string;
}

export interface DatosSacramento {
  categoria?: string;
  motivo?: string;
  tipoPrenda?: string;
  colores?: string;
  materiales?: string;
  descripcion?: string;
  cantidad?: string;
  whatsapp?: string;
  /** Campos legacy, mantenidos para no romper enlaces antiguos. */
  sacramento?: string;
  material?: string;
  grabado?: string;
}

export function mensajeEncargo(ocasion?: string): string {
  return `📱 Hola Epikas, me gustaría un encargo personalizado. ¿Podrían ayudarme a elegir la pieza y el grabado?${ocasion ? ` Mi ocasión es: ${ocasion}.` : ""}`;
}

export function mensajePiezaDestacada(nombre: string): string {
  return `📱 Hola Epikas, me interesa *${nombre}*. ¿Está disponible y cuánto tarda el envío a Venezuela?`;
}

export function mensajeObsequio(): string {
  return "💬 Hola Epikas, quiero consultar un obsequio para un sacramento (bautizo / comunión / boda). ¿Me ayudan a elegir la pieza y el grabado?";
}

export function mensajePedido(
  cantidad: number,
  nombre: string,
  material: string,
  precio: string,
): string {
  return `📱 Hola Epikas, quisiera pedir ${cantidad} × *${nombre}* (${material}, ${precio}). ¿Me confirman disponibilidad y costo de envío? Gracias.`;
}

export function mensajeDetalle(nombre: string, precio: string, cantidad: number): string {
  const pieza = cantidad === 1 ? "pieza" : "piezas";
  return `📱 Hola Epikas, me interesa *${nombre}* (${precio}). Quisiera ${cantidad} ${pieza}. ¿La tienen disponible?`;
}

export function mensajeCarrito(items: ItemCarritoMensaje[], total: string): string {
  const lineas = items.map(
    (i) => `• ${i.producto.nombre} (${i.producto.material}) ×${i.cantidad} — ${i.precio}`,
  );
  return [
    "PEDIDO — Epikas",
    "------------------------------",
    ...lineas,
    "------------------------------",
    `*Total: ${total}*`,
    "",
    "¿Me confirman disponibilidad y forma de pago? Gracias.",
  ].join("\n");
}

export function mensajeAsesor(): string {
  return "💬 Hola Epikas, quisiera hablar con el asesor sobre un encargo personalizado.";
}

export function mensajeSacramento(d: DatosSacramento): string {
  return [
    "📱 Hola Epikas, quisiera cotizar un encargo personalizado:",
    "",
    `• Motivo: ${d.motivo ?? d.sacramento ?? "A definir"}${d.categoria ? ` (${d.categoria})` : ""}`,
    `• Tipo de prenda: ${d.tipoPrenda ?? "A definir"}`,
    `• Colores: ${d.colores ?? "A definir"}`,
    `• Materiales: ${d.materiales ?? d.material ?? "A definir"}`,
    `• Cantidad: ${d.cantidad ?? "1 pieza"}`,
    `• Descripción: ${d.descripcion ?? d.grabado ?? "Sin detalles aún"}`,
    `• Mi WhatsApp: ${d.whatsapp ?? ""}`,
    "",
    "Gracias, quedo atento/a.",
  ].join("\n");
}
