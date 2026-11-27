import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import AdminPanel from "../components/AdminPanel";
import { DEFAULT_SITE_CONFIG } from "../types";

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
      siteConfig={DEFAULT_SITE_CONFIG}
      onSiteConfigSave={vi.fn()}
      sections={[]}
      onSectionToggle={vi.fn()}
      onSectionReorder={vi.fn()}
      onSectionUpdateConfig={vi.fn()}
    />,
  );
}

describe("formulario del panel de administración", () => {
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
});
