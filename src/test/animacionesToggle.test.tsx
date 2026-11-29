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
  it("sin preferencia guardada, las animaciones están activas aunque el SO pida reducir movimiento", () => {
    stubMatchMedia(true);
    expect(localStorage.getItem(PREFERENCIA_ANIMACIONES)).toBeNull();

    expect(animacionesActivas()).toBe(true);
    aplicarAnimaciones();
    expect(document.documentElement.dataset.animaciones).toBe("on");
  });

  it("con 'off' guardado, las animaciones se desactivan aunque el SO permita movimiento", () => {
    stubMatchMedia(false);
    localStorage.setItem(PREFERENCIA_ANIMACIONES, "off");

    expect(animacionesActivas()).toBe(false);
    aplicarAnimaciones();
    expect(document.documentElement.dataset.animaciones).toBe("off");
  });

  it("con 'on' guardado y reduce=true del SO, las animaciones están activas", () => {
    stubMatchMedia(true);
    localStorage.setItem(PREFERENCIA_ANIMACIONES, "on");

    expect(animacionesActivas()).toBe(true);
    aplicarAnimaciones();
    expect(document.documentElement.dataset.animaciones).toBe("on");
  });

  it("el control alterna la preferencia persistida, aria-pressed y el evento", () => {
    stubMatchMedia(true);
    localStorage.setItem(PREFERENCIA_ANIMACIONES, "off");
    const evento = vi.fn();
    window.addEventListener("epikas:animaciones", evento);

    render(<ControlAnimaciones />);
    const desactivadas = screen.getByRole("button", { name: "Animaciones desactivadas" });
    expect(desactivadas.getAttribute("aria-pressed")).toBe("false");
    expect(desactivadas.title).toContain(
      "Activa/desactiva animaciones incluso si el sistema pide reducir movimiento",
    );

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
  const css = readFileSync("src/index.css", "utf8");

  it('condiciona los resets a html:not([data-animaciones="on"])', () => {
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

  it("neutraliza las utilidades de Tailwind solo cuando hay opt-in", () => {
    const inicioImport = css.indexOf('@import "tailwindcss"');
    const inicioOptIn = css.indexOf('html[data-animaciones="on"] .motion-reduce\\:transition-none');
    expect(inicioImport).toBeGreaterThanOrEqual(0);
    expect(inicioOptIn).toBeGreaterThan(inicioImport);

    expect(css).toMatch(
      /html\[data-animaciones="on"\] \.motion-reduce\\:transition-none\s*\{[^}]*transition-property:\s*transform, opacity, box-shadow, border-color, background-color, color\s*!important/,
    );
    expect(css).toMatch(
      /html\[data-animaciones="on"\] \.motion-reduce\\:transform-none\s*\{[^}]*transform:[^;}]*!important/,
    );
    expect(css).toMatch(
      /html\[data-animaciones="on"\] \.motion-reduce\\:animate-none\s*\{[^}]*animation:[^;}]*!important/,
    );
    expect(css).toMatch(
      /html\[data-animaciones="on"\] \.motion-reduce\\:hover\\:translate-y-0:hover\s*\{[^}]*--tw-translate-y:[^;}]*!important/,
    );
    expect(css).toMatch(
      /html\[data-animaciones="on"\] \.motion-reduce\\:active\\:scale-100:active\s*\{[^}]*--tw-scale-x:[^;}]*!important/,
    );
  });

  it("no deja una regla suelta de transition-property: none para elementos con opt-in", () => {
    const reglasSinScope = css
      .split("}")
      .filter(
        (regla) =>
          /transition-property\s*:\s*none/.test(regla) &&
          !/data-animaciones/.test(regla.slice(0, regla.lastIndexOf("{"))),
      );
    expect(reglasSinScope).toEqual([]);
  });
});
