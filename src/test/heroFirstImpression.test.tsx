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
  badge2: "Hecho a mano",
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

/** Las seis frases de la franja de beneficios que deben desaparecer del hero. */
const BENEFICIOS_ELIMINADOS = [
  "Bendecida en el taller",
  "Cada pieza, consagrada en oración",
  "Plata .925 y oro 18k",
  "Materiales nobles, sin excepciones",
  "Envío a todo Venezuela",
  "Rastreable, hasta tu puerta",
];

function muchasPiezas(total: number): Producto[] {
  return Array.from({ length: total }, (_, i) => ({
    ...producto,
    id: `p-${i + 1}`,
    nombre: `Pieza ${i + 1}`,
  }));
}

afterEach(() => {
  cleanup();
  config.destacados_ids = [];
  config.producto_destacado_id = null;
});

describe("primera impresión del inicio (wireframe centrado)", () => {
  it("usa solo el banner configurable como fondo y centra titular y descripción", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const hero = screen.getByTestId("hero-copia").closest("section");
    expect(hero?.getAttribute("style")).toContain("hero-banner.png");
    expect(hero?.getAttribute("style")).toContain("background-size: cover");

    const titular = screen.getByRole("heading", { level: 1 });
    expect(titular.textContent).toContain("TU FE,");
    expect(titular.textContent).toContain("HECHA");
    expect(titular.textContent).toContain("joya");
    expect(titular.className).toContain("text-center");

    const descripcion = screen.getByTestId("hero-descripcion");
    expect(descripcion.className).toContain("text-center");
    expect(screen.getByText("Piezas hechas a mano.").className).toContain("text-center");
    expect(descripcion.parentElement?.className).toContain("items-center");
  });

  it("elimina por completo la vitrina de arco de catedral", () => {
    config.producto_destacado_id = "p-1";
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    expect(screen.queryByTestId("hero-vitrina")).toBeNull();
    expect(screen.queryByText(/Pieza Maestra del Mes/i)).toBeNull();
    expect(screen.queryByText(/Cambiar pieza/i)).toBeNull();
    expect(screen.queryByText(/Garantía de por vida/i)).toBeNull();
    expect(screen.queryByText(/Pedir por WhatsApp/i)).toBeNull();
    // El id antiguo ya no controla ninguna pieza: solo queda el banner de fondo.
    expect(screen.getByTestId("hero-copia").closest("section")?.style.backgroundImage).toContain(
      "hero-banner.png",
    );
  });

  it("integra el logotipo y el wordmark de la marca en la zona superior", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const marca = screen.getByTestId("hero-marca");
    const logo = screen.getByTestId("hero-logo") as HTMLImageElement;
    expect(logo.getAttribute("src")).toContain("logo-nuevo");
    expect(logo.getAttribute("alt")).toBe("Epikas");
    expect(marca.contains(logo)).toBe(true);
    expect(screen.getByText("EPIKAS")).not.toBeNull();
    expect(screen.getByText(/tu fe, hecha joya/i)).not.toBeNull();
    expect(marca.className).toContain("text-center");
  });

  it("no muestra ninguna de las seis frases de los antiguos beneficios", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const texto = document.body.textContent ?? "";
    for (const frase of BENEFICIOS_ELIMINADOS) {
      expect(texto).not.toContain(frase);
    }
    expect(screen.queryByTestId("hero-beneficios")).toBeNull();
  });

  it("muestra piezas reales con precio y acceso directo", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const destacados = screen.getByTestId("hero-destacado");
    expect(destacados).not.toBeNull();
    expect(screen.getByTestId("piezas-que-enamoran").textContent).toContain(
      "Piezas que enamoran hoy",
    );
    expect(screen.getAllByText(/Rosario Luz de María/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ver pieza/i).length).toBeGreaterThan(0);
    expect(destacados.querySelectorAll("a svg").length).toBeGreaterThan(0);
  });

  it("usa solo las piezas elegidas por el administrador", () => {
    config.destacados_ids = ["p-2"];
    const otra: Producto = { ...producto, id: "p-2", nombre: "Medalla Elegida" };
    render(<Portada onExplorar={vi.fn()} productos={[producto, otra]} esAdmin={false} />);

    const destacados = screen.getByTestId("hero-destacado");
    const tarjetas = destacados.querySelectorAll("a");
    expect(tarjetas).toHaveLength(1);
    expect(destacados.textContent).toContain("Medalla Elegida");
    expect(destacados.textContent).not.toContain("Rosario Luz de María");
  });

  it("muestra como máximo cinco piezas destacadas y conserva los dos CTA", () => {
    const piezas = muchasPiezas(8);
    render(<Portada onExplorar={vi.fn()} productos={piezas} esAdmin={false} />);

    const destacados = screen.getByTestId("hero-destacado");
    expect(destacados.querySelectorAll("a")).toHaveLength(5);
    expect(destacados.querySelectorAll("a")[0].textContent).toContain("Pieza 1");
    expect(destacados.querySelectorAll("a")[4].textContent).toContain("Pieza 5");
    expect(destacados.textContent).not.toContain("Pieza 6");
    expect(screen.getByRole("button", { name: /explorar catálogo/i })).not.toBeNull();
    expect(screen.getByRole("link", { name: /encargo personalizado/i })).not.toBeNull();

    // Aunque el panel guarde más de cinco ids, el límite se respeta.
    cleanup();
    config.destacados_ids = piezas.map((p) => p.id);
    render(<Portada onExplorar={vi.fn()} productos={piezas} esAdmin={false} />);
    expect(screen.getByTestId("hero-destacado").querySelectorAll("a")).toHaveLength(5);
  });

  it("muestra los dos CTA centrados con iconos SVG y sin emoji", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const explorar = screen.getByRole("button", { name: /explorar catálogo/i });
    const whatsapp = screen.getByRole("link", { name: /encargo personalizado/i });
    expect(explorar).not.toBeNull();
    expect(whatsapp).not.toBeNull();
    expect(whatsapp.getAttribute("href")).toContain("wa.me");

    const cta = screen.getByTestId("hero-cta");
    expect(cta.className).toContain("justify-center");
    expect(cta.contains(explorar)).toBe(true);
    expect(cta.contains(whatsapp)).toBe(true);
    expect(explorar.querySelector("svg")).not.toBeNull();
    expect(whatsapp.querySelector("svg")).not.toBeNull();
    expect(whatsapp.querySelector("svg")?.getAttribute("class")).toContain("emerald-400");
    expect(document.body.textContent).not.toMatch(/✨|💬|🔗|🇲🇽|🛡️/);
  });

  it("deja el bloque de piezas destacadas a ancho completo, fuera del contenedor centrado", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const destacados = screen.getByTestId("hero-destacado");
    const contenedor = screen.getByTestId("hero-descripcion").closest(".flex-1");

    expect(destacados.className).toContain("w-full");
    expect(destacados.className).not.toContain("max-w");
    expect(destacados.parentElement).toBe(contenedor?.parentElement);
    expect(contenedor?.contains(destacados)).toBe(false);
    expect(contenedor?.className).toContain("px-4");
    expect(destacados.parentElement?.className).not.toContain("px-4");
    expect(destacados.contains(screen.getByTestId("piezas-que-enamoran"))).toBe(true);
    expect(destacados.querySelector("div.grid")?.className).toContain("grid-cols-1");
    expect(destacados.querySelector("div.grid")?.className).toContain("xl:grid-cols-5");
  });

  it("coloca la foto a la izquierda y el resumen a la derecha en cada tarjeta", () => {
    const conGalería: Producto = {
      ...producto,
      id: "p-galeria",
      nombre: "Medalla con galería",
      imagenes: ["/primera.webp", "/segunda.webp"],
    };
    render(<Portada onExplorar={vi.fn()} productos={[conGalería]} esAdmin={false} />);

    const tarjetas = screen.getByTestId("hero-destacado").querySelectorAll("a");
    expect(tarjetas).toHaveLength(1);

    const tarjeta = tarjetas[0];
    expect(tarjeta.className).toContain("grid-cols-[1.05fr_1fr]");
    const columnaImagen = tarjeta.children[0] as HTMLElement;
    const columnaInfo = tarjeta.children[1] as HTMLElement;
    expect(columnaImagen.className).toContain("justify-center");

    const imagen = columnaImagen.querySelector("img");
    expect(imagen).not.toBeNull();
    expect(imagen?.getAttribute("src")).toBe("/primera.webp");
    expect(imagen?.className).toContain("object-contain");
    expect(imagen?.getAttribute("loading")).toBe("lazy");

    expect(columnaInfo.textContent).toContain("Medalla con galería");
    expect(columnaInfo.textContent).not.toContain(producto.descripcion);
    expect(columnaInfo.textContent).toContain("Ver pieza");
    expect(columnaInfo.querySelector("svg")).not.toBeNull();
  });

  it("apila los cuatro bloques en orden, sin hueco vacío ni solape", () => {
    render(<Portada onExplorar={vi.fn()} productos={[producto]} esAdmin={false} />);

    const copia = screen.getByTestId("hero-copia");
    const marca = screen.getByTestId("hero-marca");
    const descripcion = screen.getByTestId("hero-descripcion");
    const cta = screen.getByTestId("hero-cta");
    const destacados = screen.getByTestId("hero-destacado");
    const siguiente = Node.DOCUMENT_POSITION_FOLLOWING;

    // Un único contenedor centrado para la copia, fuera queda el bloque full-bleed.
    const contenedor = descripcion.closest(".flex-1");
    expect(contenedor?.contains(copia)).toBe(true);
    expect(contenedor?.contains(marca)).toBe(true);
    expect(contenedor?.contains(cta)).toBe(true);
    expect(contenedor?.contains(destacados)).toBe(false);
    expect(destacados.parentElement).toBe(contenedor?.parentElement);
    expect(contenedor?.className).toContain("flex-col");
    expect(contenedor?.className).toContain("items-center");

    // Orden móvil = orden de escritorio: titular → marca → descripción → CTA → destacadas.
    expect(copia.compareDocumentPosition(marca) & siguiente).toBeTruthy();
    expect(marca.compareDocumentPosition(descripcion) & siguiente).toBeTruthy();
    expect(descripcion.compareDocumentPosition(cta) & siguiente).toBeTruthy();
    expect(cta.compareDocumentPosition(destacados) & siguiente).toBeTruthy();

    // Sin vitrina flotante ni franja de beneficios; rejilla adaptable hasta 5 columnas.
    expect(screen.queryByTestId("hero-vitrina")).toBeNull();
    expect(screen.queryByTestId("hero-beneficios")).toBeNull();
    expect(destacados.className).toContain("border-t");
    expect(destacados.querySelector("div.grid")?.className).toContain("grid-cols-1");
    expect(destacados.querySelector("div.grid")?.className).toContain("xl:grid-cols-5");
  });
});
