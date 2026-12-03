import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.hoisted(() => ({
  currentUser: { getIdToken: vi.fn(async () => "token-de-prueba") },
}));

vi.mock("../lib/firebase", () => ({ auth: authMock }));

import { eliminarValoracion, listarTodasValoraciones } from "../lib/valoraciones";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cliente de valoraciones", () => {
  it("lista todas las valoraciones para el catálogo", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        valoraciones: [
          {
            id: "v-1",
            uid: "u-1",
            autor: "Ana",
            estrellas: 5,
            comentario: "",
            fecha: "2026-01-01",
          },
        ],
      }),
    });

    const lista = await listarTodasValoraciones();

    expect(fetchMock).toHaveBeenCalledWith("/api/valoraciones");
    expect(lista).toHaveLength(1);
    expect(lista[0].estrellas).toBe(5);
  });

  it("elimina la valoración del usuario con su token", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });

    await eliminarValoracion("p-1");

    expect(fetchMock).toHaveBeenCalledWith("/api/valoraciones", {
      method: "DELETE",
      headers: { Authorization: "Bearer token-de-prueba" },
      body: JSON.stringify({ productoId: "p-1" }),
    });
  });
});
