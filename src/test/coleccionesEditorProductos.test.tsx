import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/galeria", () => ({
  subirImagenAGaleria: vi.fn(async () => "https://tigris.example/nueva.webp"),
  urlImagen: (url: string) => url,
}));
vi.mock("../lib/firestore/config", () => ({
  leerConfig: vi.fn(async () => null),
  guardarConfig: vi.fn(async () => undefined),
}));

import SectionManager from "../components/SectionManager";
import {
  CATEGORIAS_COLECCION,
  COLECCIONES_DEFAULT,
  leerColecciones,
  serializarColecciones,
} from "../lib/colecciones";
import { SEMILLA } from "../data/seed";
import type { PageSection, Producto } from "../types";

function producto(id: string, nombre: string): Producto {
  return {
    id,
    nombre,
    categoria: "rosarios",
    precio: 100,
    material: "Oro",
    descripcion: "Rosario de prueba",
    imagen: `/${id}.webp`,
    stock: 3,
  };
}

function seccionColecciones(productoIds: string[] = []): PageSection[] {
  return [
    {
      id: "sec-colecciones",
      component_name: "Colecciones",
      is_active: true,
      order_index: 0,
      config_data: {
        colecciones: CATEGORIAS_COLECCION.map((id) => ({ id, producto_ids: [...productoIds] })),
      },
    },
  ];
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("productos de la historia en colecciones", () => {
  it("elige por defecto hasta 6 productos de SEMILLA de la categoría de cada colección", () => {
    const lista = leerColecciones();

    expect(lista).toHaveLength(5);
    expect(lista.map((c) => c.id)).toEqual(CATEGORIAS_COLECCION);
    for (const coleccion of lista) {
      const porCategoria = SEMILLA.filter((p) => p.categoria === coleccion.tipo_prenda)
        .slice(0, 6)
        .map((p) => p.id);
      const porFallback = SEMILLA.slice(0, 3).map((p) => p.id);
      const esperados = porCategoria.length ? porCategoria : porFallback;

      expect(coleccion.producto_ids.length).toBeGreaterThan(0);
      expect(coleccion.producto_ids.length).toBeLessThanOrEqual(6);
      expect(coleccion.producto_ids).toEqual(esperados);
    }
  });

  it("usa los defaults si falta el campo y respeta un arreglo vacío guardado explícitamente", () => {
    const sinCampo = leerColecciones();
    expect(sinCampo.every((c) => c.producto_ids.length > 0)).toBe(true);

    const guardado = leerColecciones({
      colecciones: [
        { id: "rosarios", producto_ids: [] },
        { id: "medallas", producto_ids: undefined },
        { id: "anillos", producto_ids: "p-no-arreglo" },
      ],
    });

    expect(guardado.find((c) => c.id === "rosarios")!.producto_ids).toEqual([]);
    expect(guardado.find((c) => c.id === "medallas")!.producto_ids).toEqual(
      sinCampo.find((c) => c.id === "medallas")!.producto_ids,
    );
    expect(guardado.find((c) => c.id === "anillos")!.producto_ids).toEqual(
      sinCampo.find((c) => c.id === "anillos")!.producto_ids,
    );
  });

  it("sanitiza ids no válidos, deduplica y limita a 12 productos", () => {
    const ids = Array.from({ length: 20 }, (_, i) => `p-${i}`);
    const lista = leerColecciones({
      colecciones: [
        {
          id: "collares",
          producto_ids: [ids[0], "", "   ", 42, ids[0], null, ...ids, { id: "x" }],
        },
      ],
    });

    expect(lista.find((c) => c.id === "collares")!.producto_ids).toEqual(ids.slice(0, 12));
  });

  it("serializarColecciones conserva producto_ids y devuelve las cinco colecciones ordenadas", () => {
    const editadas = COLECCIONES_DEFAULT.map((c, i) => ({
      ...c,
      producto_ids: [`p-${i}`, `p-extra-${i}`],
    })).reverse();

    const guardadas = serializarColecciones(editadas);

    expect(guardadas.map((c) => c.id)).toEqual(CATEGORIAS_COLECCION);
    guardadas.forEach((c, i) => {
      expect(c.producto_ids).toEqual([`p-${i}`, `p-extra-${i}`]);
    });

    const roundTrip = leerColecciones({ colecciones: guardadas });
    expect(roundTrip.map((c) => c.producto_ids)).toEqual(guardadas.map((c) => c.producto_ids));
  });

  it("permite al administrador elegir dos productos y los guarda en producto_ids", async () => {
    const onUpdateConfig = vi.fn();
    const productos = [producto("alpha", "Rosario Alpha"), producto("beta", "Rosario Beta")];

    render(
      <SectionManager
        sections={seccionColecciones()}
        productos={productos}
        onToggle={vi.fn()}
        onReorder={vi.fn()}
        onUpdateConfig={onUpdateConfig}
      />,
    );

    fireEvent.click(screen.getByTitle("Configurar"));

    const buscador = screen.getByLabelText("Buscar productos para Rosarios de Gala");
    expect(buscador).not.toBeNull();
    fireEvent.change(buscador, { target: { value: "Rosario" } });

    const alpha = screen.getByLabelText("Producto Rosario Alpha para Rosarios de Gala");
    const beta = screen.getByLabelText("Producto Rosario Beta para Rosarios de Gala");
    expect((alpha as HTMLInputElement).checked).toBe(false);
    expect((beta as HTMLInputElement).checked).toBe(false);

    fireEvent.click(alpha);
    fireEvent.click(beta);
    expect(screen.getAllByText("2 seleccionados").length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await waitFor(() => expect(onUpdateConfig).toHaveBeenCalledTimes(1));
    const [, config] = vi.mocked(onUpdateConfig).mock.calls[0];
    const lista = config.colecciones as Array<Record<string, unknown>>;
    expect(lista).toHaveLength(5);
    expect(lista.map((c) => c.id)).toEqual(CATEGORIAS_COLECCION);
    expect(lista[0].producto_ids).toEqual(["alpha", "beta"]);
  });

  it("limita a 12 productos por historia y permite quitar todos", () => {
    const productos = Array.from({ length: 13 }, (_, i) => producto(`p-${i}`, `Rosario ${i}`));

    render(
      <SectionManager
        sections={seccionColecciones()}
        productos={productos}
        onToggle={vi.fn()}
        onReorder={vi.fn()}
        onUpdateConfig={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTitle("Configurar"));
    const selector = within(screen.getByTestId("productos-rosarios"));

    const casillas = productos.map((p) =>
      selector.getByLabelText(`Producto ${p.nombre} para Rosarios de Gala`),
    );
    casillas.slice(0, 12).forEach((casilla) => fireEvent.click(casilla));
    expect(selector.getAllByText("12 seleccionados")).toHaveLength(1);

    fireEvent.click(casillas[12]);
    expect((casillas[12] as HTMLInputElement).checked).toBe(false);
    expect(selector.getByText(/máximo 12/i)).not.toBeNull();

    fireEvent.click(selector.getByRole("button", { name: /quitar todos/i }));
    expect(selector.getByText("0 seleccionados")).not.toBeNull();
    expect(casillas.every((casilla) => !(casilla as HTMLInputElement).checked)).toBe(true);
  });
});
