import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import ControlAnimaciones from "../components/ControlAnimaciones";
import {
  PREFERENCIA_ANIMACIONES,
  animacionesActivas,
  aplicarAnimaciones,
} from "../lib/animaciones";

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute("data-animaciones");
});

describe("preferencia explícita de animaciones", () => {
  it("con 'on' guardado y reduce=true del SO, las animaciones están activas", () => {
    stubMatchMedia(true);
    localStorage.setItem(PREFERENCIA_ANIMACIONES, "on");

    expect(animacionesActivas()).toBe(true);
    aplicarAnimaciones();
    expect(document.documentElement.dataset.animaciones).toBe("on");
  });

  it("sin preferencia y reduce=true del SO, se mantiene el comportamiento accesible", () => {
    stubMatchMedia(true);

    expect(animacionesActivas()).toBe(false);
    aplicarAnimaciones();
    expect(document.documentElement.dataset.animaciones).toBe("off");
  });

  it("el control alterna la preferencia persistida y aria-pressed", () => {
    stubMatchMedia(true);
    localStorage.setItem(PREFERENCIA_ANIMACIONES, "off");
    const evento = vi.fn();
    window.addEventListener("epikas:animaciones", evento);

    render(<ControlAnimaciones />);
    const desactivadas = screen.getByRole("button", { name: "Animaciones desactivadas" });
    expect(desactivadas.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(desactivadas);
    expect(localStorage.getItem(PREFERENCIA_ANIMACIONES)).toBe("on");
    expect(document.documentElement.dataset.animaciones).toBe("on");
    const activadas = screen.getByRole("button", { name: "Animaciones activadas" });
    expect(activadas.getAttribute("aria-pressed")).toBe("true");
    expect(evento).toHaveBeenCalledTimes(1);

    fireEvent.click(activadas);
    expect(localStorage.getItem(PREFERENCIA_ANIMACIONES)).toBe("off");
    expect(document.documentElement.dataset.animaciones).toBe("off");
    expect(
      screen.getByRole("button", { name: "Animaciones desactivadas" }).getAttribute("aria-pressed"),
    ).toBe("false");
    expect(evento).toHaveBeenCalledTimes(2);

    window.removeEventListener("epikas:animaciones", evento);
  });
});

describe("CSS de movimiento reducido", () => {
  it('condiciona los resets a html:not([data-animaciones="on"])', () => {
    const css = readFileSync("src/index.css", "utf8");
    const bloque =
      css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";

    expect(bloque).toContain('html:not([data-animaciones="on"]) *');
    expect(bloque).toContain('html:not([data-animaciones="on"]) .revelar');
    expect(bloque).toContain('html:not([data-animaciones="on"]) .rayos');
    // No debe existir un universal suelto con animation-duration dentro del media query.
    expect(bloque).not.toMatch(/(^|\n)\s*\*\s*\{[^}]*animation-duration/);
    expect(bloque).not.toMatch(/(^|\n)\s*\*::before/);
    // Las definiciones base de .revelar se conservan.
    expect(css).toContain(".revelar {");
  });
});
