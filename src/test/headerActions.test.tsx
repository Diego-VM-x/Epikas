import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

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

  it("destaca el botón verde de WhatsApp y el logo", () => {
    renderHeader();
    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    expect(whatsapp.className).toContain("bg-emerald-600");
    const logo = screen.getByAltText("Epikas") as HTMLImageElement;
    expect(logo.className).toContain("drop-shadow");
    expect(logo.className).toContain("h-14");
  });

  it("oculta las acciones secundarias de la barra en móvil (<lg)", () => {
    renderHeader();
    const acciones = screen.getByTestId("acciones-escritorio");
    expect(acciones.className).toContain("hidden");
    expect(acciones.className).toContain("lg:flex");

    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    expect(whatsapp.className).toContain("bg-emerald-600");
    expect(whatsapp.className).not.toContain("hidden");
    expect(screen.getByRole("button", { name: /abrir menú/i }).className).toContain("lg:hidden");
  });

  it("mueve búsqueda, favoritos, carrito y moneda al menú móvil", () => {
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: /abrir menú/i }));

    expect(screen.getAllByRole("button", { name: /buscar en catálogo/i }).length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByRole("button", { name: /favoritos/i }).length).toBeGreaterThan(1);
    expect(screen.getAllByRole("button", { name: /carrito/i }).length).toBeGreaterThan(1);
    expect(screen.getAllByRole("button", { name: /cambiar moneda/i }).length).toBeGreaterThan(1);

    const enlaces = screen.getAllByRole("link", { name: /contacta por whatsapp/i });
    expect(enlaces.length).toBe(2);
    expect(enlaces.every((enlace) => enlace.className.includes("bg-emerald-600"))).toBe(true);
  });

  it("oculta el panel de administración a usuarios normales", () => {
    renderHeader(false);
    expect(screen.queryByRole("button", { name: /panel de administración/i })).toBeNull();
  });

  it("usa los nuevos nombres de navegación y elimina Nuestra Fe", () => {
    renderHeader();
    expect(screen.getAllByRole("button", { name: "Sobre Epikas" }).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("button", { name: "Pedidos personalizados" }).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "El Atelier" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Nuestra Fe" })).toBeNull();
  });

  it("elimina la franja superior y lleva la moneda junto a WhatsApp", () => {
    renderHeader();
    expect(screen.queryByText(/bendecida en el taller/i)).toBeNull();
    expect(screen.queryByText(/\+58 424 530 7377/)).toBeNull();
    expect(screen.getByRole("button", { name: /cambiar moneda/i })).not.toBeNull();
    expect(screen.getByRole("link", { name: /contacta por whatsapp/i })).not.toBeNull();
  });

  it("muestra un logo grande sin el subtítulo dorado", () => {
    renderHeader();
    const logo = screen.getByAltText("Epikas") as HTMLImageElement;
    expect(logo.className).toContain("h-14");
    expect(screen.queryByText(/atelier sacro/i)).toBeNull();
    expect(screen.getByText("Epikas")).not.toBeNull();
  });

  it("no usa emoji en la moneda ni en WhatsApp", () => {
    renderHeader();
    expect(screen.queryByText("🌎")).toBeNull();
    const moneda = screen.getByRole("button", { name: /cambiar moneda/i });
    expect(moneda.querySelector("svg")).not.toBeNull();
    const whatsapp = screen.getByRole("link", { name: /contacta por whatsapp/i });
    expect(whatsapp.querySelector("svg")).not.toBeNull();
  });
});
