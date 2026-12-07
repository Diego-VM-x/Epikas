import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../contexts/CartContext", () => ({
  useCart: () => ({ addItem: vi.fn(), items: [], totalItems: 0 }),
}));
vi.mock("../contexts/CurrencyContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../contexts/CurrencyContext")>();
  return {
    ...actual,
    useCurrency: () => ({
      moneda: "USD",
      toggle: vi.fn(),
      cargando: false,
      convertir: (n: number) => n,
    }),
    formatearPrecioDual: () => ({ grande: "$1.00", pequeño: "Bs. 1,00" }),
  };
});
vi.mock("../hooks/useProductos", () => ({
  useProductos: vi.fn(() => ({ productos: [], loading: false })),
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

import { useProductos } from "../hooks/useProductos";
import CatalogoPage from "../components/CatalogoPage";
import ProductoPage from "../components/ProductoPage";
import { Route, Routes } from "react-router-dom";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario de prueba",
  slug: "rosario-prueba",
  categoria: "rosarios",
  precio: 549,
  material: "Acero inoxidable",
  descripcion: "Rosario artesanal de prueba",
  imagen: "/prueba.webp",
  stock: 3,
};

describe("navegación de la tienda", () => {
  it("muestra el catálogo vacío sin productos de ejemplo cuando Firestore no tiene piezas", async () => {
    vi.mocked(useProductos).mockReturnValue({
      productos: [],
      loading: false,
    } as unknown as ReturnType<typeof useProductos>);

    render(
      <MemoryRouter initialEntries={["/catalogo"]}>
        <Routes>
          <Route
            path="/catalogo"
            element={
              <CatalogoPage favoritos={[]} esFavorito={() => false} onToggleFavorito={vi.fn()} />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    // El encabezado de sección sigue presente, pero no hay tarjetas de producto.
    expect(await screen.findByRole("heading", { level: 2, name: /piezas con/i })).toBeTruthy();
    expect(screen.queryAllByText(/rosario de cuentas y acero/i)).toHaveLength(0);
  });

  it("muestra un estado 404 para un slug inexistente", async () => {
    vi.mocked(useProductos).mockReturnValue({
      productos: [],
      loading: false,
    } as unknown as ReturnType<typeof useProductos>);

    render(
      <MemoryRouter initialEntries={["/catalogo/no-existe"]}>
        <Routes>
          <Route path="/catalogo/:slug" element={<ProductoPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/no encontramos esta pieza/i)).toBeTruthy();
  });

  it("muestra la ficha del producto cuando existe en Firestore", async () => {
    vi.mocked(useProductos).mockReturnValue({
      productos: [producto],
      loading: false,
    } as unknown as ReturnType<typeof useProductos>);

    render(
      <MemoryRouter initialEntries={["/catalogo/rosario-prueba"]}>
        <Routes>
          <Route path="/catalogo/:slug" element={<ProductoPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: /rosario de prueba/i }),
    ).toBeTruthy();
    const jsonLd = document.querySelector('script[type="application/ld+json"]');
    expect(jsonLd?.textContent).toContain('"@type":"Product"');
    expect(screen.getByRole("button", { name: /añadir al carrito/i })).toBeTruthy();
  });

  it("el corazón del catálogo guarda el producto en favoritos", async () => {
    vi.mocked(useProductos).mockReturnValue({
      productos: [producto],
      loading: false,
    } as unknown as ReturnType<typeof useProductos>);

    const onToggleFavorito = vi.fn();
    render(
      <MemoryRouter initialEntries={["/catalogo"]}>
        <Routes>
          <Route
            path="/catalogo"
            element={
              <CatalogoPage
                favoritos={[]}
                esFavorito={() => false}
                onToggleFavorito={onToggleFavorito}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const corazon = await screen.findByRole("button", { name: /agregar a favoritos/i });
    fireEvent.click(corazon);
    expect(onToggleFavorito).toHaveBeenCalledWith("p-1");
  });

  it("el corazón del catálogo refleja el favorito guardado", async () => {
    vi.mocked(useProductos).mockReturnValue({
      productos: [producto],
      loading: false,
    } as unknown as ReturnType<typeof useProductos>);

    render(
      <MemoryRouter initialEntries={["/catalogo"]}>
        <Routes>
          <Route
            path="/catalogo"
            element={
              <CatalogoPage
                favoritos={["p-1"]}
                esFavorito={(id) => id === "p-1"}
                onToggleFavorito={vi.fn()}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole("button", { name: /quitar de favoritos/i })).toBeTruthy();
  });
});
