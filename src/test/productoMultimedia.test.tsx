import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("../contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    moneda: "USD",
    toggle: vi.fn(),
    cargando: false,
    convertir: (n: number) => n,
  }),
  formatearPrecioDual: (n: number) => ({ grande: `$${n}.00`, pequeño: `Bs. ${n}` }),
}));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  deleteDoc: vi.fn(),
  doc: vi.fn(() => ({})),
  onSnapshot: vi.fn(),
  query: vi.fn(),
  serverTimestamp: vi.fn(() => "timestamp"),
  setDoc: vi.fn(async () => undefined),
  updateDoc: vi.fn(),
  where: vi.fn(),
}));

import DetalleModal from "../components/DetalleModal";
import type { Producto } from "../types";
import { guardarProducto, mapearProducto } from "../lib/firestore/productos";
import { setDoc } from "firebase/firestore";

afterEach(() => {
  cleanup();
  vi.mocked(setDoc).mockClear();
});

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Baño de oro 18k",
  descripcion: "Rosario artesanal con cuentas de cristal.",
  imagen: "/cover.jpg",
  imagenes: ["/cover.jpg", "/detalle.jpg", "/dorso.jpg"],
  valoraciones: [
    { autor: "Ana", estrellas: 5, comentario: "Hermoso", fecha: "2026-01-01" },
    { autor: "Luis", estrellas: 4 },
  ],
  stock: 3,
};

describe("detalle multimodal", () => {
  it("usa la misma superficie vino oscuro y bordes suaves que la tarjeta", () => {
    render(<DetalleModal producto={producto} onClose={vi.fn()} />);
    const modal = screen.getByTestId("detalle-modal");
    expect(modal.className).toContain("bg-[#1F1018]");
    expect(modal.className).toContain("rounded-lg");
    expect(modal.className).toContain("border-oro-400/30");
    expect(screen.getByText(/ROSARIO LUZ DE MARÍA/i)).not.toBeNull();
    expect(screen.getByText("Baño de oro 18k")).not.toBeNull();
    expect(screen.getByText(/bendición/i)).not.toBeNull();
  });

  it("muestra miniaturas de la galería y navega entre imágenes", () => {
    render(<DetalleModal producto={producto} onClose={vi.fn()} />);
    const miniaturas = screen.getAllByTestId("miniatura");
    expect(miniaturas).toHaveLength(3);
    expect(screen.getByTestId("imagen-principal").getAttribute("src")).toBe("/cover.jpg");

    fireEvent.click(screen.getByRole("button", { name: "Ver imagen 2 de 3" }));
    expect(screen.getByTestId("imagen-principal").getAttribute("src")).toBe("/detalle.jpg");

    fireEvent.click(screen.getByRole("button", { name: "Imagen siguiente" }));
    expect(screen.getByTestId("imagen-principal").getAttribute("src")).toBe("/dorso.jpg");

    fireEvent.click(screen.getByRole("button", { name: "Imagen anterior" }));
    expect(screen.getByTestId("imagen-principal").getAttribute("src")).toBe("/detalle.jpg");
  });

  it("usa imagen como portada cuando no hay imagenes", () => {
    render(<DetalleModal producto={{ ...producto, imagenes: undefined }} onClose={vi.fn()} />);
    expect(screen.getByTestId("imagen-principal").getAttribute("src")).toBe("/cover.jpg");
    expect(screen.queryAllByTestId("miniatura")).toHaveLength(0);
  });

  it("renderiza valoraciones con estrellas SVG, promedio y cantidad", () => {
    const { container } = render(<DetalleModal producto={producto} onClose={vi.fn()} />);
    const estrellas = screen.getAllByTestId("estrella");
    expect(estrellas.length).toBeGreaterThanOrEqual(10);
    expect(estrellas.every((e) => e.tagName.toLowerCase() === "svg")).toBe(true);
    expect(container.textContent).not.toContain("★");
    expect(container.textContent).not.toContain("⭐");

    expect(screen.getByTestId("promedio-valoraciones").textContent).toBe("4.5");
    expect(screen.getByTestId("cantidad-valoraciones").textContent).toContain("2 valoraciones");
    expect(screen.getByText("Ana")).not.toBeNull();
    expect(screen.getByText("Hermoso")).not.toBeNull();
    expect(screen.getByText("Luis")).not.toBeNull();
    expect(screen.getAllByTestId("valoracion")).toHaveLength(2);
  });

  it("conserva las acciones de carrito y WhatsApp en verde", () => {
    render(<DetalleModal producto={producto} onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: /agregar al carrito/i })).not.toBeNull();
    const whatsapp = screen.getByRole("link", { name: "Pedir por WhatsApp" });
    expect(whatsapp.className).toContain("bg-emerald-600");
    expect(whatsapp.querySelector("svg")).not.toBeNull();
    expect(whatsapp.querySelector('path[d^="M20.5 11.5"]')).not.toBeNull();
  });
});

describe("mapeo de Firestore con multimedia", () => {
  it("preserva imagenes y valoraciones al leer un documento", () => {
    const mapeado = mapearProducto({
      id: "p-2",
      nombre: "Medalla",
      categoria: "medallas",
      precio: 349,
      material: "Oro laminado",
      descripcion: "Medalla de la Virgen",
      imagen: "/cover.jpg",
      imagenes: ["/cover.jpg", "/reverso.jpg"],
      valoraciones: [{ autor: "Ana", estrellas: 5, comentario: "Excelente" }],
      stock: 2,
      activo: true,
    });

    expect(mapeado.imagen).toBe("/cover.jpg");
    expect(mapeado.imagenes).toEqual(["/cover.jpg", "/reverso.jpg"]);
    expect(mapeado.valoraciones?.[0]).toMatchObject({
      autor: "Ana",
      estrellas: 5,
      comentario: "Excelente",
    });
  });

  it("guardarProducto persiste imagenes y valoraciones", async () => {
    await guardarProducto({
      ...producto,
      imagenes: ["/cover.jpg", "/detalle.jpg", "/dorso.jpg"],
      valoraciones: [{ autor: "Ana", estrellas: 5, comentario: "Hermoso" }],
    });

    expect(setDoc).toHaveBeenCalledTimes(1);
    const payload = vi.mocked(setDoc).mock.calls[0][1] as Record<string, unknown>;
    expect(payload.imagenes).toEqual(["/cover.jpg", "/detalle.jpg", "/dorso.jpg"]);
    expect(payload.valoraciones).toEqual([{ autor: "Ana", estrellas: 5, comentario: "Hermoso" }]);
  });
});
