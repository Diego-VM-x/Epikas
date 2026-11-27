import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const callbacks: ((user: unknown) => void)[] = [];

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: vi.fn((_auth, cb) => {
    callbacks.push(cb);
    return vi.fn();
  }),
  signInWithEmailAndPassword: vi.fn(async () => ({ user: { uid: "u1" } })),
  createUserWithEmailAndPassword: vi.fn(async () => ({ user: { uid: "u1" } })),
  signInWithPopup: vi.fn(async () => ({ user: { uid: "u1" } })),
  signOut: vi.fn(async () => undefined),
  GoogleAuthProvider: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  doc: vi.fn(() => ({})),
  getDoc: vi.fn(async () => ({
    exists: () => true,
    data: () => ({ role: "admin", email: "mjsdiegoverde@gmail.com" }),
  })),
}));

vi.mock("../lib/firebase", () => ({ auth: {}, db: {} }));

import { AuthProvider, useAuth } from "../contexts/AuthContext";

function Consumidor() {
  const { user, isAdmin, loading, signIn, signOut } = useAuth();
  return (
    <div>
      <span data-testid="estado">{loading ? "cargando" : isAdmin ? "admin" : "usuario"}</span>
      <span data-testid="usuario">{user ? "con-sesion" : "sin-sesion"}</span>
      <button onClick={() => void signIn("mjsdiegoverde@gmail.com", "clave")}>Entrar</button>
      <button onClick={() => void signOut()}>Salir</button>
    </div>
  );
}

function renderConProvider() {
  return render(
    (
      <AuthProvider>
        <Consumidor />
      </AuthProvider>
    ) as ReactNode,
  );
}

describe("AuthContext con Firebase", () => {
  beforeEach(() => {
    callbacks.length = 0;
    vi.stubEnv("VITE_BACKEND", "firebase");
    vi.stubEnv("VITE_USE_FIREBASE_AUTH", "true");
  });

  it("expone isAdmin true para el correo autorizado", async () => {
    renderConProvider();
    act(() => {
      callbacks[0]?.({ uid: "u1", email: "mjsdiegoverde@gmail.com" });
    });

    await waitFor(() => {
      expect(screen.getByTestId("estado").textContent).toBe("admin");
    });
  });

  it("logout limpia el usuario", async () => {
    renderConProvider();
    act(() => {
      callbacks[0]?.({ uid: "u1", email: "mjsdiegoverde@gmail.com" });
    });
    await waitFor(() => expect(screen.getByTestId("usuario").textContent).toBe("con-sesion"));

    fireEvent.click(screen.getByRole("button", { name: "Salir" }));

    await waitFor(() => expect(screen.getByTestId("usuario").textContent).toBe("sin-sesion"));
  });
});
