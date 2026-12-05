import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/galeria", () => ({
  subirImagenAGaleria: vi.fn(async () => "https://tigris.example/banner.webp"),
  urlImagen: (url: string) => url,
}));
vi.mock("../lib/firestore/config", () => ({
  leerConfig: vi.fn(async () => ({
    titulo_linea1: "DEL REMOTO",
    banner_url: "/banner-remoto.png",
    destacados_ids: ["p2"],
  })),
  guardarConfig: vi.fn(async () => undefined),
}));

import SectionManager from "../components/SectionManager";
import type { PageSection, Producto, SectionComponentName } from "../types";
import { guardarConfig, leerConfig } from "../lib/firestore/config";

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

function renderManager(
  onUpdateConfig = vi.fn(),
  opciones: { foco?: SectionComponentName | null; modoOrden?: boolean } = {},
) {
  return {
    onUpdateConfig,
    ...render(
      <SectionManager
        sections={secciones}
        productos={productos}
        onToggle={vi.fn()}
        onReorder={vi.fn()}
        onUpdateConfig={onUpdateConfig}
        foco={opciones.foco ?? null}
        modoOrden={opciones.modoOrden ?? false}
      />,
    ),
  };
}

beforeEach(() => {
  vi.mocked(leerConfig).mockResolvedValue({
    titulo_linea1: "DEL REMOTO",
    banner_url: "/banner-remoto.png",
    destacados_ids: ["p2"],
  } as never);
  vi.mocked(guardarConfig).mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("administrador de secciones", () => {
  it("permite subir el banner desde la configuración de Portada", async () => {
    renderManager();

    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() => expect(screen.getByText(/subir imagen desde el equipo/i)).not.toBeNull());
    expect(screen.getAllByText(/visible/i).length).toBeGreaterThan(0);
  });

  it("carga los valores reales de portada_config y ya no ofrece productos destacados", async () => {
    renderManager();
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() =>
      expect((screen.getByLabelText(/Título · línea 1/i) as HTMLInputElement).value).toBe(
        "DEL REMOTO",
      ),
    );
    expect(screen.queryByText(/piezas que enamoran hoy/i)).toBeNull();
    expect(screen.queryByText(/quitar todos/i)).toBeNull();
  });

  it("usa grillas simétricas y un solo botón de cerrar en la configuración", async () => {
    const { container } = renderManager();
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() => expect(screen.getByRole("button", { name: /^guardar$/i })).not.toBeNull());
    const grillasSimetricas = Array.from(container.querySelectorAll("div")).filter(
      (el) =>
        typeof el.className === "string" &&
        el.className.includes("grid-cols-1") &&
        el.className.includes("sm:grid-cols-2"),
    );
    expect(grillasSimetricas.length).toBeGreaterThanOrEqual(1);

    expect(screen.queryByLabelText("Cerrar")).toBeNull();
    expect(screen.getAllByLabelText("Cerrar configuración")).toHaveLength(1);
  });

  it("muestra solo la sección enfocada en la sub-sección elegida", () => {
    renderManager(vi.fn(), { foco: "Colecciones" });

    expect(screen.getAllByText("Colecciones").length).toBeGreaterThan(0);
    expect(screen.queryByText("Hero / Portada")).toBeNull();
    expect(screen.getAllByTitle("Configurar")).toHaveLength(1);
  });

  it("ofrece agregar solo el componente de la sub-sección enfocada", () => {
    renderManager(vi.fn(), { foco: "Sacramentos" });

    // No hay una sección de Sacramentos todavía: el menú la ofrece.
    fireEvent.click(screen.getByRole("button", { name: /agregar sección/i }));
    expect(screen.getByRole("button", { name: "Pedidos personalizados" })).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Hero / Portada" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Colecciones" })).toBeNull();
  });

  it("muestra todas las secciones en el modo Orden", () => {
    renderManager(vi.fn(), { modoOrden: true });

    expect(screen.getByText(/orden de la portada/i)).not.toBeNull();
    expect(screen.getByText("Hero / Portada")).not.toBeNull();
    expect(screen.getAllByText("Colecciones").length).toBeGreaterThan(0);
  });
});
