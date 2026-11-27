import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("../contexts/CartContext", () => ({
  useCart: () => ({ totalItems: 2 }),
}));
vi.mock("../contexts/CurrencyContext", () => ({
  useCurrency: () => ({ moneda: "USD", toggle: vi.fn(), cargando: false }),
}));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));

import Header from "../components/Header";

afterEach(cleanup);

function renderHeader(esAdmin = false) {
  render(
    <Header
      user={null}
      esAdmin={esAdmin}
      onAdmin={vi.fn()}
      irA={vi.fn()}
      favoritos={["p-1"]}
      onToggleFavorito={vi.fn()}
      onAuthClick={vi.fn()}
      onLogout={vi.fn()}
      onFavoritosClick={vi.fn()}
      onCarritoClick={vi.fn()}
    />,
  );
}

describe("controles superiores de la cabecera", () => {
  it("muestra etiquetas visibles en los controles de icono", () => {
    renderHeader();
    expect(screen.getByRole("button", { name: /favoritos/i })).not.toBeNull();
    expect(screen.getByRole("button", { name: /carrito/i })).not.toBeNull();
    expect(screen.getByRole("button", { name: /ingresar|mi cuenta/i })).not.toBeNull();
  });

  it("usa el logo nuevo en la cabecera", () => {
    renderHeader();
    const logo = screen.getByAltText("Epikas") as HTMLImageElement;
    expect(logo.getAttribute("src")).toContain("logo-nuevo");
  });

  it("muestra el acceso de administración de forma clara", () => {
    renderHeader(true);
    expect(screen.getByRole("button", { name: /panel de administración/i })).not.toBeNull();
  });
});
