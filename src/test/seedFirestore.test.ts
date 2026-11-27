import { describe, expect, it, vi } from "vitest";

// @ts-expect-error módulo JS sin tipos
import { productoEjemplo, sembrar } from "../../scripts/seed-firestore.mjs";

describe("seed de Firestore", () => {
  it("siembra exactamente un producto", async () => {
    const set = vi.fn(async () => undefined);
    const doc = vi.fn(() => ({ set }));
    const collection = vi.fn(() => ({ doc }));

    await sembrar({ collection }, "https://img.example.com/rosario.webp");

    expect(collection).toHaveBeenCalledTimes(1);
    expect(collection).toHaveBeenCalledWith("productos");
    expect(set).toHaveBeenCalledTimes(1);
  });

  it("el producto semilla incluye stock y metadatos de filtro", () => {
    const producto = productoEjemplo("https://img.example.com/rosario.webp");
    expect(producto).toMatchObject({
      stock: 6,
      materialGrupo: "oro-18k",
      ocasion: ["devocion"],
    });
    expect(producto.imagen).toBe("https://img.example.com/rosario.webp");
  });
});
