import { beforeEach, describe, expect, it, vi } from "vitest";

const sectionCallbacks: ((snap: {
  docs: { id: string; data: () => Record<string, unknown> }[];
}) => void)[] = [];

vi.mock("firebase/firestore", () => ({
  collection: vi.fn((...args) => ({ collection: args })),
  doc: vi.fn((...args) => ({ doc: args })),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => ({}) })),
  setDoc: vi.fn(async () => undefined),
  onSnapshot: vi.fn((_q, cb) => {
    sectionCallbacks.push(cb);
    return vi.fn();
  }),
  serverTimestamp: vi.fn(() => new Date()),
}));

vi.mock("../lib/firebase", () => ({ db: {} }));

import { setDoc } from "firebase/firestore";
import { guardarConfig, suscribirSecciones } from "../lib/firestore/config";

beforeEach(() => {
  sectionCallbacks.length = 0;
  vi.clearAllMocks();
});

describe("repositorios Firestore de configuración", () => {
  it("guardarConfig escribe en site_config/main", async () => {
    await guardarConfig("site_config", { color_accent: "#D4AF37" });
    expect(setDoc).toHaveBeenCalledWith(
      expect.objectContaining({ doc: expect.arrayContaining(["site_config", "main"]) }),
      expect.objectContaining({ color_accent: "#D4AF37" }),
      expect.anything(),
    );
  });

  it("suscribirSecciones devuelve las activas ordenadas por order_index", () => {
    const cb = vi.fn();
    suscribirSecciones(cb);

    sectionCallbacks[0]?.({
      docs: [
        {
          id: "sec-b",
          data: () => ({
            component_name: "Colecciones",
            is_active: true,
            order_index: 2,
            config_data: {},
          }),
        },
        {
          id: "sec-a",
          data: () => ({
            component_name: "Portada",
            is_active: true,
            order_index: 0,
            config_data: {},
          }),
        },
        {
          id: "sec-c",
          data: () => ({
            component_name: "Catalogo",
            is_active: false,
            order_index: 1,
            config_data: {},
          }),
        },
      ],
    });

    expect(cb).toHaveBeenCalledWith([
      expect.objectContaining({ id: "sec-a", order_index: 0 }),
      expect.objectContaining({ id: "sec-b", order_index: 2 }),
    ]);
  });
});
