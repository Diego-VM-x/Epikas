import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import AdminPanel from "../components/AdminPanel";
import type { Producto } from "../types";

afterEach(cleanup);

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Oro laminado",
  descripcion: "Rosario artesanal.",
  imagen: "/img.jpg",
  stock: 4,
};

function renderPanel() {
  return render(
    <AdminPanel
      abierto
      esAdmin
      productos={[producto]}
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

describe("acciones del panel de administración", () => {
  it("las acciones son visibles sin hover", () => {
    renderPanel();
    const editar = screen.getAllByTitle("Editar")[0];
    expect(editar).not.toBeNull();
    expect(editar.className).not.toContain("opacity-0");
  });

  it("el borrado pide confirmación antes de eliminar", () => {
    const onDelete = vi.fn();
    render(
      <AdminPanel
        abierto
        esAdmin
        productos={[producto]}
        editando={null}
        onClose={vi.fn()}
        onLogout={vi.fn()}
        onSave={vi.fn()}
        onDelete={onDelete}
        onEditandoListo={vi.fn()}
        sections={[]}
        onSectionToggle={vi.fn()}
        onSectionReorder={vi.fn()}
        onSectionUpdateConfig={vi.fn()}
      />,
    );

    fireEvent.click(screen.getAllByTitle("Eliminar")[0]);
    expect(screen.getByText(/eliminar esta pieza/i)).not.toBeNull();
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /eliminar pieza/i }));
    expect(onDelete).toHaveBeenCalledWith("p-1");
  });

  it("coloca las acciones móviles en una grilla separada, sin solapamientos", () => {
    const { container } = renderPanel();
    const accionesEnGrilla = Array.from(container.querySelectorAll("div")).some(
      (el) =>
        typeof el.className === "string" &&
        el.className.includes("grid-cols-2") &&
        el.className.includes("border-t"),
    );

    expect(accionesEnGrilla).toBe(true);
    expect(screen.getAllByLabelText("Cerrar panel")).toHaveLength(1);
  });

  it("muestra categoría, precio y stock en cada pieza con botones de 44 px", () => {
    renderPanel();

    const fila = screen.getByText("Rosario Luz de María").closest("li");
    expect(fila).not.toBeNull();
    expect(fila?.textContent).toContain("Rosarios");
    expect(fila?.textContent).toContain("Bs. 549,00");
    expect(fila?.textContent).toContain("4 uds.");
    expect(screen.getAllByTitle("Editar")[0].className).toContain("min-h-11");
  });
});
