import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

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
  subirImagenAGaleria: vi.fn(async () => "https://tigris.example/nueva.webp"),
  urlImagen: (url: string) => `/proxy?src=${encodeURIComponent(url)}`,
}));
vi.mock("../lib/firestore/config", () => ({
  leerConfig: vi.fn(async () => null),
  guardarConfig: vi.fn(async () => undefined),
}));

import Colecciones from "../components/Colecciones";
import SectionManager from "../components/SectionManager";
import {
  CATEGORIAS_COLECCION,
  COLECCIONES_DEFAULT,
  leerColecciones,
  serializarColecciones,
} from "../lib/colecciones";
import { subirImagenAGaleria } from "../lib/galeria";
import type { Categoria, PageSection, Producto } from "../types";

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
    material: "Acero inoxidable",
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
  it("las descripciones por defecto hablan de acero, cuentas, tela y trabajo manual", () => {
    for (const coleccion of COLECCIONES_DEFAULT) {
      expect(coleccion.descripcion).toMatch(/acero|cuentas|tela|hecho a mano|armad/i);
      expect(coleccion.descripcion).not.toMatch(/\b(oro|plata|cristal|piedras)\b/i);
      expect(`${coleccion.nombre} ${coleccion.subtitulo}`).not.toMatch(
        /\b(oro|plata|cristal|sacro|piedras)\b/i,
      );
    }
  });

  it("descarta textos guardados con materiales o promesas prohibidas", () => {
    const porDefecto = COLECCIONES_DEFAULT.find((c) => c.id === "anillos")!;
    const lista = leerColecciones({
      colecciones: [
        {
          id: "anillos",
          nombre: "Plata .925 Fina",
          subtitulo: "Oro 18k y laminado",
          descripcion: "Entrega de lujo con bendición incluida",
        },
      ],
    });
    const anillos = lista.find((c) => c.id === "anillos")!;
    expect(anillos.nombre).toBe(porDefecto.nombre);
    expect(anillos.subtitulo).toBe(porDefecto.subtitulo);
    expect(anillos.descripcion).toBe(porDefecto.descripcion);

    const collaresPorDefecto = COLECCIONES_DEFAULT.find((c) => c.id === "collares")!;
    const conJoya = leerColecciones({
      colecciones: [{ id: "collares", descripcion: "Llevar la fe como una joya cotidiana" }],
    });
    expect(conJoya.find((c) => c.id === "collares")!.descripcion).toBe(
      collaresPorDefecto.descripcion,
    );
  });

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

  it("normaliza un tipo de prenda ausente o inválido al id de la colección", () => {
    const lista = leerColecciones({
      colecciones: [
        { id: "rosarios", nombre: "Sin tipo guardado" },
        { id: "medallas", tipo_prenda: "no-existe" },
        { id: "anillos", tipo_prenda: null },
        { id: "pulseras", tipo_prenda: "collares" },
        { id: "collares", tipo_prenda: 42 },
      ],
    });

    expect(lista).toHaveLength(5);
    expect(lista.map((c) => c.id)).toEqual(CATEGORIAS_COLECCION);
    expect(lista.map((c) => c.tipo_prenda)).toEqual([
      "rosarios",
      "medallas",
      "anillos",
      "collares",
      "collares",
    ]);
    expect(COLECCIONES_DEFAULT.every((c) => c.tipo_prenda === c.id)).toBe(true);
  });

  it("serializarColecciones conserva el tipo de prenda válido y corrige los inválidos", () => {
    const editadas = COLECCIONES_DEFAULT.map((c, i) => ({
      ...c,
      tipo_prenda: (i === 0 ? "collares" : c.id) as Categoria,
    }));
    const guardadas = serializarColecciones(editadas);

    expect(guardadas.map((c) => c.id)).toEqual(CATEGORIAS_COLECCION);
    expect(guardadas.map((c) => c.tipo_prenda)).toEqual([
      "collares",
      "medallas",
      "anillos",
      "pulseras",
      "collares",
    ]);

    const conInvalido = serializarColecciones([
      { ...editadas[0], tipo_prenda: "fantasma" as Categoria },
      ...editadas.slice(1),
    ]);
    expect(conInvalido[0].tipo_prenda).toBe("rosarios");
  });

  it("renderiza nombre, subtítulo, descripción e imagen configurados en la portada", () => {
    const imagen = "https://cdn.example/collares.webp";
    const { container } = render(
      <Colecciones
        onCategoria={vi.fn()}
        irA={vi.fn()}
        productos={productos}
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

  it("abre la historia con el primer producto elegido por el administrador", () => {
    const onCategoria = vi.fn();
    const irA = vi.fn();
    render(
      <Colecciones
        onCategoria={onCategoria}
        irA={irA}
        productos={productos}
        config_data={{
          colecciones: [{ id: "rosarios", tipo_prenda: "collares", producto_ids: ["p1"] }],
        }}
      />,
    );

    const tarjetas = screen.getAllByRole("button", { name: /ver colección/i });
    expect(tarjetas.length).toBeGreaterThanOrEqual(5);
    expect(tarjetas[0].getAttribute("aria-label")).toBeNull();
    expect(tarjetas[0].textContent).toContain("Ver colección");

    fireEvent.click(tarjetas[0]);
    expect(screen.getByTestId("historia-coleccion")).not.toBeNull();
    expect(screen.getByText("Rosario Luz")).not.toBeNull();
    expect(onCategoria).not.toHaveBeenCalled();
    expect(irA).not.toHaveBeenCalled();
  });

  it("usa un h2 para el título y nombres accesibles derivados del texto visible", () => {
    render(<Colecciones productos={productos} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Colecciones Destacadas del Atelier" }),
    ).not.toBeNull();
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();

    const tarjetas = screen.getByTestId("colecciones-grid").querySelectorAll("button");
    expect(tarjetas.length).toBeGreaterThanOrEqual(5);
    tarjetas.forEach((tarjeta, i) => {
      expect(tarjeta.getAttribute("aria-label")).toBeNull();
      expect(tarjeta.textContent).toContain("Ver colección");
      expect(tarjeta.textContent).toContain(COLECCIONES_DEFAULT[i].nombre);
    });
  });

  it("guarda desde el administrador el tipo de prenda seleccionado", async () => {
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

    const tipos = screen.getAllByLabelText("Tipo de prenda") as HTMLSelectElement[];
    expect(tipos).toHaveLength(5);
    expect(tipos[0].value).toBe("rosarios");

    fireEvent.change(tipos[0], { target: { value: "medallas" } });
    expect(tipos[0].value).toBe("medallas");

    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await waitFor(() =>
      expect(onUpdateConfig).toHaveBeenCalledWith(
        "sec-colecciones",
        expect.objectContaining({
          colecciones: expect.arrayContaining([
            expect.objectContaining({ id: "rosarios", tipo_prenda: "medallas" }),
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
