import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("../contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    moneda: "USD",
    toggle: vi.fn(),
    cargando: false,
    convertir: (n: number) => n,
  }),
  formatearPrecioDual: () => ({ grande: "$549.00", pequeño: "Bs. 20.038,50" }),
}));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));
vi.mock("../components/Reveal", async () => {
  const React = await import("react");
  return {
    default: ({ children, className }: { children?: unknown; className?: string }) =>
      React.createElement("div", { className }, children as never),
  };
});

import Catalogo from "../components/Catalogo";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Baño de oro 18k",
  descripcion: "Rosario artesanal.",
  imagen: "/img.webp",
  stock: 6,
};

function renderCatalogo() {
  return render(
    <Catalogo
      productos={Array.from({ length: 8 }, (_, i) => ({ ...producto, id: `p-${i}` }))}
      categoria="todos"
      onCategoria={vi.fn()}
      busqueda=""
      onBusqueda={vi.fn()}
      onVer={vi.fn()}
      esAdmin={false}
      onEditar={vi.fn()}
      onEliminar={vi.fn()}
      favoritos={[]}
      onToggleFavorito={vi.fn()}
      esFavorito={vi.fn(() => false)}
    />,
  );
}

afterEach(cleanup);

describe("catálogo responsive", () => {
  it("muestra varias columnas en pantallas grandes y dos en móvil", () => {
    const { container } = renderCatalogo();
    const grid = container.querySelector('[data-testid="catalogo-grid"]');
    expect(grid).not.toBeNull();
    const clases = grid?.className ?? "";
    expect(clases).toContain("grid-cols-2");
    expect(clases).toContain("xl:grid-cols-5");
  });
});
