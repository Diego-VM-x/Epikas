import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

/** Estado mutable del hook simulado: por defecto la config ya cargó. */
const estadoHero = { cargando: false };

const config = {
  titulo_linea1: "TU FE,",
  titulo_linea2: "HECHA",
  titulo_joya: "a mano",
  subtitulo: "Piezas de bisutería artesanal católica hechas a mano con acero, cuentas y tela.",
  escritura: "«Yo soy la luz del mundo.»",
  referencia: "— San Juan 8, 12",
  taller_texto: "Taller activo: piezas hechas a mano en lotes pequeños",
  badge1: "Bisutería Artesanal Católica",
  badge2: "Acero, cuentas y tela · hecho a mano",
  banner_url: "/hero-banner.webp",
  producto_destacado_id: null as string | null,
  destacados_ids: [] as string[],
};

vi.mock("../hooks/usePortadaConfig", () => ({
  usePortadaConfig: () => ({
    config,
    loading: estadoHero.cargando,
    updateField: vi.fn(),
    defaults: config,
  }),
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
    formatearPrecioDual: () => ({ grande: "$549.00", pequeño: "Bs. 20.038,50" }),
  };
});
vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));

import Portada from "../components/Portada";
import { urlImagenConVersion } from "../lib/galeria";
import type { Producto } from "../types";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Acero inoxidable · cuentas",
  descripcion: "Rosario artesanal con cuentas.",
  imagen: "/img.webp",
  stock: 6,
};

/** Catálogo de prueba: la portada debe recibirlo pero no renderizar ninguna pieza. */
const productos: Producto[] = [
  producto,
  { ...producto, id: "p-2", nombre: "Medalla Elegida" },
  { ...producto, id: "p-3", nombre: "Anillo de Promesa" },
];

/** Detecta emojis pictográficos (sin tocar acentos ni signos tipográficos). */
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]|\uFE0F/u;

beforeEach(() => {
  estadoHero.cargando = false;
});

afterEach(() => {
  cleanup();
  config.destacados_ids = [];
  config.producto_destacado_id = null;
  estadoHero.cargando = false;
});

