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
import type { PageSection, Producto } from "../types";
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

function renderManager(onUpdateConfig = vi.fn()) {
  return {
    onUpdateConfig,
    ...render(
      <SectionManager
        sections={secciones}
        productos={productos}
        onToggle={vi.fn()}
        onReorder={vi.fn()}
        onUpdateConfig={onUpdateConfig}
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
    expect(screen.getByText("Rosario Luz")).not.toBeNull();
    expect(screen.getByText("Medalla Milagrosa")).not.toBeNull();
  });

  it("carga los valores reales de portada_config al abrir la configuración", async () => {
    renderManager();
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() =>
      expect((screen.getByLabelText(/Título · línea 1/i) as HTMLInputElement).value).toBe(
        "DEL REMOTO",
      ),
    );
    expect((screen.getByLabelText("Rosario Luz") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByLabelText("Medalla Milagrosa") as HTMLInputElement).checked).toBe(true);
  });

  it("permite quitar todos los destacados y guarda el arreglo vacío en portada_config", async () => {
    const { onUpdateConfig } = renderManager();
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() =>
      expect((screen.getByLabelText("Medalla Milagrosa") as HTMLInputElement).checked).toBe(true),
    );
    fireEvent.click(screen.getByRole("button", { name: /quitar todos/i }));
    expect((screen.getByLabelText("Medalla Milagrosa") as HTMLInputElement).checked).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await waitFor(() =>
      expect(guardarConfig).toHaveBeenCalledWith(
        "portada_config",
        expect.objectContaining({
          destacados_ids: [],
          titulo_linea1: "DEL REMOTO",
          banner_url: "/banner-remoto.png",
        }),
      ),
    );
    expect(onUpdateConfig).toHaveBeenCalledWith(
      "p",
      expect.objectContaining({ destacados_ids: [] }),
    );
  });

  it("agrega una pieza destacada y persiste la selección en portada_config", async () => {
    renderManager();
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() =>
      expect((screen.getByLabelText("Medalla Milagrosa") as HTMLInputElement).checked).toBe(true),
    );
    fireEvent.click(screen.getByLabelText("Rosario Luz"));
    expect((screen.getByLabelText("Rosario Luz") as HTMLInputElement).checked).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await waitFor(() =>
      expect(guardarConfig).toHaveBeenCalledWith(
        "portada_config",
        expect.objectContaining({
          destacados_ids: expect.arrayContaining(["p1", "p2"]) as string[],
        }),
      ),
    );
  });

  it("mantiene la selección vacía al reabrir Portada después de quitar todos", async () => {
    const { onUpdateConfig } = renderManager();
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() =>
      expect((screen.getByLabelText("Medalla Milagrosa") as HTMLInputElement).checked).toBe(true),
    );
    fireEvent.click(screen.getByRole("button", { name: /quitar todos/i }));
    expect(screen.getByText("0 seleccionada(s)")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));
    await waitFor(() =>
      expect(onUpdateConfig).toHaveBeenCalledWith(
        "p",
        expect.objectContaining({ destacados_ids: [] }),
      ),
    );

    // Simula que portada_config ya guardó el arreglo vacío.
    vi.mocked(leerConfig).mockResolvedValue({
      titulo_linea1: "DEL REMOTO",
      banner_url: "/banner-remoto.png",
      destacados_ids: [],
    } as never);
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);
    await waitFor(() =>
      expect((screen.getByLabelText("Medalla Milagrosa") as HTMLInputElement).checked).toBe(false),
    );
    expect((screen.getByLabelText("Rosario Luz") as HTMLInputElement).checked).toBe(false);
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
    expect(grillasSimetricas.length).toBeGreaterThanOrEqual(2);

    expect(screen.queryByLabelText("Cerrar")).toBeNull();
    expect(screen.getAllByLabelText("Cerrar configuración")).toHaveLength(1);
  });

  it("muestra el aviso de WhatsApp en verde con su icono SVG", async () => {
    renderManager();
    fireEvent.click(screen.getAllByTitle("Configurar")[0]);

    await waitFor(() =>
      expect(screen.getByText(/estas piezas se ofrecen por whatsapp/i)).not.toBeNull(),
    );
    const aviso = screen.getByText(/estas piezas se ofrecen por whatsapp/i);
    expect(aviso.className).toContain("text-emerald-300");
    expect(aviso.querySelector("svg")).not.toBeNull();
  });
});
