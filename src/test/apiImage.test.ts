import { beforeEach, describe, expect, it, vi } from "vitest";

const estado = vi.hoisted(() => ({ send: vi.fn() }));

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class {
    send = estado.send;
  },
  GetObjectCommand: vi.fn(),
}));

vi.mock("sharp", () => {
  return {
    default: vi.fn(() => ({
      resize: vi.fn().mockReturnThis(),
      webp: vi.fn().mockReturnThis(),
      toBuffer: vi.fn().mockResolvedValue(Buffer.from([42])),
    })),
  };
});

import handler from "../../api/image";
import { urlImagen } from "../lib/galeria";

vi.mock("../lib/firebase", () => ({ auth: { currentUser: null }, db: {} }));

function crearRespuesta() {
  const headers: Record<string, string> = {};
  const json = vi.fn();
  const send = vi.fn();
  const status = vi.fn(() => ({
    json,
    send,
    setHeader: (k: string, v: string) => (headers[k] = v),
  }));
  return {
    res: { status, json, send, setHeader: (k: string, v: string) => (headers[k] = v) } as never,
    status,
    send,
    headers,
  };
}

beforeEach(() => {
  estado.send.mockReset();
  estado.send.mockResolvedValue({
    ContentType: "image/jpeg",
    Body: { transformToByteArray: async () => new Uint8Array([1, 2, 3]) },
  });
});

describe("/api/image", () => {
  it("sirve una imagen del bucket por su clave", async () => {
    vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
    vi.stubEnv("TIGRIS_ENDPOINT", "https://t3.storage.dev");
    const { res, status, send } = crearRespuesta();

    await handler({ method: "GET", query: { key: "catalogo/p-1/foto.jpg" } }, res);

    expect(status).toHaveBeenCalledWith(200);
    expect(send).toHaveBeenCalled();
  });

  it("convierte URLs públicas antiguas a la ruta proxy", () => {
    expect(urlImagen("https://epikas-catalogo.t3.storage.dev/catalogo/p-1/foto.jpg")).toBe(
      "/api/image?key=catalogo%2Fp-1%2Ffoto.jpg",
    );
  });

  it("rechaza claves fuera de catalogo/", async () => {
    const { res, status } = crearRespuesta();
    await handler({ method: "GET", query: { key: "../secreto.jpg" } }, res);
    expect(status).toHaveBeenCalledWith(400);
  });

  it("rechaza traversal dentro de catalogo/ antes de consultar S3", async () => {
    const { res, status } = crearRespuesta();
    await handler({ method: "GET", query: { key: "catalogo/../x.jpg" } }, res);
    expect(status).toHaveBeenCalledWith(400);
    expect(estado.send).not.toHaveBeenCalled();
  });

  it.each(["catalogo\\p-1\\foto.jpg", "catalogo/p-1/foto.jpg\u0000", "catalogo/p-1/foto.jpg\n"])(
    "rechaza la clave no canónica %j sin consultar S3",
    async (key) => {
      const { res, status } = crearRespuesta();
      await handler({ method: "GET", query: { key } }, res);
      expect(status).toHaveBeenCalledWith(400);
      expect(estado.send).not.toHaveBeenCalled();
    },
  );
});
