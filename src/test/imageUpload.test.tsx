import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ImageUpload from "../components/ImageUpload";

afterEach(cleanup);

function renderUpload() {
  return render(
    <ImageUpload
      productoId="p-1"
      imagenActual=""
      onImagenSubida={vi.fn()}
      onImagenEliminada={vi.fn()}
    />,
  );
}

describe("ImageUpload", () => {
  it("rechaza archivo que no es imagen", () => {
    const { container } = renderUpload();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const archivo = new File(["texto"], "nota.txt", { type: "text/plain" });

    fireEvent.change(input, { target: { files: [archivo] } });

    expect(screen.getByText(/solo se aceptan archivos de imagen/i)).not.toBeNull();
  });

  it("rechaza archivo mayor a 5 MB", () => {
    const { container } = renderUpload();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const archivo = new File([new Uint8Array(6 * 1024 * 1024)], "grande.png", {
      type: "image/png",
    });

    fireEvent.change(input, { target: { files: [archivo] } });

    expect(screen.getByText(/la imagen debe ser menor a 5 mb/i)).not.toBeNull();
  });
});
