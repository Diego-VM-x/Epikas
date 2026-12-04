import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import type { Producto } from "../types";
import { SITE_NAME, SITE_URL } from "../lib/config";

// ---------------------------------------------------------------------------
// Mocks de Firebase Admin para el handler de sitemap.
// ---------------------------------------------------------------------------
const estado = vi.hoisted(() => ({
  docs: [] as { id: string; data: () => Record<string, unknown> }[],
  whereArgs: [] as unknown[],
  limitMax: 0,
  getError: null as Error | null,
  cert: vi.fn(),
  getApps: vi.fn(),
  initializeApp: vi.fn(),
  getFirestore: vi.fn(),
}));

vi.mock("firebase-admin/app", () => ({
  cert: estado.cert,
  getApps: estado.getApps,
  initializeApp: estado.initializeApp,
}));

vi.mock("firebase-admin/firestore", () => ({
  getFirestore: estado.getFirestore,
}));

// ---------------------------------------------------------------------------
// Mocks de las dependencias de App.tsx (no renderizamos la app completa).
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  Navigate: () => null,
  Route: () => null,
  Routes: ({ children }: { children?: ReactNode }) => children,
  useLocation: () => ({ pathname: "/" }),
  useNavigate: () => vi.fn(),
}));

vi.mock("../contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children?: ReactNode }) => children,
  useAuth: () => ({ user: null, isAdmin: false, signOut: vi.fn() }),
}));
vi.mock("../contexts/CartContext", () => ({
  CartProvider: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock("../contexts/CurrencyContext", () => ({
  CurrencyProvider: ({ children }: { children?: ReactNode }) => children,
}));

vi.mock("../hooks/useProductos", () => ({
  useProductos: () => ({
    productos: [],
    loading: false,
    error: null,
    agregarProducto: vi.fn(),
    actualizarProducto: vi.fn(),
    eliminarProducto: vi.fn(),
    refetch: vi.fn(),
  }),
}));
vi.mock("../hooks/useFavoritosSupabase", () => ({
  useFavoritosSupabase: () => ({
    favoritos: [],
    toggle: vi.fn(),
    esFavorito: () => false,
  }),
}));
vi.mock("../hooks/useCartSupabase", () => ({ useCartSupabase: () => undefined }));
vi.mock("../hooks/useEpikasTheme", () => ({ useEpikasTheme: () => undefined }));
vi.mock("../hooks/usePageSections", () => ({
  usePageSections: () => ({
    sections: [],
    toggleSection: vi.fn(),
    reorderSections: vi.fn(),
    updateSectionConfig: vi.fn(),
  }),
}));

vi.mock("../components/DetalleModal", () => ({ default: () => null }));
vi.mock("../components/FavoritosModal", () => ({ default: () => null }));
vi.mock("../components/Footer", () => ({ default: () => null }));
vi.mock("../components/Header", () => ({ default: () => null }));
vi.mock("../components/AuthModal", () => ({ default: () => null }));
vi.mock("../components/ScrollProgress", () => ({ default: () => null }));
vi.mock("../components/Toast", () => ({ default: () => null }));
vi.mock("../components/EpikasDynamicPage", () => ({ default: () => null }));
vi.mock("../components/CarritoModal", () => ({ default: () => null }));

import handler from "../../api/sitemap";
import SchemaMarkup from "../components/SchemaMarkup";
import { aplicarMetaRuta } from "../App";

function crearRespuesta() {
  const headers: Record<string, string> = {};
  const send = vi.fn();
  const json = vi.fn();
  const status = vi.fn(() => ({ send, json }));
  return {
    res: {
      status,
      send,
      json,
      setHeader: (clave: string, valor: string) => {
        headers[clave] = valor;
      },
    } as never,
    status,
    send,
    headers,
  };
}

const productoBase: Producto = {
  id: "p-1",
  slug: "rosario-de-maria",
  nombre: "Rosario de María",
  categoria: "rosarios",
  precio: 120,
  material: "Plata .925",
  descripcion: "Rosario artesanal.",
  imagen: "",
  stock: 0,
};

beforeEach(() => {
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
  vi.stubEnv("VITE_SITE_URL", "https://tienda.example");
  estado.docs = [];
  estado.whereArgs = [];
  estado.limitMax = 0;
  estado.getError = null;
  estado.cert.mockReset().mockReturnValue({});
  estado.getApps.mockReset().mockReturnValue([]);
  estado.initializeApp.mockReset().mockReturnValue({});

  const consulta: {
    where: ReturnType<typeof vi.fn>;
    limit: ReturnType<typeof vi.fn>;
    get: ReturnType<typeof vi.fn>;
  } = {
    where: vi.fn((...args: unknown[]) => {
      estado.whereArgs = args;
      return consulta;
    }),
    limit: vi.fn((maximo: number) => {
      estado.limitMax = maximo;
      return consulta;
    }),
    get: vi.fn(async () => {
      if (estado.getError) throw estado.getError;
      return { docs: estado.docs };
    }),
  };
  estado.getFirestore.mockReset().mockReturnValue({
    collection: vi.fn(() => consulta),
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  document.head.innerHTML = "";
  document.title = "";
  cleanup();
});

describe("/api/sitemap (fase 1)", () => {
  it("devuelve XML con portada, páginas legales y los productos publicados", async () => {
    estado.docs = [
      {
        id: "p-1",
        data: () => ({
          slug: "rosario-de-maria",
          activo: true,
          actualizadoEn: "2026-11-20T10:00:00.000Z",
        }),
      },
      { id: "p-2", data: () => ({ activo: true }) },
    ];

    const { res, status, send, headers } = crearRespuesta();
    await handler({ method: "GET" }, res);

    expect(status).toHaveBeenCalledWith(200);
    expect(headers["Content-Type"]).toMatch(/xml/);
    expect(headers["Cache-Control"]).toBe("public, max-age=0, must-revalidate");
    const xml = String(send.mock.calls[0][0]);
    expect(xml).toContain("<loc>https://tienda.example/</loc>");
    expect(xml).toContain("<loc>https://tienda.example/privacidad</loc>");
    expect(xml).toContain("<loc>https://tienda.example/terminos</loc>");
    expect(xml).toContain("<loc>https://tienda.example/catalogo</loc>");
    expect(xml).toContain("<loc>https://tienda.example/catalogo/rosario-de-maria</loc>");
    expect(xml).toContain("<loc>https://tienda.example/catalogo/p-2</loc>");
    expect(xml).toContain("<lastmod>2026-11-20</lastmod>");
    expect(xml).not.toContain("undefined");
    expect(estado.whereArgs).toEqual(["activo", "==", true]);
    expect(estado.limitMax).toBe(1000);
    expect(estado.cert).toHaveBeenCalled();
    expect(estado.initializeApp).toHaveBeenCalled();
  });

  it("escapa caracteres XML y responde 500 en XML si falla Firestore", async () => {
    estado.docs = [
      {
        id: "p-3",
        data: () => ({ slug: 'medalla & "fe" <2026>', activo: true }),
      },
    ];
    const ok = crearRespuesta();
    await handler({ method: "GET" }, ok.res);
    const xml = String(ok.send.mock.calls[0][0]);
    expect(xml).toContain("&amp;");
    expect(xml).toContain("&lt;2026&gt;");
    expect(xml).not.toContain("undefined");

    estado.getError = new Error("Firestore caído");
    const fallo = crearRespuesta();
    await handler({ method: "GET" }, fallo.res);
    expect(fallo.status).toHaveBeenCalledWith(500);
    expect(String(fallo.send.mock.calls[0][0])).toContain("<?xml");
  });
});

describe("SchemaMarkup (fase 1)", () => {
  it("usa OutOfStock con stock 0 y no inventa fecha de validez", () => {
    const { container } = render(createElement(SchemaMarkup, { productos: [productoBase] }));
    const texto = container.querySelector('script[type="application/ld+json"]')?.textContent ?? "";
    const datos = JSON.parse(texto) as { "@graph": Record<string, unknown>[] };
    const tipos = datos["@graph"].map((nodo) => nodo["@type"]);
    expect(tipos).toEqual(
      expect.arrayContaining(["Organization", "WebSite", "ItemList", "Product", "BreadcrumbList"]),
    );
    const producto = datos["@graph"].find((nodo) => nodo["@type"] === "Product") as {
      offers: Record<string, unknown>;
    };
    expect(producto.offers.availability).toBe("https://schema.org/OutOfStock");
    expect(producto.offers.priceValidUntil).toBeUndefined();
    expect(producto.offers.priceCurrency).toBe("VES");
    expect(texto).not.toContain("FAQPage");
  });

  it("usa InStock y una fecha real cuando hay stock", () => {
    const { container } = render(
      createElement(SchemaMarkup, {
        productos: [{ ...productoBase, stock: 3 }],
        productoActual: productoBase,
      }),
    );
    const texto = container.querySelector('script[type="application/ld+json"]')?.textContent ?? "";
    const datos = JSON.parse(texto) as { "@graph": Record<string, unknown>[] };
    const producto = datos["@graph"].find((nodo) => nodo["@type"] === "Product") as {
      offers: Record<string, unknown>;
    };
    expect(producto.offers.availability).toBe("https://schema.org/InStock");
    expect(String(producto.offers.priceValidUntil)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("metadatos por ruta de App (fase 1)", () => {
  it("fija título, descripción, Open Graph/Twitter y canonical del producto, y restaura al limpiar", () => {
    const producto = { ...productoBase, descripcion: "d".repeat(200) };
    const restaurar = aplicarMetaRuta({ slugRuta: "rosario-de-maria", producto });

    expect(document.title).toBe("Rosario de María | Epikas");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `${SITE_URL}/producto/rosario-de-maria`,
    );
    expect(
      document.querySelector('meta[name="description"]')?.getAttribute("content"),
    ).toHaveLength(160);
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute("content")).toBe(
      "Rosario de María | Epikas",
    );
    expect(
      document.querySelector('meta[property="og:description"]')?.getAttribute("content"),
    ).toHaveLength(160);
    expect(document.querySelector('meta[name="twitter:title"]')?.getAttribute("content")).toBe(
      "Rosario de María | Epikas",
    );
    expect(
      document.querySelector('meta[name="twitter:description"]')?.getAttribute("content"),
    ).toHaveLength(160);

    restaurar();
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `${SITE_URL}/`,
    );
  });

  it("usa canonical de las rutas legales y de la portada", () => {
    const privacidad = aplicarMetaRuta({ rutaLegal: "privacidad" });
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `${SITE_URL}/privacidad`,
    );
    privacidad();

    const terminos = aplicarMetaRuta({ rutaLegal: "terminos" });
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `${SITE_URL}/terminos`,
    );
    terminos();

    const inicio = aplicarMetaRuta({});
    expect(document.title).toBe(SITE_NAME);
    expect(document.title).not.toMatch(/lujo|joyería|oro|plata/i);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `${SITE_URL}/`,
    );
    inicio();
  });
});

describe("configuración de despliegue (fase 1)", () => {
  it("sirve /sitemap.xml desde /api/sitemap antes del catch-all y mantiene robots.txt", () => {
    const vercel = JSON.parse(readFileSync(resolve(process.cwd(), "vercel.json"), "utf8")) as {
      rewrites: { source: string; destination: string }[];
      headers: unknown[];
    };
    // Vercel sirve archivos estáticos de public/ ANTES que los rewrites: si
    // public/sitemap.xml existe, el endpoint dinámico nunca se ejecuta.
    expect(existsSync(resolve(process.cwd(), "public/sitemap.xml"))).toBe(false);
    expect(vercel.rewrites[0]).toEqual({ source: "/sitemap.xml", destination: "/api/sitemap" });
    expect(vercel.rewrites).toContainEqual({
      source: "/((?!api/).*)",
      destination: "/index.html",
    });
    expect(vercel.headers.length).toBeGreaterThan(0);

    const robots = readFileSync(resolve(process.cwd(), "public/robots.txt"), "utf8");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Sitemap: https://epikas.vercel.app/sitemap.xml");
  });
});
