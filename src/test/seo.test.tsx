import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import PageMeta from "../components/PageMeta";
import { SITE_URL } from "../lib/config";
import { generarSlug } from "../lib/utils";

afterEach(() => {
  cleanup();
  document.head.innerHTML = "";
});

describe("generarSlug", () => {
  it("normaliza acentos, ñ y caracteres especiales", () => {
    expect(generarSlug("Rosario de María Auxiliadora")).toBe("rosario-de-maria-auxiliadora");
    expect(generarSlug("Niño Jesús de Praga")).toBe("nino-jesus-de-praga");
  });

  it("no deja guiones en los extremos", () => {
    expect(generarSlug("  ¡Medalla Milagrosa!  ")).toBe("medalla-milagrosa");
  });
});

describe("PageMeta", () => {
  it("actualiza title, canonical y Open Graph de la ruta", () => {
    render(
      <PageMeta
        title="Rosario Luz"
        description="Rosario artesanal de cristal"
        path="/producto/rosario-luz"
      />,
    );

    expect(document.title).toContain("Rosario Luz");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `${SITE_URL}/producto/rosario-luz`,
    );
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute("content")).toContain(
      "Rosario Luz",
    );
    expect(document.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(
      "Rosario artesanal de cristal",
    );
  });
});
