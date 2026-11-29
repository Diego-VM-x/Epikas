import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase-admin/app", () => ({
  cert: vi.fn(() => ({})),
  getApps: vi.fn(() => [{}]),
  initializeApp: vi.fn(() => ({})),
}));
vi.mock("jose", () => ({
  createRemoteJWKSet: vi.fn(() => vi.fn()),
  jwtVerify: vi.fn(async () => ({ payload: { sub: "u1" } })),
}));
vi.mock("firebase-admin/firestore", () => ({
  getFirestore: vi.fn(() => ({
    collection: () => ({
      doc: () => ({ get: async () => ({ data: () => ({ role: "admin" }) }) }),
    }),
  })),
}));

const enviar = vi.fn(async () => ({
  Contents: [
    {
      Key: "catalogo/galeria/rosario.webp",
      Size: 2048,
      LastModified: new Date("2026-11-27T00:00:00Z"),
    },
  ],
}));

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class {
    send = enviar;
  },
  ListObjectsV2Command: vi.fn(function (this: { constructor?: unknown }) {
    this.constructor = { name: "ListObjectsV2Command" };
  }),
  DeleteObjectCommand: vi.fn(),
}));

import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import handler from "../../api/images";

function crearRespuesta() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return { res: { status, json } as never, status, json };
}

beforeEach(() => {
  enviar.mockClear();
  vi.mocked(DeleteObjectCommand).mockClear();
});

describe("/api/images", () => {
  it("lista las imágenes del bucket", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
    vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
    vi.stubEnv("TIGRIS_PUBLIC_BASE_URL", "https://tigris.example");
    const { res, status, json } = crearRespuesta();

    await handler({ method: "GET", headers: { authorization: "Bearer token" } }, res);

    expect(status).toHaveBeenCalledWith(200);
    expect(json.mock.calls[0][0]).toMatchObject({
      imagenes: [{ key: "catalogo/galeria/rosario.webp" }],
    });
  });

  it("rechaza claves fuera de catalogo/", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
    vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
    vi.stubEnv("TIGRIS_PUBLIC_BASE_URL", "https://tigris.example");
    const { res, status } = crearRespuesta();

    await handler(
      {
        method: "DELETE",
        headers: { authorization: "Bearer token" },
        body: { key: "../secreto.png" },
      },
      res,
    );

    expect(status).toHaveBeenCalledWith(400);
  });

  it.each([
    "catalogo/../../../secreto.jpg",
    "catalogo/p-1/..%2f",
    "catalogo\\p-1\\foto.jpg",
    "catalogo/p-1/foto.jpg\u0000",
    "catalogo/p-1//foto.jpg",
  ])("rechaza la clave no canónica %s", async (key) => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
    vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
    vi.stubEnv("TIGRIS_PUBLIC_BASE_URL", "https://tigris.example");
    const { res, status } = crearRespuesta();

    await handler(
      {
        method: "DELETE",
        headers: { authorization: "Bearer token" },
        body: { key },
      },
      res,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(vi.mocked(DeleteObjectCommand)).not.toHaveBeenCalled();
  });

  it("borra una clave canónica", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
    vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
    vi.stubEnv("TIGRIS_PUBLIC_BASE_URL", "https://tigris.example");
    const { res, status } = crearRespuesta();

    await handler(
      {
        method: "DELETE",
        headers: { authorization: "Bearer token" },
        body: { key: "catalogo/p-1/foto.jpg" },
      },
      res,
    );

    expect(status).toHaveBeenCalledWith(200);
    expect(vi.mocked(DeleteObjectCommand)).toHaveBeenCalledWith({
      Bucket: "epikas-catalogo",
      Key: "catalogo/p-1/foto.jpg",
    });
  });
});
