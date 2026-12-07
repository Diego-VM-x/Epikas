import { beforeEach, describe, expect, it, vi } from "vitest";

const callbacks: ((snap: {
  docs: { id: string; data: () => Record<string, unknown> }[];
}) => void)[] = [];

vi.mock("firebase/firestore", () => ({
  collection: vi.fn((...args) => ({ collection: args })),
  doc: vi.fn((...args) => ({ doc: args })),
  query: vi.fn((...args) => ({ query: args })),
  where: vi.fn((...args) => ({ where: args })),
  onSnapshot: vi.fn((_q, cb) => {
    callbacks.push(cb);
    return vi.fn();
  }),
  getDoc: vi.fn(),
  setDoc: vi.fn(async () => undefined),
  deleteDoc: vi.fn(async () => undefined),
  updateDoc: vi.fn(async () => undefined),
  serverTimestamp: vi.fn(() => new Date()),
}));

vi.mock("../lib/firebase", () => ({ db: {} }));
vi.mock("../lib/metricas", () => ({
  incrementarMetrica: vi.fn(),
  incrementarMetricaUsuario: vi.fn(),
}));

import { deleteDoc, getDoc, setDoc } from "firebase/firestore";
import { incrementarMetrica, incrementarMetricaUsuario } from "../lib/metricas";
import { mapearProducto, suscribirProductos } from "../lib/firestore/productos";
import { ajusteImagen } from "../types";
import { escribirFavorito, toggleFavorito } from "../lib/firestore/favoritos";
import { upsertCarrito } from "../lib/firestore/carrito";

beforeEach(() => {
  callbacks.length = 0;
  vi.clearAllMocks();
});

describe("repositorios Firestore de comercio", () => {
  it("suscribirProductos ignora productos con activo false", () => {
    const cb = vi.fn();
    suscribirProductos(cb);

    callbacks[0]?.({
      docs: [
        {
          id: "p1",
          data: () => ({
            nombre: "Rosario",
            categoria: "rosarios",
            precio: 549,
            material: "Oro laminado",
            descripcion: "Bendecido",
            imagen: "/img.webp",
            stock: 4,
            activo: true,
          }),
        },
        {
          id: "p2",
          data: () => ({
            nombre: "Agotado",
            categoria: "anillos",
            precio: 100,
            material: "Plata",
            descripcion: "Viejo",
            imagen: "/old.webp",
            stock: 0,
            activo: false,
          }),
        },
      ],
    });

    expect(cb).toHaveBeenCalledWith([expect.objectContaining({ id: "p1", nombre: "Rosario" })]);
  });

  it("toggleFavorito crea y borra el documento", async () => {
    vi.mocked(getDoc).mockResolvedValueOnce({ exists: () => false } as never);
    await toggleFavorito("u1", "p1");
    expect(setDoc).toHaveBeenCalled();

    vi.mocked(getDoc).mockResolvedValueOnce({ exists: () => true } as never);
    await toggleFavorito("u1", "p1");
    expect(deleteDoc).toHaveBeenCalled();
  });

  it("escribirFavorito no vuelve a contar un favorito que ya existía", async () => {
    vi.mocked(getDoc).mockResolvedValueOnce({ exists: () => true } as never);
    await escribirFavorito("u1", "p1", true);

    expect(setDoc).not.toHaveBeenCalled();
    expect(incrementarMetrica).not.toHaveBeenCalled();
    expect(incrementarMetricaUsuario).not.toHaveBeenCalled();
  });

  it("escribirFavorito cuenta solo cuando crea o borra de verdad", async () => {
    vi.mocked(getDoc).mockResolvedValueOnce({ exists: () => false } as never);
    await escribirFavorito("u1", "p1", true);
    expect(setDoc).toHaveBeenCalled();
    expect(incrementarMetrica).toHaveBeenCalledWith("p1", "favoritos", 1);

    vi.mocked(getDoc).mockResolvedValueOnce({ exists: () => false } as never);
    await escribirFavorito("u1", "p1", false);
    expect(deleteDoc).not.toHaveBeenCalled();
    expect(incrementarMetrica).not.toHaveBeenCalledWith("p1", "favoritos", -1);
  });

  it("upsertCarrito con cantidad 0 elimina la línea", async () => {
    await upsertCarrito("u1", "p1", 0, { id: "p1", nombre: "Rosario" } as never);
    expect(deleteDoc).toHaveBeenCalled();
  });
});

describe("ajuste de imagen de productos", () => {
  const base = {
    id: "p-fit",
    nombre: "Rosario",
    categoria: "rosarios",
    precio: 549,
    material: "Oro laminado",
    descripcion: "Bendecido",
    imagen: "/img.webp",
    stock: 4,
  };

  it("mapearProducto normaliza imagen_fit ausente o inválido a contain", () => {
    expect(mapearProducto({ ...base }).imagen_fit).toBe("contain");
    expect(mapearProducto({ ...base, imagen_fit: "recortar" }).imagen_fit).toBe("contain");
    expect(mapearProducto({ ...base, imagen_fit: null }).imagen_fit).toBe("contain");
  });

  it("mapearProducto conserva imagen_fit válido", () => {
    expect(mapearProducto({ ...base, imagen_fit: "contain" }).imagen_fit).toBe("contain");
    expect(mapearProducto({ ...base, imagen_fit: "cover" }).imagen_fit).toBe("cover");
  });

  it("ajusteImagen devuelve la clase de object-fit correcta", () => {
    expect(ajusteImagen({ imagen_fit: "contain" })).toBe("object-contain");
    expect(ajusteImagen({ imagen_fit: "cover" })).toBe("object-cover");
    expect(ajusteImagen({})).toBe("object-contain");
  });
});
