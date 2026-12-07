import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

const { escribirFavorito, usuario, snapshots } = vi.hoisted(() => {
  const snapshots: ((ids: string[]) => void)[] = [];
  return {
    escribirFavorito: vi.fn(() => Promise.resolve()),
    usuario: { current: null as null | { id: string; uid: string; email: string } },
    snapshots,
  };
});

vi.mock("../lib/firestore/favoritos", () => ({
  suscribirFavoritos: vi.fn((_uid: string, cb: (ids: string[]) => void) => {
    snapshots.push(cb);
    return () => {};
  }),
  escribirFavorito,
}));
vi.mock("../contexts/AuthContext", () => ({ useAuth: () => ({ user: usuario.current }) }));

import { useFavoritosSupabase } from "../hooks/useFavoritosSupabase";

describe("favoritos local-first", () => {
  beforeEach(() => {
    localStorage.clear();
    escribirFavorito.mockClear();
    snapshots.length = 0;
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
  it("al iniciar sesión sube los favoritos de invitado y los conserva", async () => {
    localStorage.setItem("epikas-favoritos:guest", JSON.stringify(["g-1"]));
    usuario.current = { id: "u1", uid: "u1", email: "a@b.c" };
    const { result } = renderHook(() => useFavoritosSupabase());

    await act(async () => {
      snapshots[snapshots.length - 1]!([]);
    });

    expect(result.current.esFavorito("g-1")).toBe(true);
    expect(escribirFavorito).toHaveBeenCalledWith("u1", "g-1", true);
  });

  it("no resucita favoritos borrados en otro dispositivo", async () => {
    localStorage.setItem("epikas-favoritos:u1", JSON.stringify(["p-1", "p-2"]));
    usuario.current = { id: "u1", uid: "u1", email: "a@b.c" };
    const { result } = renderHook(() => useFavoritosSupabase());

    await act(async () => {
      snapshots[snapshots.length - 1]!(["p-1"]);
    });

    expect(result.current.favoritos).toEqual(["p-1"]);
    expect(escribirFavorito).not.toHaveBeenCalled();
  });

  it("un snapshot posterior no revierte un favorito cuya escritura falló", async () => {
    usuario.current = { id: "u1", uid: "u1", email: "a@b.c" };
    escribirFavorito.mockRejectedValueOnce(new Error("permission-denied"));
    const { result } = renderHook(() => useFavoritosSupabase());

    await act(async () => {
      await result.current.toggle("p-3");
    });
    await act(async () => {
      snapshots[snapshots.length - 1]!([]);
    });
    await act(async () => {
      snapshots[snapshots.length - 1]!(["p-9"]);
    });

    expect(result.current.esFavorito("p-3")).toBe(true);
    expect(JSON.parse(localStorage.getItem("epikas-favoritos:u1") ?? "[]")).toContain("p-3");
  });
});
