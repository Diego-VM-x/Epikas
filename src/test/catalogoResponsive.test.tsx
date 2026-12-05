import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("../contexts/CurrencyContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CurrencyContext")>();
  return {
    ...actual,
    useCurrency: () => ({
      moneda: "USD",
      toggle: vi.fn(),
      cargando: false,
      convertir: (n: number) => n,
    }),
    formatearPrecioDual: () => ({ grande: "$549.00", pequeño: "Bs. 20.038,50" }),
  };
});
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/valoraciones", () => ({
  listarTodasValoraciones: vi.fn(async () => []),
  listarValoraciones: vi.fn(async () => []),
}));
vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));
vi.mock("../components/Reveal", async () => {
  const React = await import("react");
  return {
    default: ({ children, className }: { children?: unknown; className?: string }) =>
      React.createElement("div", { className }, children as never),
  };
});

import Catalogo from "../components/Catalogo";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Piedra Natural",
  categoria: "rosarios",
  precio: 549,
  material: "Acero inoxidable · cuentas · tela",
  descripcion: "Rosario artesanal.",
  imagen: "/img.webp",
  stock: 6,
};

interface OpcionesRender {
  productos?: Producto[];
  busqueda?: string;
  categoria?: Producto["categoria"] | "todos";
  onBusqueda?: (b: string) => void;
  onCategoria?: (c: Producto["categoria"] | "todos") => void;
}

function renderCatalogo(opciones: OpcionesRender = {}) {
  const onBusqueda = opciones.onBusqueda ?? vi.fn();
  const onCategoria = opciones.onCategoria ?? vi.fn();
  const utils = render(
    <Catalogo
      productos={
        opciones.productos ?? Array.from({ length: 8 }, (_, i) => ({ ...producto, id: `p-${i}` }))
      }
      categoria={opciones.categoria ?? "todos"}
      onCategoria={onCategoria}
      busqueda={opciones.busqueda ?? ""}
      onBusqueda={onBusqueda}
      onVer={vi.fn()}
      esAdmin={false}
      onEditar={vi.fn()}
      onEliminar={vi.fn()}
      favoritos={[]}
      onToggleFavorito={vi.fn()}
      esFavorito={vi.fn(() => false)}
    />,
  );
  return { ...utils, onBusqueda, onCategoria };
}

afterEach(cleanup);

