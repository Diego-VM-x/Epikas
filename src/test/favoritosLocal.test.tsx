import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

const { escribirFavorito, usuario } = vi.hoisted(() => ({
  escribirFavorito: vi.fn(() => Promise.resolve()),
  usuario: { current: null as null | { id: string; uid: string; email: string } },
}));

vi.mock("../lib/firestore/favoritos", () => ({
  suscribirFavoritos: vi.fn(() => () => {}),
  escribirFavorito,
}));
vi.mock("../contexts/AuthContext", () => ({ useAuth: () => ({ user: usuario.current }) }));

import { useFavoritosSupabase } from "../hooks/useFavoritosSupabase";

describe("favoritos local-first", () => {
  beforeEach(() => {
    localStorage.clear();
    escribirFavorito.mockClear();
    usuario.current = null;
  });
  afterEach(() => localStorage.clear());

  it("un invitado guarda y quita favoritos sin sesión ni Firestore", async () => {
    const { result } = renderHook(() => useFavoritosSupabase());
    await act(async () => {
      await result.current.toggle("p-1");
    });
    expect(result.current.esFavorito("p-1")).toBe(true);
    expect(JSON.parse(localStorage.getItem("epikas-favoritos:guest") ?? "[]")).toEqual(["p-1"]);
    expect(escribirFavorito).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.toggle("p-1");
    });
    expect(result.current.esFavorito("p-1")).toBe(false);
  });

  it("con sesión persiste por uid y sincroniza en segundo plano", async () => {
    usuario.current = { id: "u1", uid: "u1", email: "a@b.c" };
    const { result } = renderHook(() => useFavoritosSupabase());
    await act(async () => {
      await result.current.toggle("p-2");
    });
    expect(escribirFavorito).toHaveBeenCalledWith("u1", "p-2", true);
    expect(JSON.parse(localStorage.getItem("epikas-favoritos:u1") ?? "[]")).toEqual(["p-2"]);
  });

  it("si Firestore falla, el favorito local se conserva", async () => {
    usuario.current = { id: "u1", uid: "u1", email: "a@b.c" };
    escribirFavorito.mockRejectedValueOnce(new Error("permission-denied"));
    const { result } = renderHook(() => useFavoritosSupabase());
    await act(async () => {
      await result.current.toggle("p-3");
    });
    expect(result.current.esFavorito("p-3")).toBe(true);
    expect(result.current.error).not.toBeNull();
  });
});
