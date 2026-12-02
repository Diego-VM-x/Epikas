import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const signIn = vi.fn();
const signInWithGoogle = vi.fn(async () => ({ error: null }));
vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => ({ signIn, signInWithGoogle, signUp: vi.fn(), signOut: vi.fn() }),
}));

import AuthModal from "../components/AuthModal";

afterEach(() => {
  cleanup();
  signIn.mockClear();
  signInWithGoogle.mockClear();
});

describe("AuthModal · acceso con Google", () => {
  it("el botón de Google no envía el formulario de correo y contraseña", () => {
    render(<AuthModal abierto onClose={vi.fn()} />);
    const google = screen.getByRole("button", { name: "Google" });

    expect(google.getAttribute("type")).toBe("button");
    fireEvent.click(google);

    expect(signInWithGoogle).toHaveBeenCalledTimes(1);
    expect(signIn).not.toHaveBeenCalled();
  });
});
