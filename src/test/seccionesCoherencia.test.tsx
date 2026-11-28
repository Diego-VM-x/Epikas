import { describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("../components/Portada", () => ({ default: () => "PORTADA-STUB" }));
vi.mock("../components/Colecciones", () => ({ default: () => "COLECCIONES-STUB" }));
vi.mock("../components/Catalogo", () => ({ default: () => "CATALOGO-STUB" }));
vi.mock("../components/Sacramentos", () => ({ default: () => "SACRAMENTOS-STUB" }));
vi.mock("../components/Nosotros", () => ({ default: () => "NOSOTROS-STUB" }));

import EpikasDynamicPage from "../components/EpikasDynamicPage";
import { DEFAULT_SECTIONS, esSeccionValida, SECTION_LABELS } from "../types";
import type { Categoria, Producto } from "../types";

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
    />,
  );
}

describe("coherencia de secciones", () => {
  it("la cinta animada ya no existe ni como sección válida ni en los valores por defecto", () => {
    expect(DEFAULT_SECTIONS.some((s) => (s.component_name as string) === "Cinta")).toBe(false);
    expect(esSeccionValida("Cinta")).toBe(false);
    expect(Object.keys(SECTION_LABELS)).not.toContain("Cinta");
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

  it("muestra Colecciones solo en pantallas grandes", () => {
    renderPagina(DEFAULT_SECTIONS);

    const marca = screen.getByText("COLECCIONES-STUB");
    const candidatos = [marca, marca.parentElement, marca.parentElement?.parentElement];
    const envoltorio = candidatos.find((elemento) => elemento?.className.includes("lg:block"));
    expect(envoltorio?.className).toContain("hidden");
    expect(envoltorio?.className).toContain("lg:block");
    expect(screen.getByText("PORTADA-STUB")).not.toBeNull();
    expect(screen.getByText("CATALOGO-STUB")).not.toBeNull();
    cleanup();
  });
});
