import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("../components/Reveal", async () => {
  const React = await import("react");
  return {
    default: ({ children, className }: { children?: unknown; className?: string }) =>
      React.createElement("div", { className }, children as never),
  };
});
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

import Sacramentos from "../components/Sacramentos";
import { DEFAULT_SECTIONS, esSeccionValida } from "../types";

afterEach(cleanup);

describe("encargos personalizados", () => {
  it("ofrece las cuatro categorías nuevas", () => {
    render(<Sacramentos />);
    expect(screen.getByRole("button", { name: "Fiesta religiosa" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Tiempo litúrgico" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Sacramento" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Otro · nuevo" })).not.toBeNull();
  });

  it("cambia las opciones según la categoría y pide colores, materiales y prenda", () => {
    render(<Sacramentos />);
    fireEvent.click(screen.getByRole("button", { name: "Tiempo litúrgico" }));
    expect(screen.getByRole("button", { name: "Cuaresma" })).not.toBeNull();
    expect(screen.getByLabelText(/colores deseados/i)).not.toBeNull();
    expect(screen.getByLabelText(/materiales/i)).not.toBeNull();
    expect(screen.getByLabelText(/tipo de prenda/i)).not.toBeNull();
  });

  it("ya no incluye la sección del taller", () => {
    expect(DEFAULT_SECTIONS.some((s) => s.component_name === ("Taller" as never))).toBe(false);
    expect(esSeccionValida("Taller")).toBe(false);
    expect(esSeccionValida("Portada")).toBe(true);
  });
});
