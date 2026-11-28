import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
vi.mock("../lib/galeria", () => ({
  listarImagenes: vi.fn(async () => [
    {
      key: "catalogo/galeria/rosario.webp",
      url: "https://tigris.example/catalogo/galeria/rosario.webp",
      size: 1024,
      actualizado: "2026-11-27T00:00:00.000Z",
    },
  ]),
  borrarImagen: vi.fn(async () => undefined),
  subirImagenAGaleria: vi.fn(async () => "https://tigris.example/nueva.webp"),
  urlImagen: (url: string) => url,
}));

import GaleriaAdmin from "../components/GaleriaAdmin";
import { borrarImagen } from "../lib/galeria";

afterEach(cleanup);

describe("gestión de imágenes desde el panel", () => {
  it("lista las imágenes y permite borrarlas", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<GaleriaAdmin />);

    await waitFor(() => expect(screen.getByText("rosario.webp")).not.toBeNull());
    fireEvent.click(
      screen.getByRole("button", { name: /eliminar catalogo\/galeria\/rosario.webp/i }),
    );

    await waitFor(() => expect(borrarImagen).toHaveBeenCalledWith("catalogo/galeria/rosario.webp"));
  });
});
