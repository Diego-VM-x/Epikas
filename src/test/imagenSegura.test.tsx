import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ImagenSegura, {
  FALLBACK_IMAGEN_DATA_URI,
  FALLBACK_SVG_MARCADOR,
} from "../components/ImagenSegura";

const EMOJI = /\p{Extended_Pictographic}/u;
const ROTA = "https://bloqueada.example/pieza.webp";

afterEach(cleanup);

describe("ImagenSegura", () => {
  it("cambia al marcador SVG ante el primer error y no vuelve a cambiar", () => {
    const onError = vi.fn();
    const { container } = render(
      <ImagenSegura
        src={ROTA}
        alt="Rosario de autor"
        className="h-full w-full object-cover"
        data-testid="imagen-segura"
        loading="lazy"
        title="Rosario"
        onError={onError}
      />,
    );

    const img = screen.getByTestId("imagen-segura");
    expect(img.tagName.toLowerCase()).toBe("img");
    expect(img.getAttribute("src")).toBe(ROTA);
    // Se conservan todas las propiedades de <img>, incluidas las de accesibilidad.
    expect(img.getAttribute("alt")).toBe("Rosario de autor");
    expect(img.className).toBe("h-full w-full object-cover");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("title")).toBe("Rosario");

    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe(FALLBACK_IMAGEN_DATA_URI);
    expect(onError).toHaveBeenCalledTimes(1);

    // Un segundo error (el propio SVG nunca falla) no provoca otro cambio ni bucle.
    fireEvent.error(img);
    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe(FALLBACK_IMAGEN_DATA_URI);
    expect(container.querySelectorAll("img")).toHaveLength(1);
  });

  it("reinicia el src al cambiar la propiedad y puede volver a usar el marcador", () => {
    const { rerender } = render(
      <ImagenSegura src="/primera.webp" alt="Pieza" data-testid="imagen-segura" />,
    );
    const img = screen.getByTestId("imagen-segura");

    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe(FALLBACK_IMAGEN_DATA_URI);

    rerender(<ImagenSegura src="/segunda.webp" alt="Pieza" data-testid="imagen-segura" />);
    expect(img.getAttribute("src")).toBe("/segunda.webp");

    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe(FALLBACK_IMAGEN_DATA_URI);
  });

  it("acepta un fallback propio sin perder el carácter de reserva", () => {
    render(
      <ImagenSegura
        src={ROTA}
        alt="Pieza"
        data-testid="imagen-segura"
        fallback="/marcador-propio.svg"
      />,
    );
    const img = screen.getByTestId("imagen-segura");
    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe("/marcador-propio.svg");
    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe("/marcador-propio.svg");
  });

  it("el marcador por defecto es un data-URI de SVG, sin emojis", () => {
    expect(FALLBACK_IMAGEN_DATA_URI.startsWith("data:image/svg+xml")).toBe(true);
    expect(FALLBACK_IMAGEN_DATA_URI).toContain(encodeURIComponent(FALLBACK_SVG_MARCADOR));

    const svg = decodeURIComponent(FALLBACK_IMAGEN_DATA_URI.split(",").slice(1).join(","));
    expect(svg).toBe(FALLBACK_SVG_MARCADOR);
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
    expect(svg).toContain("#1F1018");
    expect(svg).toContain("#D4AF37");
    expect(svg).toContain("Imagen no disponible");
    expect(svg).not.toMatch(EMOJI);

    const { container } = render(<ImagenSegura src={ROTA} alt="Pieza" />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.textContent).not.toMatch(EMOJI);
    expect(container.querySelector("img")?.getAttribute("src")).toBe(FALLBACK_IMAGEN_DATA_URI);
  });
});