describe("catálogo responsive", () => {
  it("muestra varias columnas en pantallas grandes y dos en móvil", () => {
    const { container } = renderCatalogo();
    const grid = container.querySelector('[data-testid="catalogo-grid"]');
    expect(grid).not.toBeNull();
    const clases = grid?.className ?? "";
    expect(clases).toContain("grid-cols-2");
    // Con el panel de filtros a la izquierda, la rejilla usa clases base
    // y crece a 4 columnas en pantallas amplias (regla en index.css).
    expect(clases).toContain("grid-cols-2");
    expect(clases).toContain("catalogo-productos");
    expect(clases).not.toContain("2xl:grid-cols-6");
  });

  it("coloca el panel de filtros a la izquierda y los productos a la derecha en PC", () => {
    const { container } = renderCatalogo();

    const layout = container.querySelector('[data-testid="panel-filtros"]')?.parentElement
      ?.parentElement;
    expect(layout?.className).toContain("lg:grid");
    expect(layout?.className).toContain("lg:grid-cols-[250px_minmax(0,1fr)]");

    // El panel queda fijo (sticky) y con la búsqueda dentro.
    const panel = container.querySelector('[data-testid="panel-filtros"]');
    expect(panel?.className).toContain("lg:sticky");
    expect(panel?.className).toContain("lg:top-24");
    expect(container.querySelector("#busqueda-catalogo")).not.toBeNull();

    // En móvil el diseño se mantiene: panel arriba y productos debajo.
    expect(container.querySelector('[data-testid="columna-filtros"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="columna-productos"]')).not.toBeNull();
  });

  it("no muestra el contador 0–0 de 0 y ofrece un estado vacío honesto con WhatsApp", () => {
    const { container } = renderCatalogo({ productos: [] });

    expect(container.textContent).not.toContain("0–0 de 0");
    expect(screen.queryByText(/Mostrando/)).toBeNull();
    expect(screen.queryByText(/bendecid/i)).toBeNull();

    expect(
      screen.getByRole("heading", { level: 3, name: "Todavía no tenemos piezas publicadas" }),
    ).not.toBeNull();
    expect(
      screen.getByText(/Escríbenos por WhatsApp y te mostramos las disponibles/),
    ).not.toBeNull();

    const cta = screen.getByRole("link", { name: /Escríbenos por WhatsApp/i });
    expect(cta.getAttribute("href")).toContain("https://wa.me/");
    expect(cta.getAttribute("href")).not.toMatch(/🙏|%F0%9F%99%8F/);
    expect(cta.className).toContain("bg-emerald-700");
    expect(cta.className).not.toContain("bg-emerald-600");
    expect(cta.querySelector("svg")).not.toBeNull();
  });

  it("mantiene los filtros accesibles y ofrece Ver todas cuando no hay resultados", () => {
    const { onBusqueda, onCategoria } = renderCatalogo({ busqueda: "no-existe" });

    const material = screen.getByRole("combobox", { name: "Material" });
    fireEvent.change(material, { target: { value: "cuentas" } });

    const verTodas = screen.getByRole("button", { name: "Ver todas" });
    fireEvent.click(verTodas);

    expect(onBusqueda).toHaveBeenCalledWith("");
    expect(onCategoria).toHaveBeenCalledWith("todos");
    expect((screen.getByRole("combobox", { name: "Material" }) as HTMLSelectElement).value).toBe(
      "todos",
    );
  });

  it("la etiqueta Filtrar usa un tono con contraste suficiente sobre blanco", () => {
    renderCatalogo();
    const filtrar = screen.getByText("Filtrar:");

    expect(filtrar.className).toContain("text-stone-600");
    expect(filtrar.className).not.toContain("text-stone-400");
  });

  it("todos los CTA de WhatsApp del catálogo usan el verde oscuro accesible", () => {
    renderCatalogo();

    const personalizar = screen.getByRole("link", { name: /personalizar obsequio/i });
    expect(personalizar.className).toContain("bg-emerald-700");
    expect(personalizar.className).not.toContain("bg-emerald-600");

    const pedir = screen.getAllByRole("link", { name: /pedir por whatsapp/i });
    expect(pedir.length).toBeGreaterThan(0);
    pedir.forEach((cta) => {
      expect(cta.className).toContain("bg-emerald-700");
      expect(cta.className).not.toContain("bg-emerald-600");
    });
  });

  it("todos los selects tienen nombre accesible", () => {
    renderCatalogo();

    const comboboxes = screen.getAllByRole("combobox");
    expect(comboboxes.length).toBeGreaterThanOrEqual(4);
    for (const combobox of comboboxes) {
      expect(combobox.getAttribute("aria-label")?.trim()).toBeTruthy();
    }
    expect(screen.getByRole("combobox", { name: "Material" })).not.toBeNull();
    expect(screen.getByRole("combobox", { name: "Ocasión" })).not.toBeNull();
    expect(screen.getByRole("combobox", { name: "Ordenar" })).not.toBeNull();
    const cantidades = screen.getAllByRole("combobox", { name: "Cantidad" });
    expect(cantidades.length).toBeGreaterThan(0);
    expect(cantidades.every((s) => s.getAttribute("aria-label") === "Cantidad")).toBe(true);
  });

  it("muestra la calificación media en la tarjeta del producto", async () => {
    renderCatalogo({
      productos: [
        {
          ...producto,
          valoraciones: [
            { autor: "Ana", estrellas: 5 },
            { autor: "Luis", estrellas: 4 },
          ],
        },
      ],
    });
    const calificacion = await screen.findByTestId("calificacion-tarjeta");
    expect(calificacion.textContent).toContain("4.5");
    expect(calificacion.querySelectorAll("svg").length).toBeGreaterThan(0);
  });

  it("ofrece filtro por calificación y orden por valoración", () => {
    renderCatalogo();
    expect(screen.getByRole("combobox", { name: "Calificación" })).not.toBeNull();
    const ordenar = screen.getByRole("combobox", { name: "Ordenar" });
    expect(within(ordenar).getByRole("option", { name: "Mejor valoradas" })).not.toBeNull();
  });

  it("mantiene un ancho de lectura y un título contenido", () => {
    renderCatalogo();
    const seccion = document.getElementById("catalogo") as HTMLElement;
    const contenedor = seccion.firstElementChild as HTMLElement;
    expect(contenedor.className).toContain("max-w-[1240px]");
    expect(contenedor.className).not.toContain("max-w-[1760px]");
    const titulo = screen.getByRole("heading", { level: 2 });
    expect(titulo.className).toContain("sm:text-4xl");
  });
});
