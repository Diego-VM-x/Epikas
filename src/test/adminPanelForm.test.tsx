import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/uploadImage", () => ({
  subirImagen: vi.fn(async (archivo: File) => `/subidas/${archivo.name}`),
  eliminarImagen: vi.fn(async () => undefined),
  extraerRutaStorage: vi.fn(() => null),
}));
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { subirImagen } from "../lib/uploadImage";
import AdminPanel from "../components/AdminPanel";

afterEach(cleanup);

function renderPanel(opciones: { abrirCatalogo?: boolean } = {}) {
  const resultado = render(
    <AdminPanel
      abierto
      esAdmin
      productos={[]}
      editando={null}
      onClose={vi.fn()}
      onLogout={vi.fn()}
      onSave={vi.fn()}
      onDelete={vi.fn()}
      onEditandoListo={vi.fn()}
      sections={[]}
      onSectionToggle={vi.fn()}
      onSectionReorder={vi.fn()}
      onSectionUpdateConfig={vi.fn()}
    />,
  );
  // El panel abre en Catálogo → Productos; opcionalmente se navega a Landing page.
  if (opciones.abrirCatalogo === false) {
    fireEvent.click(screen.getByRole("button", { name: "Landing page" }));
  }
  return resultado;
}

describe("formulario del panel de administración", () => {
  it("no muestra la pestaña de tema visual", () => {
    renderPanel();
    expect(screen.queryByRole("button", { name: /tema visual/i })).toBeNull();
    expect(screen.getByRole("button", { name: "Imágenes" })).not.toBeNull();
  });

  it("muestra aviso si falta la imagen al guardar", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));
    fireEvent.change(screen.getByLabelText(/nombre \*/i), {
      target: { value: "Rosario de prueba" },
    });
    fireEvent.change(screen.getByLabelText(/precio/i), { target: { value: "549" } });
    fireEvent.click(screen.getByRole("button", { name: /agregar producto/i }));

    expect(screen.getByText(/agrega una imagen antes de guardar/i)).not.toBeNull();
  });

  it("avisa antes de descartar cambios al cambiar de pestaña", () => {
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));
    fireEvent.change(screen.getByLabelText(/nombre \*/i), {
      target: { value: "Rosario sin guardar" },
    });

    fireEvent.click(screen.getByRole("button", { name: /textos/i }));

    expect(confirmar).toHaveBeenCalled();
    expect(screen.getByText("Nuevo producto")).not.toBeNull();
    confirmar.mockRestore();
  });

  it("conserva todas las ocasiones al editar una pieza", () => {
    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={{
          id: "p-2",
          nombre: "Pulsera",
          categoria: "pulseras",
          precio: 329,
          material: "Perlas",
          descripcion: "Para bautizo y boda.",
          imagen: "/img.webp",
          stock: 3,
          ocasion: ["bautizo", "boda"],
        }}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );

    expect((screen.getByLabelText("Bautizo") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Bodas y aniversarios") as HTMLInputElement).checked).toBe(true);
  });

  it("muestra vista previa en vivo del nombre y del estado por stock", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));
    fireEvent.change(screen.getByLabelText(/nombre \*/i), {
      target: { value: "Rosario de prueba" },
    });
    fireEvent.change(screen.getByLabelText(/stock/i), { target: { value: "0" } });

    expect(screen.getByText("Vista previa en vivo")).not.toBeNull();
    expect(screen.getByText("Rosario de prueba")).not.toBeNull();
    expect(screen.getByText("Agotado")).not.toBeNull();
  });

  it("usa una grilla simétrica: una columna en móvil y dos en escritorio", () => {
    const { container } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));

    const grillaSimetrica = Array.from(container.querySelectorAll("div")).some(
      (el) =>
        typeof el.className === "string" &&
        el.className.includes("grid-cols-1") &&
        el.className.includes("sm:grid-cols-2"),
    );
    expect(grillaSimetrica).toBe(true);
  });

  it("muestra siempre los botones de guardar y cancelar", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));

    expect(screen.getByRole("button", { name: /agregar producto/i })).not.toBeNull();
    expect(screen.getByRole("button", { name: /cancelar/i })).not.toBeNull();
  });

  it("no duplica el botón de cerrar el panel", () => {
    renderPanel();
    expect(screen.getAllByLabelText("Cerrar panel")).toHaveLength(1);
  });

  it("usa iconos SVG en lugar de glifos emoji", () => {
    const { container } = renderPanel();
    expect(container.querySelector("svg")).not.toBeNull();

    const texto = document.body.textContent ?? "";
    const tieneEmoji = Array.from(texto).some((caracter) => {
      const punto = caracter.codePointAt(0) ?? 0;
      return (
        (punto >= 0x1f300 && punto <= 0x1faff) ||
        (punto >= 0x2600 && punto <= 0x27bf) ||
        punto === 0xfe0f
      );
    });
    expect(tieneEmoji).toBe(false);
  });

  it("permite añadir y quitar URLs de imagen; el admin ya no crea valoraciones", () => {
    const onSave = vi.fn();
    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={null}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={onSave}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));
    fireEvent.change(screen.getByLabelText(/nombre \*/i), {
      target: { value: "Rosario multimedia" },
    });
    fireEvent.change(screen.getByLabelText(/precio/i), { target: { value: "549" } });

    const inputImagen = screen.getByLabelText("Añadir imagen");
    fireEvent.change(inputImagen, { target: { value: "https://img.example/portada.webp" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar imagen a la galería" }));
    fireEvent.change(inputImagen, { target: { value: "https://img.example/detalle.webp" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar imagen a la galería" }));
    expect(screen.getByText("https://img.example/detalle.webp")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Quitar imagen 2" }));
    expect(screen.queryByText("https://img.example/detalle.webp")).toBeNull();
    expect(screen.getByText("https://img.example/portada.webp")).not.toBeNull();

    expect(screen.queryByLabelText("Autor de la valoración")).toBeNull();
    expect(screen.queryByRole("button", { name: "Añadir valoración" })).toBeNull();
    expect(screen.getByText(/los clientes desde la ficha/i)).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /agregar producto/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const guardado = onSave.mock.calls[0][0];
    expect(guardado.imagen).toBe("https://img.example/portada.webp");
    expect(guardado.imagenes).toEqual(["https://img.example/portada.webp"]);
    expect(guardado.valoraciones).toEqual([]);
  });

  it("permite editar todos los campos de la ficha tipo Amazon", () => {
    const onSave = vi.fn();
    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={null}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={onSave}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));
    fireEvent.change(screen.getByLabelText(/nombre \*/i), {
      target: { value: "Medalla de comunión" },
    });
    fireEvent.change(screen.getByLabelText(/precio/i), { target: { value: "68" } });
    fireEvent.change(screen.getByLabelText("Slug (dirección de la ficha)"), {
      target: { value: "medalla-comunion-acero" },
    });
    fireEvent.change(screen.getByLabelText("Materiales"), {
      target: { value: "Acero inoxidable y cinta de tela." },
    });
    fireEvent.change(screen.getByLabelText("Medidas"), {
      target: { value: "Medalla de 18 mm; cinta ajustable." },
    });
    fireEvent.change(screen.getByLabelText("Cuidados"), {
      target: { value: "Guarda en un lugar seco." },
    });
    fireEvent.change(screen.getByLabelText("Entrega"), {
      target: { value: "Coordinamos la entrega por WhatsApp." },
    });
    fireEvent.change(screen.getByLabelText("Descripción corta"), {
      target: { value: "Medalla de acero para primera comunión." },
    });
    fireEvent.change(screen.getByLabelText("Descripción completa"), {
      target: { value: "Pieza de ejemplo con cáliz y paloma en relieve." },
    });
    fireEvent.change(screen.getByLabelText("Añadir imagen"), {
      target: { value: "https://img.example/medalla.webp" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Agregar imagen a la galería" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Destacada" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Pieza de ejemplo" }));

    fireEvent.click(screen.getByRole("button", { name: /agregar producto/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const guardado = onSave.mock.calls[0][0];
    expect(guardado.slug).toBe("medalla-comunion-acero");
    expect(guardado.materiales).toBe("Acero inoxidable y cinta de tela.");
    expect(guardado.medidas).toBe("Medalla de 18 mm; cinta ajustable.");
    expect(guardado.cuidados).toBe("Guarda en un lugar seco.");
    expect(guardado.envio).toBe("Coordinamos la entrega por WhatsApp.");
    expect(guardado.descripcionCorta).toBe("Medalla de acero para primera comunión.");
    expect(guardado.descripcionLarga).toBe("Pieza de ejemplo con cáliz y paloma en relieve.");
    expect(guardado.destacado).toBe(true);
    expect(guardado.esEjemplo).toBe(true);
  });

  it("añade varias fotos a la misma pieza sin borrar las anteriores", async () => {
    const onSave = vi.fn();
    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={null}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={onSave}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));
    fireEvent.change(screen.getByLabelText(/nombre \*/i), {
      target: { value: "Rosario con galería" },
    });
    fireEvent.change(screen.getByLabelText(/precio/i), { target: { value: "549" } });

    const inputUrl = screen.getByLabelText("Añadir imagen");
    fireEvent.change(inputUrl, { target: { value: "https://img.example/portada.webp" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar imagen a la galería" }));

    const inputFotos = document.getElementById("admin-fotos-galeria") as HTMLInputElement;
    const uno = new File(["a"], "uno.webp", { type: "image/webp" });
    const dos = new File(["b"], "dos.webp", { type: "image/webp" });
    Object.defineProperty(inputFotos, "files", { value: [uno, dos], configurable: true });
    fireEvent.change(inputFotos);

    await waitFor(() => expect(screen.getByText("/subidas/dos.webp")).not.toBeNull());
    expect(subirImagen).toHaveBeenCalledTimes(2);
    expect(screen.getByText("https://img.example/portada.webp")).not.toBeNull();
    expect(screen.getByText("/subidas/uno.webp")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /agregar producto/i }));
    const guardado = onSave.mock.calls[0][0];
    expect(guardado.imagenes).toEqual([
      "https://img.example/portada.webp",
      "/subidas/uno.webp",
      "/subidas/dos.webp",
    ]);
  });

  it("divide el panel en Landing page y Catálogo con sus sub-secciones", () => {
    const { container } = renderPanel();

    const cabecera = container.querySelector("header");
    expect(cabecera).not.toBeNull();
    expect(cabecera?.querySelector("svg")).not.toBeNull();

    const areas = screen.getByRole("navigation", { name: /secciones del panel/i });
    expect(
      within(areas)
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Landing page", "Catálogo"]);
    expect(screen.getByRole("button", { name: "Catálogo" }).getAttribute("aria-current")).toBe(
      "page",
    );

    expect(
      within(screen.getByRole("navigation", { name: /sub-secciones/i }))
        .getAllByRole("button")
        .map((b) => b.textContent?.trim()),
    ).toEqual(["Productos", "Textos", "Imágenes"]);

    fireEvent.click(screen.getByRole("button", { name: "Landing page" }));
    expect(screen.getByRole("button", { name: "Landing page" }).getAttribute("aria-current")).toBe(
      "page",
    );
    expect(
      within(screen.getByRole("navigation", { name: /sub-secciones/i }))
        .getAllByRole("button")
        .map((b) => b.textContent?.trim()),
    ).toEqual(["Portada", "Colecciones", "Sobre Epikas", "Sacramentos", "Orden"]);

    fireEvent.click(screen.getByRole("button", { name: "Catálogo" }));
    expect(
      within(screen.getByRole("navigation", { name: /sub-secciones/i }))
        .getAllByRole("button")
        .map((b) => b.textContent?.trim()),
    ).toEqual(["Productos", "Textos", "Imágenes"]);
  });

  it("apila las áreas y sub-secciones en móvil sin recortar etiquetas", () => {
    renderPanel();

    const areas = screen.getByRole("navigation", { name: /secciones del panel/i });
    expect(areas.className).toContain("grid-cols-1");
    expect(areas.className).toContain("sm:grid-cols-2");

    const subs = screen.getByRole("navigation", { name: /sub-secciones/i });
    expect(subs.className).toContain("overflow-x-auto");
    expect(subs.className).toContain("no-scrollbar");

    // Las sub-secciones siguen siendo botones táctiles de al menos 44 px.
    within(subs)
      .getAllByRole("button")
      .forEach((boton) => expect(boton.className).toContain("min-h-11"));
  });

  it("usa bordes suaves en lugar de píldoras en las acciones principales", () => {
    const { container } = renderPanel();

    expect(container.firstElementChild?.className).toContain("bg-vino-950");
    const nuevo = screen.getByRole("button", { name: /nuevo producto/i });
    expect(nuevo.className).toContain("rounded-lg");
    expect(nuevo.className).not.toContain("rounded-full");
  });

  function completarFormularioBasico() {
    fireEvent.click(screen.getByRole("button", { name: /nuevo producto/i }));
    fireEvent.change(screen.getByLabelText(/nombre \*/i), {
      target: { value: "Rosario con ajuste" },
    });
    fireEvent.change(screen.getByLabelText(/precio/i), { target: { value: "549" } });
    fireEvent.change(screen.getByLabelText("Añadir imagen"), {
      target: { value: "https://img.example/portada.webp" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Agregar imagen a la galería" }));
  }

  it("guarda el ajuste de imagen elegido en el selector", () => {
    const onSave = vi.fn();
    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={null}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={onSave}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );

    completarFormularioBasico();
    fireEvent.change(screen.getByLabelText("Ajuste de imagen"), {
      target: { value: "cover" },
    });
    fireEvent.click(screen.getByRole("button", { name: /agregar producto/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].imagen_fit).toBe("cover");
  });

  it("guarda contain por defecto cuando no se toca el ajuste de imagen", () => {
    const onSave = vi.fn();
    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={null}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={onSave}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );

    completarFormularioBasico();
    expect((screen.getByLabelText("Ajuste de imagen") as HTMLSelectElement).value).toBe("contain");
    fireEvent.click(screen.getByRole("button", { name: /agregar producto/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].imagen_fit).toBe("contain");
  });

  it("al editar lee el ajuste guardado y usa contain si falta", () => {
    const { unmount } = render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={{
          id: "p-fit",
          nombre: "Rosario",
          categoria: "rosarios",
          precio: 549,
          material: "Plata",
          descripcion: "Con ajuste",
          imagen: "/img.webp",
          stock: 2,
          imagen_fit: "cover",
        }}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );
    expect((screen.getByLabelText("Ajuste de imagen") as HTMLSelectElement).value).toBe("cover");
    unmount();

    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[]}
        editando={{
          id: "p-fit",
          nombre: "Rosario",
          categoria: "rosarios",
          precio: 549,
          material: "Plata",
          descripcion: "Sin ajuste",
          imagen: "/img.webp",
          stock: 2,
        }}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );
    expect((screen.getByLabelText("Ajuste de imagen") as HTMLSelectElement).value).toBe("contain");
  });
});
