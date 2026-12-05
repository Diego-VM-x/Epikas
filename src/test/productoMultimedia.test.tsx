import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../contexts/CartContext", () => ({ useCart: () => ({ addItem: vi.fn() }) }));
vi.mock("../lib/valoraciones", () => ({
  listarValoraciones: vi.fn(async () => []),
  guardarValoracion: vi.fn(async () => ({
    id: "v-nueva",
    productoId: "p-1",
    uid: "u-1",
    autor: "Marta",
    estrellas: 4,
    comentario: "Preciosa",
    fecha: "2026-02-01",
  })),
  eliminarValoracion: vi.fn(async () => undefined),
}));
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "u-1", uid: "u-1", email: "marta@example.com", nombre: "Marta" },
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
    formatearPrecioDual: (n: number) => ({ grande: `$${n}.00`, pequeño: `Bs. ${n}` }),
  };
});
vi.mock("../hooks/useProductos", () => ({ useProductos: vi.fn() }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  deleteDoc: vi.fn(),
  doc: vi.fn(() => ({})),
  onSnapshot: vi.fn(),
  query: vi.fn(),
  serverTimestamp: vi.fn(() => "timestamp"),
  setDoc: vi.fn(async () => undefined),
  updateDoc: vi.fn(),
  where: vi.fn(),
}));

import ProductoPage from "../components/ProductoPage";
import ValoracionesProducto from "../components/ValoracionesProducto";
import ColeccionesHistorias from "../components/ColeccionesHistorias";
import { useProductos } from "../hooks/useProductos";
import { COLECCIONES_DEFAULT } from "../lib/colecciones";
import type { Producto } from "../types";
import { guardarProducto, mapearProducto } from "../lib/firestore/productos";
import { eliminarValoracion, guardarValoracion, listarValoraciones } from "../lib/valoraciones";
import { setDoc } from "firebase/firestore";

const producto: Producto = {
  id: "p-1",
  nombre: "Rosario Luz de María",
  categoria: "rosarios",
  precio: 549,
  material: "Acero inoxidable · cuentas",
  descripcion: "Rosario artesanal con cuentas.",
  imagen: "/cover.jpg",
  imagenes: ["/cover.jpg", "/detalle.jpg", "/dorso.jpg"],
  valoraciones: [
    { autor: "Ana", estrellas: 5, comentario: "Hermoso", fecha: "2026-01-01" },
    { autor: "Luis", estrellas: 4 },
  ],
  stock: 3,
};

beforeEach(() => {
  vi.mocked(useProductos).mockReturnValue({
    productos: [producto],
    loading: false,
  } as unknown as ReturnType<typeof useProductos>);
});

afterEach(() => {
  cleanup();
  vi.mocked(setDoc).mockClear();
  vi.mocked(guardarValoracion).mockClear();
  vi.mocked(eliminarValoracion).mockClear();
  vi.mocked(listarValoraciones).mockClear();
});

