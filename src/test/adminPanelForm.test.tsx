import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import AdminPanel from "../components/AdminPanel";

afterEach(cleanup);

function renderPanel() {
  return render(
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
}

describe("formulario del panel de administración", () => {
  it("no muestra la pestaña de tema visual", () => {
    renderPanel();
    expect(screen.queryByRole("button", { name: /tema visual/i })).toBeNull();
    expect(screen.getByRole("button", { name: /imágenes/i })).not.toBeNull();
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

    fireEvent.click(screen.getByRole("button", { name: /secciones/i }));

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

  it("permite añadir y quitar URLs de imagen y valoraciones antes de guardar", () => {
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

    // Dos imágenes: la primera se convierte en portada; quitamos la segunda.
    const inputImagen = screen.getByLabelText("Añadir imagen");
    fireEvent.change(inputImagen, { target: { value: "https://img.example/portada.webp" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar imagen a la galería" }));
    fireEvent.change(inputImagen, { target: { value: "https://img.example/detalle.webp" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar imagen a la galería" }));
    expect(screen.getByText("https://img.example/detalle.webp")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Quitar imagen 2" }));
    expect(screen.queryByText("https://img.example/detalle.webp")).toBeNull();
    expect(screen.getByText("https://img.example/portada.webp")).not.toBeNull();

    // Dos valoraciones: quitamos la segunda y guardamos la primera.
    fireEvent.change(screen.getByLabelText("Autor de la valoración"), {
      target: { value: "Ana" },
    });
    fireEvent.change(screen.getByLabelText("Estrellas de la valoración"), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByLabelText("Comentario de la valoración"), {
      target: { value: "Muy bonito" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Añadir valoración" }));

    fireEvent.change(screen.getByLabelText("Autor de la valoración"), {
      target: { value: "Luis" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Añadir valoración" }));
    expect(screen.getAllByTestId("valoracion-form")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Quitar valoración de Luis" }));
    expect(screen.getAllByTestId("valoracion-form")).toHaveLength(1);
    expect(screen.queryByText("Luis")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /agregar producto/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const guardado = onSave.mock.calls[0][0];
    expect(guardado.imagen).toBe("https://img.example/portada.webp");
    expect(guardado.imagenes).toEqual(["https://img.example/portada.webp"]);
    expect(guardado.valoraciones).toHaveLength(1);
    expect(guardado.valoraciones[0]).toMatchObject({
      autor: "Ana",
      estrellas: 4,
      comentario: "Muy bonito",
    });
  });
});
