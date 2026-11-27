import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/firebase", () => ({
  auth: { currentUser: { getIdToken: vi.fn(async () => "token-de-prueba") } },
}));

import { subirImagen } from "../lib/uploadImage";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("subirImagen con Tigris", () => {
  it("pide URL firmada y hace PUT a Tigris", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          url: "https://tigris.example.com/firmada",
          publicUrl: "https://tigris.example.com/publica.webp",
        }),
      })
      .mockResolvedValueOnce({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const archivo = new File(["contenido"], "pieza.png", { type: "image/png" });
    const url = await subirImagen(archivo, "p-1");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/sign-upload");
    expect(fetchMock.mock.calls[1][0]).toBe("https://tigris.example.com/firmada");
    expect(url).toBe("https://tigris.example.com/publica.webp");
  });

  it("devuelve null si el servidor rechaza la firma", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ ok: false, status: 401 }));
    const archivo = new File(["x"], "pieza.png", { type: "image/png" });
    expect(await subirImagen(archivo, "p-1")).toBeNull();
  });
});
