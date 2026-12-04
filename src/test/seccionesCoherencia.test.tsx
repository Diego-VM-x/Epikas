import { describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("../components/Portada", () => ({ default: () => "PORTADA-STUB" }));
vi.mock("../components/Catalogo", () => ({ default: () => "CATALOGO-STUB" }));
vi.mock("../components/Destacados", () => ({ default: () => "DESTACADOS-STUB" }));
vi.mock("../components/Sacramentos", () => ({ default: () => "SACRAMENTOS-STUB" }));
vi.mock("../components/Nosotros", () => ({ default: () => "NOSOTROS-STUB" }));
vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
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

import EpikasDynamicPage from "../components/EpikasDynamicPage";
import { DEFAULT_SECTIONS, esSeccionValida, SECTION_LABELS } from "../types";
import type { Categoria, PageSection, Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Pieza",
  categoria: "rosarios" as Categoria,
  precio: 100,
  material: "Plata",
  descripcion: "Pieza de prueba",
  imagen: "/img.webp",
  stock: 1,
};

function renderPagina(secciones: typeof DEFAULT_SECTIONS) {
  return render(
    <EpikasDynamicPage
      sections={secciones}
      onExplorar={vi.fn()}
      esAdmin={false}
      productos={[producto]}
      categoria="todos"
      onCategoria={vi.fn()}
      busqueda=""
      onBusqueda={vi.fn()}
      onVer={vi.fn()}
      onEditar={vi.fn()}
      onEliminar={vi.fn()}
      favoritos={[]}
      onToggleFavorito={vi.fn()}
      esFavorito={() => false}
      irA={vi.fn()}
      onVerCatalogo={vi.fn()}
    />,
  );
}

describe("coherencia de secciones", () => {
  it("la cinta animada ya no existe ni como sección válida ni en los valores por defecto", () => {
    expect(DEFAULT_SECTIONS.some((s) => (s.component_name as string) === "Cinta")).toBe(false);
    expect(esSeccionValida("Cinta")).toBe(false);
    expect(Object.keys(SECTION_LABELS)).not.toContain("Cinta");
  });

  it("la home muestra piezas destacadas en lugar del catálogo completo", () => {
    const { container } = renderPagina(DEFAULT_SECTIONS);
    expect(container.textContent).toContain("DESTACADOS-STUB");
    expect(container.textContent).not.toContain("CATALOGO-STUB");
    cleanup();
  });

  it("no renderiza la cinta aunque quede una sección antigua en Firestore", () => {
    const { container } = renderPagina([
      {
        id: "sec-cinta-antigua",
        component_name: "Cinta" as never,
        is_active: true,
        order_index: 0,
        config_data: { frases: "Rosarios artesanales" },
      },
    ]);

    expect(container.textContent).not.toContain("Rosarios artesanales");
    expect(container.querySelector(".marquesina-pista")).toBeNull();
    cleanup();
  });

  it("muestra Colecciones también en móvil y abre la historia al pulsar una tarjeta", () => {
    const secciones: PageSection[] = DEFAULT_SECTIONS.map((s) =>
      s.component_name === "Colecciones"
        ? { ...s, config_data: { colecciones: [{ id: "rosarios", producto_ids: ["p-1"] }] } }
        : s,
    );
    renderPagina(secciones);

    const titulo = screen.getByText("Colecciones Destacadas del Atelier");
    const ancestros: HTMLElement[] = [];
    for (let n: HTMLElement | null = titulo; n; n = n.parentElement) ancestros.push(n);
    expect(
      ancestros.some((n) => n.className.includes("hidden") && n.className.includes("lg:block")),
    ).toBe(false);

    const tarjeta = screen.getByText("Rosarios de Gala").closest("button");
    expect(tarjeta).not.toBeNull();
    const fila = document.querySelector('[data-testid="colecciones-grid"]');
    expect(fila?.className).toContain("overflow-x-auto");
    expect(fila?.className).not.toContain("hidden");

    fireEvent.click(tarjeta!);
    expect(screen.getByTestId("historia-coleccion")).not.toBeNull();
    expect(screen.getByText("Pieza")).not.toBeNull();
    expect(screen.getByText("PORTADA-STUB")).not.toBeNull();
    cleanup();
  });

  it("no anida reveals de sección con los reveals internos de cada bloque", () => {
    const { container } = renderPagina(DEFAULT_SECTIONS);
    expect(container.querySelectorAll(".revelar").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".revelar .revelar")).toHaveLength(0);
    cleanup();
  });
});
