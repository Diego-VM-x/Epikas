import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/galeria", () => ({
  subirImagenAGaleria: vi.fn(async () => "https://tigris.example/nueva.webp"),
  urlImagen: (url: string) => `/proxy?src=${encodeURIComponent(url)}`,
}));
vi.mock("../lib/firestore/config", () => ({
  leerConfig: vi.fn(async () => null),
  guardarConfig: vi.fn(async () => undefined),
}));

import Colecciones from "../components/Colecciones";
import SectionManager from "../components/SectionManager";
import { CATEGORIAS_COLECCION, COLECCIONES_DEFAULT, leerColecciones } from "../lib/colecciones";
import { subirImagenAGaleria } from "../lib/galeria";
import type { PageSection, Producto } from "../types";

const secciones: PageSection[] = [
  {
    id: "sec-colecciones",
    component_name: "Colecciones",
    is_active: true,
    order_index: 0,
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
];

const EMOJI = /\p{Extended_Pictographic}/u;

beforeEach(() => {
  vi.mocked(subirImagenAGaleria).mockResolvedValue("https://tigris.example/nueva.webp");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("colecciones editables", () => {
  it("mezcla los valores guardados por id y conserva los valores por defecto", () => {
    const lista = leerColecciones({
      colecciones: [
        {
          id: "rosarios",
          nombre: "  Rosarios de Autor  ",
          subtitulo: "",
          imagen: "https://cdn.example/rosario.webp",
        },
        { id: "collares", nombre: "Collares Reales" },
        { id: "no-existe", nombre: "Colección fantasma" },
        { id: 42, nombre: "Sin id válido" },
        null,
      ],
    });

    expect(lista).toHaveLength(5);
    expect(lista.map((c) => c.id)).toEqual(CATEGORIAS_COLECCION);
    const rosarios = lista.find((c) => c.id === "rosarios")!;
    expect(rosarios.nombre).toBe("Rosarios de Autor");
    expect(rosarios.subtitulo).toBe(
      COLECCIONES_DEFAULT.find((c) => c.id === "rosarios")!.subtitulo,
    );
    expect(rosarios.descripcion).toBe(
      COLECCIONES_DEFAULT.find((c) => c.id === "rosarios")!.descripcion,
    );
    expect(rosarios.imagen).toBe("https://cdn.example/rosario.webp");
    expect(lista.some((c) => (c.id as string) === "no-existe")).toBe(false);
    expect(lista.find((c) => c.id === "collares")!.nombre).toBe("Collares Reales");
    expect(lista.find((c) => c.id === "medallas")!.nombre).toBe(
      COLECCIONES_DEFAULT.find((c) => c.id === "medallas")!.nombre,
    );
  });

  it("renderiza nombre, subtítulo, descripción e imagen configurados en la portada", () => {
    const imagen = "https://cdn.example/collares.webp";
    const { container } = render(
      <Colecciones
        onCategoria={vi.fn()}
        irA={vi.fn()}
        config_data={{
          eyebrow: "Colecciones de Autor",
          title: "Nuestras Colecciones",
          colecciones: [
            {
              id: "rosarios",
              nombre: "Rosarios Reales",
              subtitulo: "Edición limitada",
              descripcion: "Una descripción personalizada para la colección.",
              imagen,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("Colecciones de Autor")).not.toBeNull();
    expect(screen.getByText("Nuestras Colecciones")).not.toBeNull();
    expect(screen.getByText("Rosarios Reales")).not.toBeNull();
    expect(screen.getByText("Edición limitada")).not.toBeNull();
    expect(screen.getByText("Una descripción personalizada para la colección.")).not.toBeNull();

    const img = screen.getByAltText("Rosarios Reales") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(`/proxy?src=${encodeURIComponent(imagen)}`);

    const tarjetas = Array.from(container.querySelectorAll("button"));
    expect(tarjetas.length).toBeGreaterThanOrEqual(5);
    expect(tarjetas[0].className).toContain("rounded-lg");
    expect(container.textContent).not.toMatch(EMOJI);
  });

  it("guarda desde el administrador el nombre, descripción e imagen editados", async () => {
    const onUpdateConfig = vi.fn();
    render(
      <SectionManager
        sections={secciones}
        productos={productos}
        onToggle={vi.fn()}
        onReorder={vi.fn()}
        onUpdateConfig={onUpdateConfig}
      />,
    );

    fireEvent.click(screen.getByTitle("Configurar"));

    const nombres = screen.getAllByLabelText("Nombre") as HTMLInputElement[];
    const descripciones = screen.getAllByLabelText("Descripción") as HTMLTextAreaElement[];
    const imagenes = screen.getAllByLabelText("Imagen (URL)") as HTMLInputElement[];
    expect(nombres).toHaveLength(5);
    expect(descripciones).toHaveLength(5);

    fireEvent.change(nombres[0], { target: { value: "Rosarios Editados" } });
    fireEvent.change(descripciones[0], {
      target: { value: "Descripción editada por el administrador." },
    });
    fireEvent.change(imagenes[0], { target: { value: "https://cdn.example/editada.webp" } });

    const tarjetasEditor = document.querySelectorAll(".rounded-lg");
    expect(tarjetasEditor.length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(EMOJI);

    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await waitFor(() =>
      expect(onUpdateConfig).toHaveBeenCalledWith(
        "sec-colecciones",
        expect.objectContaining({
          colecciones: expect.arrayContaining([
            expect.objectContaining({
              id: "rosarios",
              nombre: "Rosarios Editados",
              descripcion: "Descripción editada por el administrador.",
              imagen: "https://cdn.example/editada.webp",
            }),
          ]) as unknown[],
        }),
      ),
    );

    const [, config] = vi.mocked(onUpdateConfig).mock.calls[0];
    const lista = config.colecciones as Array<Record<string, unknown>>;
    expect(lista).toHaveLength(5);
    expect(lista.map((c) => c.id)).toEqual(CATEGORIAS_COLECCION);
  });
});
