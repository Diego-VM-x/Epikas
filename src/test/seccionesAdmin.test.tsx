import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/galeria", () => ({
  subirImagenAGaleria: vi.fn(async () => "https://tigris.example/banner.webp"),
  urlImagen: (url: string) => url,
}));

import SectionManager from "../components/SectionManager";
import type { PageSection, Producto } from "../types";

const secciones: PageSection[] = [
  {
    id: "p",
    component_name: "Portada",
    is_active: true,
    order_index: 0,
    config_data: {},
  },
  {
    id: "c",
    component_name: "Colecciones",
    is_active: true,
    order_index: 1,
    config_data: {},
  },
];

const productos: Producto[] = [
  {
    id: "p1",
    nombre: "Rosario Luz",
    categoria: "rosarios",
    precio: 549,
    material: "Oro",
    descripcion: "Rosario",
    imagen: "/a.webp",
    stock: 3,
  },
  {
    id: "p2",
    nombre: "Medalla Milagrosa",
    categoria: "medallas",
    precio: 349,
    material: "Oro",
    descripcion: "Medalla",
    imagen: "/b.webp",
    stock: 2,
  },
];

afterEach(cleanup);

describe("administrador de secciones", () => {
  it("permite subir el banner desde la configuración de Portada", () => {
    render(
      <SectionManager
        sections={secciones}
        productos={productos}
        onToggle={vi.fn()}
        onReorder={vi.fn()}
        onUpdateConfig={vi.fn()}
      />,
    );

    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    expect(screen.getByText(/subir imagen desde el equipo/i)).not.toBeNull();
    expect(screen.getAllByText(/visible/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Rosario Luz")).not.toBeNull();
    expect(screen.getByText("Medalla Milagrosa")).not.toBeNull();
  });
});
