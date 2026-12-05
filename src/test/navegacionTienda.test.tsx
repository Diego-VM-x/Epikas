import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../contexts/CartContext", () => ({
  useCart: () => ({ addItem: vi.fn(), items: [], totalItems: 0 }),
}));
vi.mock("../contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    moneda: "USD",
    toggle: vi.fn(),
    cargando: false,
    convertir: (n: number) => n,
  }),
  formatearPrecioDual: () => ({ grande: "$1.00", pequeño: "Bs. 1,00" }),
}));
vi.mock("../hooks/useProductos", () => ({
  useProductos: () => ({ productos: [], loading: false }),
}));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ user: null, isAdmin: false, loading: false }),
}));
vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));
vi.mock("../lib/valoraciones", () => ({
  listarTodasValoraciones: vi.fn(async () => []),
  listarValoraciones: vi.fn(async () => []),
}));
vi.mock("../components/Reveal", async () => {
  const React = await import("react");
  return {
    default: ({ children, className }: { children?: unknown; className?: string }) =>
      React.createElement("div", { className }, children as never),
  };
});

import CatalogoPage from "../components/CatalogoPage";
import ProductoPage from "../components/ProductoPage";
import { Route, Routes } from "react-router-dom";

describe("navegación de la tienda", () => {
  it("muestra el catálogo con productos de ejemplo cuando Firestore está vacío", async () => {
    render(
      <MemoryRouter initialEntries={["/catalogo"]}>
        <Routes>
          <Route path="/catalogo" element={<CatalogoPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { level: 2, name: /piezas con/i })).toBeTruthy();
    expect(screen.getAllByText(/rosario de cuentas y acero/i).length).toBeGreaterThan(0);
  });

  it("muestra la ficha navegable y su JSON-LD de producto", async () => {
    render(
      <MemoryRouter initialEntries={["/catalogo/rosario-cuentas-acero"]}>
        <Routes>
          <Route path="/catalogo/:slug" element={<ProductoPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: /rosario de cuentas y acero/i }),
    ).toBeTruthy();
    const jsonLd = document.querySelector('script[type="application/ld+json"]');
    expect(jsonLd?.textContent).toContain('"@type":"Product"');
    expect(screen.getByRole("button", { name: /añadir al carrito/i })).toBeTruthy();
  });

  it("organiza la ficha en tres zonas: galería, información y caja de compra", async () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/catalogo/rosario-cuentas-acero"]}>
        <Routes>
          <Route path="/catalogo/:slug" element={<ProductoPage />} />
        </Routes>
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { level: 1, name: /rosario de cuentas y acero/i });

    const layout = container.querySelector("main > div");
    expect(layout?.className).toContain("ficha-producto");
    expect(screen.getByLabelText("Comprar esta pieza").className).toContain("ficha-compra");
    expect(screen.getByTestId("imagen-ficha").parentElement?.parentElement?.className).toContain(
      "ficha-galeria",
    );

    // La información completa se muestra sin plegar y la opinión vive en la ficha.
    expect(container.querySelectorAll("details")).toHaveLength(0);
    expect(screen.getByText("Materiales")).toBeTruthy();
    expect(screen.getByText("Medidas")).toBeTruthy();
    expect(screen.getByText("Cuidados")).toBeTruthy();
    expect(screen.getByText("Entrega y cuidado")).toBeTruthy();

    // La galería usa un tamaño contenido para que quepa todo el contenido.
    expect(screen.getByTestId("imagen-ficha").parentElement?.className).toContain("max-w-[320px]");

    // No se abre ningún modal: la ficha es una página de la web.
    expect(container.querySelector('[data-testid="detalle-modal"]')).toBeNull();
  });

  it("muestra un estado 404 para un slug inexistente", async () => {
    render(
      <MemoryRouter initialEntries={["/catalogo/no-existe"]}>
        <Routes>
          <Route path="/catalogo/:slug" element={<ProductoPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/no encontramos esta pieza/i)).toBeTruthy();
  });
});