describe("primera impresión del inicio (hero centrado sin marca ni destacados)", () => {
  it("usa solo el banner configurable como fondo, con cover", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const hero = screen.getByTestId("hero-copia").closest("section");
    expect(hero?.getAttribute("style")).toContain("hero-banner.webp");
    expect(hero?.getAttribute("style")).toContain("background-size: cover");
    expect(hero?.getAttribute("style")).toContain("background-position: center");
  });

  it("mientras carga no pinta el banner por defecto y mantiene el fondo vino", () => {
    estadoHero.cargando = true;
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const hero = screen.getByTestId("hero-copia").closest("section") as HTMLElement;
    const estilo = hero.getAttribute("style") ?? "";
    expect(hero.className).toContain("bg-vino-950");
    expect(estilo).not.toContain("background-image");
    expect(estilo).not.toContain("hero-banner.webp");
  });

  it("al cargar usa la URL configurada con un parámetro v que invalida la caché", () => {
    estadoHero.cargando = false;
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const hero = screen.getByTestId("hero-copia").closest("section") as HTMLElement;
    const estilo = hero.getAttribute("style") ?? "";
    expect(estilo).toContain("background-image");
    expect(estilo).toContain(config.banner_url);
    expect(estilo).toContain("v=");
    expect(estilo).toContain(urlImagenConVersion(config.banner_url));
  });

  it("urlImagenConVersion es determinista y respeta una query existente", () => {
    expect(urlImagenConVersion("/hero-banner.webp")).toBe(
      "/hero-banner.webp?v=%2Fhero-banner.webp",
    );

    const tigris = "https://epikas-catalogo.t3.storage.dev/catalogo/banner.png";
    expect(urlImagenConVersion(tigris)).toBe(
      `/api/image?key=catalogo%2Fbanner.png&v=${encodeURIComponent(tigris)}`,
    );
    expect(urlImagenConVersion(tigris)).toBe(urlImagenConVersion(tigris));
  });

  it("muestra el titular centrado y conserva el texto configurable", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const titular = screen.getByRole("heading", { level: 1 });
    expect(titular.textContent).toContain("TU FE,");
    expect(titular.textContent).toContain("HECHA");
    expect(titular.textContent).toContain("a mano");
    expect(titular.className).toContain("text-center");
    expect(titular.className).toContain("mx-auto");
  });

  it("apila todo en una sola columna centrada sin rejilla de dos columnas", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const copia = screen.getByTestId("hero-copia");
    expect(copia.className).toContain("flex-col");
    expect(copia.className).toContain("items-center");
    expect(copia.className).toContain("justify-center");
    expect(copia.className).toContain("text-center");
    expect(copia.className).toContain("mx-auto");
    expect(copia.className).not.toContain("grid-cols-2");

    const titular = screen.getByRole("heading", { level: 1 });
    expect(copia.contains(titular)).toBe(true);

    const insignias = screen.getByText(config.badge1).closest(".flex-wrap");
    expect(insignias?.className).toContain("justify-center");
    expect(insignias?.className).toContain("items-center");

    const cta = screen.getByTestId("hero-cta");
    expect(cta.className).toContain("justify-center");
    expect(cta.className).toContain("items-center");
    expect(cta.className).toContain("text-center");
  });

  it("elimina por completo el logo, el wordmark y la línea de marca", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const section = screen.getByTestId("hero-copia").closest("section") as HTMLElement;
    expect(screen.queryByTestId("hero-marca")).toBeNull();
    expect(screen.queryByTestId("hero-logo")).toBeNull();
    expect(section.innerHTML).not.toContain("logo-nuevo");
    expect(screen.queryByText("EPIKAS")).toBeNull();
    expect(screen.queryByText(/tu fe, hecha joya/i)).toBeNull();
    expect(section.querySelector("img")).toBeNull();
  });

  it("restaura el texto descriptivo centrado con sus campos", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const descripcion = screen.getByTestId("hero-descripcion");
    expect(descripcion.className).toContain("text-center");
    expect(descripcion.className).toContain("items-center");
    expect(descripcion.className).toContain("mx-auto");
    expect(descripcion.className).toContain("max-w-3xl");
    expect(descripcion.className).toContain("flex-col");

    expect(screen.getByText(config.subtitulo).className).toContain("text-center");
    expect(screen.getByText(config.subtitulo).className).toContain("text-marfil-100");
    expect(screen.getByText(/Yo soy la luz del mundo/i).className).toContain("text-center");
    expect(screen.getByText("— San Juan 8, 12").className).toContain("text-oro-400");
    expect(screen.getByText(config.taller_texto)).not.toBeNull();
    expect(screen.getByText(/Bisutería artesanal de fe/i)).not.toBeNull();
    expect(descripcion.querySelector(".animate-pulse.bg-emerald-400")).not.toBeNull();
    expect(screen.queryByTestId("hero-beneficios")).toBeNull();
  });

  it("no renderiza piezas destacadas aunque reciba productos", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    expect(productos.length).toBeGreaterThan(0);
    expect(screen.queryByTestId("hero-destacado")).toBeNull();
    expect(screen.queryByTestId("piezas-que-enamoran")).toBeNull();
    expect(screen.queryByText(/Piezas que enamoran hoy/i)).toBeNull();
    expect(screen.queryByText(producto.nombre)).toBeNull();
    expect(screen.queryByText(/Ver pieza/i)).toBeNull();

    const section = screen.getByTestId("hero-copia").closest("section") as HTMLElement;
    // El único enlace del hero es el CTA de WhatsApp, nunca una ficha de producto.
    const enlaces = Array.from(section.querySelectorAll("a"));
    expect(enlaces).toHaveLength(1);
    expect(enlaces[0].getAttribute("href")).toContain("wa.me");
  });

  it("anima los bloques con Reveal escalonado (insignias, titular, texto y CTA)", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const revelarInsignias = screen.getByText(config.badge1).closest(".revelar");
    const revelarTitular = screen.getByRole("heading", { level: 1 }).closest(".revelar");
    const revelarTexto = screen.getByTestId("hero-descripcion").closest(".revelar");
    const revelarCta = screen.getByTestId("hero-cta").closest(".revelar");

    for (const bloque of [revelarInsignias, revelarTitular, revelarTexto, revelarCta]) {
      expect(bloque).not.toBeNull();
      expect(bloque?.className).toContain("revelar");
    }

    // Cada bloque visible tiene su propio wrapper (no comparten el mismo).
    expect(revelarInsignias).not.toBe(revelarTitular);
    expect(revelarTitular).not.toBe(revelarTexto);
    expect(revelarTexto).not.toBe(revelarCta);
  });

  it("muestra los dos CTA centrados con iconos SVG y sin emoji", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin={false} />);

    const explorar = screen.getByRole("button", { name: /explorar catálogo/i });
    const whatsapp = screen.getByRole("link", { name: /encargo personalizado/i });

    expect(explorar.querySelector("svg")).not.toBeNull();
    expect(whatsapp.querySelector("svg")).not.toBeNull();
    expect(whatsapp.className).toContain("bg-emerald-700");
    expect(whatsapp.getAttribute("href")).toContain("wa.me");

    const cta = screen.getByTestId("hero-cta");
    expect(cta.contains(explorar)).toBe(true);
    expect(cta.contains(whatsapp)).toBe(true);

    // Movimiento sutil y respetuoso con reduced motion.
    for (const control of [explorar, whatsapp]) {
      expect(control.className).toContain("transition");
      expect(control.className).toContain("duration-300");
      expect(control.className).toContain("hover:-translate-y-0.5");
      expect(control.className).toContain("active:translate-y-0");
      expect(control.className).toContain("motion-reduce:transition-none");
      expect(control.className).toContain("motion-reduce:hover:translate-y-0");
      expect(control.className).toMatch(/hover:shadow-/);
    }

    const texto = document.body.textContent ?? "";
    expect(EMOJI.test(texto)).toBe(false);
  });

  it("conserva los editores de insignias, titular y texto descriptivo", () => {
    render(<Portada onExplorar={vi.fn()} productos={productos} esAdmin />);

    const botonesEditar = screen.getAllByTitle("Editar");
    expect(botonesEditar.length).toBe(6);

    // Insignia 1
    fireEvent.click(botonesEditar[0]);
    expect(screen.getByDisplayValue(config.badge1)).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    // Insignia 2
    fireEvent.click(screen.getAllByTitle("Editar")[1]);
    expect(screen.getByDisplayValue(config.badge2)).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    // Titular: edita línea 1, línea 2 y la palabra destacada
    fireEvent.click(screen.getAllByTitle("Editar")[2]);
    expect(screen.getByDisplayValue(config.titulo_linea1)).not.toBeNull();
    expect(screen.getByDisplayValue(config.titulo_linea2)).not.toBeNull();
    expect(screen.getByDisplayValue(config.titulo_joya)).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /listo/i }));

    // Subtítulo
    fireEvent.click(screen.getAllByTitle("Editar")[3]);
    expect(screen.getByDisplayValue(config.subtitulo)).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));

    // Escritura + referencia
    fireEvent.click(screen.getAllByTitle("Editar")[4]);
    expect(screen.getByDisplayValue(config.escritura)).not.toBeNull();
    expect(screen.getByDisplayValue(config.referencia)).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /listo/i }));

    // Taller
    fireEvent.click(screen.getAllByTitle("Editar")[5]);
    expect(screen.getByDisplayValue(config.taller_texto)).not.toBeNull();
  });
});
