import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ addItem: vi.fn() }));

vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: mocks.addItem }) }));
vi.mock("../contexts/CurrencyContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CurrencyContext")>();
  return {
    ...actual,
    useCurrency: () => ({
      moneda: "USD",
      toggle: vi.fn(),
      cargando: false,
      convertir: (n: number) => ({ usd: n, ves: n * 36.5 }),
    }),
  };
});
vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/galeria", () => ({
  urlImagen: (url: string) => `/proxy?src=${encodeURIComponent(url)}`,
  subirImagenAGaleria: vi.fn(async () => "https://tigris.example/nueva.webp"),
}));

import ColeccionesHistorias from "../components/ColeccionesHistorias";
import type { ColeccionConfig } from "../lib/colecciones";
import type { Producto } from "../types";

const productos: Producto[] = [
  {
    id: "p1",
    nombre: "Rosario Luz",
    categoria: "rosarios",
    precio: 549,
    material: "Oro laminado",
    descripcion: "Rosario artesanal de cristal.",
    imagen: "/uno.webp",
    stock: 3,
  },
  {
    id: "p2",
    nombre: "Medalla Esperanza",
    categoria: "medallas",
    precio: 329,
    material: "Plata .925",
    descripcion: "Medalla devocional en relieve.",
    imagen: "/dos.webp",
    stock: 2,
  },
];

const coleccion = {
  id: "rosarios",
  tipo_prenda: "rosarios",
  nombre: "Rosarios de Gala",
  subtitulo: "Cristal Checo & Oro",
  descripcion: "Piezas para la oración diaria.",
  imagen: "/coleccion.webp",
  producto_ids: ["p1", "id-inexistente", "p2"],
} as ColeccionConfig & { producto_ids: string[] };

const EMOJI = /\p{Extended_Pictographic}/u;

function renderHistoria(
  config: ColeccionConfig & { producto_ids?: string[] } = coleccion,
  onVerProducto = vi.fn(),
) {
  return render(
    <ColeccionesHistorias
      coleccion={config}
      productos={productos}
      onClose={vi.fn()}
      onVerProducto={onVerProducto}
    />,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  document.body.style.overflow = "";
});

describe("visor de historias de colecciones", () => {
  it("avanza al siguiente producto seleccionado después de 5 segundos", () => {
    renderHistoria();

    expect(screen.getByTestId("historia-coleccion")).not.toBeNull();
    expect(screen.getByText("Rosario Luz")).not.toBeNull();
    expect(screen.queryByText("Medalla Esperanza")).toBeNull();

    act(() => vi.advanceTimersByTime(5000));

    expect(screen.getByText("Medalla Esperanza")).not.toBeNull();
    expect(screen.queryByText("Rosario Luz")).toBeNull();

    // El visor se detiene en la última pieza: no da otra vuelta ni muestra vacío.
    act(() => vi.advanceTimersByTime(15000));
    expect(screen.getByText("Medalla Esperanza")).not.toBeNull();
    expect(screen.getAllByTestId("historia-segmento")).toHaveLength(2);
  });

  it("los botones anterior y siguiente navegan sin pasar de los extremos", () => {
    renderHistoria();

    fireEvent.click(screen.getByTestId("historia-siguiente"));
    expect(screen.getByText("Medalla Esperanza")).not.toBeNull();

    fireEvent.click(screen.getByTestId("historia-siguiente"));
    expect(screen.getByText("Medalla Esperanza")).not.toBeNull();

    fireEvent.click(screen.getByTestId("historia-anterior"));
    expect(screen.getByText("Rosario Luz")).not.toBeNull();

    fireEvent.click(screen.getByTestId("historia-anterior"));
    expect(screen.getByText("Rosario Luz")).not.toBeNull();
  });

  it("cierra con Escape y con el botón de cerrar", () => {
    const onClose = vi.fn();
    render(<ColeccionesHistorias coleccion={coleccion} productos={productos} onClose={onClose} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar historia" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("pausa el avance automático al pasar el cursor por el panel", () => {
    renderHistoria();

    fireEvent.mouseEnter(screen.getByTestId("historia-coleccion"));
    act(() => vi.advanceTimersByTime(12000));
    expect(screen.getByText("Rosario Luz")).not.toBeNull();

    fireEvent.mouseLeave(screen.getByTestId("historia-coleccion"));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("Medalla Esperanza")).not.toBeNull();
  });

  it("muestra un estado vacío cuando el administrador no eligió productos", () => {
    renderHistoria({ ...coleccion, producto_ids: [] });

    expect(screen.getByTestId("historia-coleccion")).not.toBeNull();
    expect(screen.getByText("Esta colección aún no tiene piezas")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Cerrar historia" })).not.toBeNull();
    expect(document.body.textContent).not.toMatch(EMOJI);
  });

  it("ofrece agregar al carrito, pedir por WhatsApp y ver el detalle", () => {
    const onVerProducto = vi.fn();
    renderHistoria(coleccion, onVerProducto);

    const agregar = screen.getByRole("button", { name: /agregar al carrito/i });
    fireEvent.click(agregar);
    expect(mocks.addItem).toHaveBeenCalledWith(productos[0]);

    const whatsapp = screen.getByRole("link", { name: /whatsapp/i });
    expect(whatsapp.getAttribute("href")).toContain("wa.me/");
    expect(whatsapp.className).toContain("bg-emerald-700");

    fireEvent.click(screen.getByRole("button", { name: /ver detalle/i }));
    expect(onVerProducto).toHaveBeenCalledWith(productos[0]);
  });

  it("usa solo iconos SVG, sin emojis", () => {
    const { container } = renderHistoria();

    expect(container.querySelectorAll("svg").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(EMOJI);
  });
});
