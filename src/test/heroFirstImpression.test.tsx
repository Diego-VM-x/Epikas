import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const config = {
  titulo_linea1: "TU FE,",
  titulo_linea2: "HECHA",
  titulo_joya: "joya",
  subtitulo: "Piezas hechas a mano.",
  escritura: "«Yo soy la luz del mundo.»",
  referencia: "— San Juan 8, 12",
  taller_texto: "Taller activo",
  badge1: "Colección Sacra 2026",
  badge2: "Bendecida en el Taller",
  banner_url: "/hero-banner.png",
  producto_destacado_id: null as string | null,
  destacados_ids: [] as string[],
};

vi.mock("../hooks/usePortadaConfig", () => ({
  usePortadaConfig: () => ({ config, loading: false, updateField: vi.fn(), defaults: config }),
}));
vi.mock("../contexts/CurrencyContext", () => ({
  useCurrency: () => ({
    moneda: "USD",
    toggle: vi.fn(),
    cargando: false,
    convertir: (n: number) => n,
  }),
  formatearPrecioDual: () => ({ grande: "$549.00", pequeño: "Bs. 20.038,50" }),
}));
vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));

import Portada from "../components/Portada";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Baño de oro 18k",
  descripcion: "Rosario artesanal con cuentas de cristal facetado.",
  imagen: "/img.webp",
  stock: 6,
};

afterEach(cleanup);

describe("primera impresión del inicio", () => {
  it("muestra una pieza real con precio y acceso directo en el hero", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    expect(screen.getByTestId("hero-destacado")).not.toBeNull();
    expect(screen.getAllByText(/Rosario Luz de María/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ver pieza/i).length).toBeGreaterThan(0);
    const hero = screen.getByTestId("hero-destacado").closest("section");
    expect(hero?.getAttribute("style")).toContain("hero-banner.png");
  });

  it("usa solo las piezas elegidas por el administrador", () => {
    config.destacados_ids = ["p-2"];
    const otra: Producto = { ...producto, id: "p-2", nombre: "Medalla Elegida" };
    render(<Portada onExplorar={vi.fn()} productos={[producto, otra]} esAdmin={false} />);

    const destacados = screen.getByTestId("hero-destacado");
    expect(destacados.textContent).toContain("Medalla Elegida");
    expect(destacados.textContent).not.toContain("Rosario Luz de María");
    config.destacados_ids = [];
  });

  it("integra el logotipo, el wordmark y el tagline de la marca en el hero", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const logo = screen.getByTestId("hero-logo") as HTMLImageElement;
    expect(logo.getAttribute("src")).toContain("logo-nuevo");
    expect(logo.getAttribute("alt")).toBe("Epikas");
    expect(screen.getByText("EPIKAS")).not.toBeNull();
    expect(screen.getByText(/tu fe, hecha joya/i)).not.toBeNull();
  });

  it("muestra los CTA con texto visible e iconos SVG, sin emoji", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    expect(screen.getByRole("button", { name: /explorar catálogo/i })).not.toBeNull();
    expect(screen.getByRole("link", { name: /encargo personalizado/i })).not.toBeNull();
    expect(screen.queryByText(/✨|💬|🔗|🇲🇽|🛡️/)).toBeNull();

    const tarjetas = screen.getByTestId("hero-destacado").querySelectorAll("a svg");
    expect(tarjetas.length).toBeGreaterThan(0);
  });

  it("usa la pieza destacada elegida por el administrador", () => {
    config.producto_destacado_id = "p-2";
    const otra: Producto = { ...producto, id: "p-2", nombre: "Cruz Elegida" };
    render(<Portada onExplorar={vi.fn()} productos={[producto, otra]} esAdmin={false} />);

    expect(screen.getAllByText(/Cruz Elegida/i).length).toBeGreaterThan(0);
    config.producto_destacado_id = null;
  });

  it("llena el hueco central con tres beneficios e iconos SVG, sin emojis", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const beneficios = screen.getByTestId("hero-beneficios");
    expect(beneficios).not.toBeNull();
    expect(beneficios.textContent).toContain("Bendecida en el taller");
    expect(beneficios.textContent).toContain("Plata .925 y oro 18k");
    expect(beneficios.textContent).toContain("Envío a todo Venezuela");
    expect(beneficios.querySelectorAll("svg")).toHaveLength(3);
    expect(beneficios.textContent).not.toMatch(/✨|💬|🔗|🇲🇽|🛡️/);
  });

  it("sitúa la franja de beneficios entre la copia/CTA y la vitrina, sin hueco vacío", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const beneficios = screen.getByTestId("hero-beneficios");
    const copia = screen.getByTestId("hero-copia");
    const cta = screen.getByRole("button", { name: /explorar catálogo/i });
    const vitrina = screen.getByTestId("hero-vitrina");
    const destacados = screen.getByTestId("hero-destacado");
    const siguiente = Node.DOCUMENT_POSITION_FOLLOWING;

    // Todas las zonas comparten el mismo grid del hero.
    const grid = beneficios.parentElement;
    expect(grid?.contains(copia)).toBe(true);
    expect(grid?.contains(vitrina)).toBe(true);
    expect(grid?.classList.contains("lg:grid-cols-12")).toBe(true);

    // En móvil los beneficios van justo bajo el CTA y antes de la firma y la vitrina;
    // en escritorio la columna central separa la copia de la pieza destacada.
    expect(copia.compareDocumentPosition(beneficios) & siguiente).toBeTruthy();
    expect(cta.compareDocumentPosition(beneficios) & siguiente).toBeTruthy();
    expect(beneficios.compareDocumentPosition(destacados) & siguiente).toBeTruthy();
    expect(beneficios.compareDocumentPosition(vitrina) & siguiente).toBeTruthy();

    // La franja es compacta en móvil (3 en fila) y columna vertical en lg+.
    expect(beneficios.className).toContain("grid-cols-3");
    expect(beneficios.className).toContain("lg:grid-cols-1");
    expect(beneficios.className).toContain("lg:row-span-2");
  });
});