/** Ficha de producto tal como la ve el cliente: dentro de la web, no en un modal. */
function renderFicha(pieza: Producto = producto) {
  vi.mocked(useProductos).mockReturnValue({
    productos: [pieza],
    loading: false,
  } as unknown as ReturnType<typeof useProductos>);

  return render(
    <MemoryRouter initialEntries={[`/catalogo/${pieza.slug ?? pieza.id}`]}>
      <Routes>
        <Route path="/catalogo/:slug" element={<ProductoPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ficha de producto", () => {
  it("muestra el nombre, el material y la información de la pieza", async () => {
    renderFicha();

    expect(
      await screen.findByRole("heading", { level: 1, name: /rosario luz de maría/i }),
    ).not.toBeNull();
    expect(screen.getByText("Acero inoxidable · cuentas")).not.toBeNull();
    expect(screen.getByText(/tarjeta con oración/i)).not.toBeNull();
  });

  it("muestra miniaturas de la galería y navega entre imágenes", async () => {
    renderFicha();

    const miniaturas = screen.getAllByRole("button", { name: /ver imagen \d de 3/i });
    expect(miniaturas).toHaveLength(3);
    expect(screen.getByTestId("imagen-ficha").getAttribute("src")).toBe("/cover.jpg?w=1000&q=80");

    fireEvent.click(miniaturas[1]);
    expect(screen.getByTestId("imagen-ficha").getAttribute("src")).toBe("/detalle.jpg?w=1000&q=80");

    fireEvent.click(screen.getByRole("button", { name: "Imagen siguiente" }));
    expect(screen.getByTestId("imagen-ficha").getAttribute("src")).toBe("/dorso.jpg?w=1000&q=80");

    fireEvent.click(screen.getByRole("button", { name: "Imagen anterior" }));
    expect(screen.getByTestId("imagen-ficha").getAttribute("src")).toBe("/detalle.jpg?w=1000&q=80");
  });

  it("enmarca la imagen completa con borde dorado y márgenes a todos los lados", async () => {
    renderFicha();

    const imagen = screen.getByTestId("imagen-ficha");
    const marco = imagen.parentElement as HTMLElement;

    expect(imagen.className).toContain("object-contain");
    expect(imagen.className).not.toContain("object-cover");
    expect(marco.className).toContain("border-oro-400/60");
    expect(marco.className).toContain("p-1.5");
  });

  it("muestra la foto más pequeña para que quepa todo el contenido", async () => {
    renderFicha();

    const marco = screen.getByTestId("imagen-ficha").parentElement as HTMLElement;
    expect(marco.className).toContain("max-w-[320px]");
  });

  it("amplía toda la ficha (materiales, medidas, cuidados y entrega) sin bloques plegados", async () => {
    const { container } = renderFicha();

    await screen.findByRole("heading", { level: 1, name: /rosario luz de maría/i });

    // Ningún bloque de información queda oculto tras un <details>.
    expect(container.querySelectorAll("details")).toHaveLength(0);

    const detalles = screen.getAllByTestId("detalle-ficha");
    expect(detalles.length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText("Materiales")).not.toBeNull();
    expect(screen.getByText("Medidas")).not.toBeNull();
    expect(screen.getByText("Cuidados")).not.toBeNull();
    expect(screen.getByText("Entrega y cuidado")).not.toBeNull();
  });

  it("usa imagen como portada cuando no hay imagenes", async () => {
    renderFicha({ ...producto, imagenes: undefined });

    expect((await screen.findByTestId("imagen-ficha")).getAttribute("src")).toBe(
      "/cover.jpg?w=1000&q=80",
    );
    expect(screen.queryAllByRole("button", { name: /ver imagen/i })).toHaveLength(0);
  });

  it("conserva las acciones de carrito y WhatsApp en verde", async () => {
    renderFicha();

    expect(await screen.findByRole("button", { name: /añadir al carrito/i })).not.toBeNull();
    const whatsapp = screen.getByRole("link", { name: "Pedir por WhatsApp" });
    expect(whatsapp.className).toContain("bg-emerald-700");
    expect(whatsapp.className).not.toContain("bg-emerald-600");
    expect(whatsapp.querySelector("svg")).not.toBeNull();
  });

  it("el CTA de WhatsApp en la historia de colección usa el verde oscuro accesible", () => {
    render(
      <ColeccionesHistorias
        coleccion={{ ...COLECCIONES_DEFAULT[0], producto_ids: ["p-1"] }}
        productos={[producto]}
        onClose={vi.fn()}
      />,
    );

    const cta = screen.getByRole("link", { name: /pedir por whatsapp/i });
    expect(cta.className).toContain("bg-emerald-700");
    expect(cta.className).not.toContain("bg-emerald-600");
    expect(cta.querySelector("svg")).not.toBeNull();
  });
});

describe("valoraciones de la ficha", () => {
  it("permite al usuario eliminar su única valoración", async () => {
    vi.mocked(listarValoraciones).mockResolvedValueOnce([
      {
        id: "v-mia",
        productoId: "p-1",
        uid: "u-1",
        autor: "Marta",
        estrellas: 4,
        comentario: "",
        fecha: "2026-02-01",
      },
    ]);

    render(<ValoracionesProducto productoId="p-1" iniciales={producto.valoraciones} />);

    expect(await screen.findByText(/ya valoraste esta pieza/i)).not.toBeNull();
    const boton = screen.getByRole("button", { name: /eliminar valoración/i });
    fireEvent.click(boton);

    await vi.waitFor(() => expect(eliminarValoracion).toHaveBeenCalledWith("p-1"));
    expect(await screen.findByText(/valoración eliminada/i)).not.toBeNull();
  });

  it("renderiza valoraciones con estrellas SVG, promedio y cantidad", () => {
    const { container } = render(
      <ValoracionesProducto productoId="p-1" iniciales={producto.valoraciones} />,
    );
    const estrellas = screen.getAllByTestId("estrella");
    expect(estrellas.length).toBeGreaterThanOrEqual(10);
    expect(estrellas.every((e) => e.tagName.toLowerCase() === "svg")).toBe(true);
    expect(container.textContent).not.toContain("★");
    expect(container.textContent).not.toContain("⭐");

    expect(screen.getByTestId("promedio-valoraciones").textContent).toContain("4.5");
    expect(screen.getByTestId("cantidad-valoraciones").textContent).toContain("2 valoraciones");
    // El apartado de valoraciones muestra solo estrellas: sin nombre ni comentario.
    expect(screen.queryByText("Ana")).toBeNull();
    expect(screen.queryByText("Hermoso")).toBeNull();
    expect(screen.queryByText("Luis")).toBeNull();
    expect(screen.getAllByTestId("valoracion")).toHaveLength(2);
  });

  it("permite al usuario elegir 4 estrellas y publicar solo las estrellas", async () => {
    render(<ValoracionesProducto productoId="p-1" iniciales={[]} />);

    expect(screen.queryByLabelText("Tu nombre")).toBeNull();
    expect(screen.queryByLabelText("Tu comentario")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Valorar con 4 estrellas" }));
    expect(
      screen.getByRole("button", { name: "Valorar con 4 estrellas" }).getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Publicar valoración" }));

    expect(await screen.findByText("¡Gracias por tu valoración!")).not.toBeNull();
    expect(guardarValoracion).toHaveBeenCalledWith("p-1", {
      autor: "Marta",
      estrellas: 4,
      comentario: "",
    });
  });

  it("incorpora las valoraciones remotas al promedio y a la cantidad", async () => {
    vi.mocked(listarValoraciones).mockResolvedValueOnce([
      {
        id: "v-remota",
        productoId: "p-1",
        uid: "u-9",
        autor: "Remote",
        estrellas: 3,
        comentario: "Desde el servidor",
        fecha: "2026-02-01",
      },
    ]);

    render(<ValoracionesProducto productoId="p-1" iniciales={producto.valoraciones} />);

    expect(await screen.findByTestId("promedio-valoraciones")).not.toBeNull();
    expect(screen.queryByText("Remote")).toBeNull();
    expect(screen.getByTestId("promedio-valoraciones").textContent).toContain("4.0");
    expect(screen.getByTestId("cantidad-valoraciones").textContent).toContain("3 valoraciones");
    expect(screen.getAllByTestId("valoracion")).toHaveLength(3);
  });

  it("usa estrellas SVG con data-testid y nunca emojis", () => {
    const { container } = render(
      <ValoracionesProducto productoId="p-1" iniciales={producto.valoraciones} />,
    );
    const estrellas = screen.getAllByTestId("estrella");
    expect(estrellas.length).toBeGreaterThan(0);
    expect(estrellas.every((e) => e.tagName.toLowerCase() === "svg")).toBe(true);
    expect(container.textContent).not.toMatch(/[★⭐]/);
  });
});

describe("mapeo de Firestore con multimedia", () => {
  it("preserva imagenes y valoraciones al leer un documento", () => {
    const mapeado = mapearProducto({
      id: "p-2",
      nombre: "Medalla",
      categoria: "medallas",
      precio: 349,
      material: "Acero inoxidable",
      descripcion: "Medalla de la Virgen",
      imagen: "/cover.jpg",
      imagenes: ["/cover.jpg", "/reverso.jpg"],
      valoraciones: [{ autor: "Ana", estrellas: 5, comentario: "Excelente" }],
      stock: 2,
      activo: true,
    });

    expect(mapeado.imagen).toBe("/cover.jpg");
    expect(mapeado.imagenes).toEqual(["/cover.jpg", "/reverso.jpg"]);
    expect(mapeado.valoraciones?.[0]).toMatchObject({
      autor: "Ana",
      estrellas: 5,
      comentario: "Excelente",
    });
  });

  it("guardarProducto persiste imagenes y valoraciones", async () => {
    await guardarProducto({
      ...producto,
      imagenes: ["/cover.jpg", "/detalle.jpg", "/dorso.jpg"],
      valoraciones: [{ autor: "Ana", estrellas: 5, comentario: "Hermoso" }],
    });

    expect(setDoc).toHaveBeenCalledTimes(1);
    const payload = vi.mocked(setDoc).mock.calls[0][1] as Record<string, unknown>;
    expect(payload.imagenes).toEqual(["/cover.jpg", "/detalle.jpg", "/dorso.jpg"]);
    expect(payload.valoraciones).toEqual([{ autor: "Ana", estrellas: 5, comentario: "Hermoso" }]);
  });
});
