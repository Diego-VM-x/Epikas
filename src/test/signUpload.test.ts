import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
vi.mock("@aws-sdk/client-s3", () => ({ S3Client: vi.fn(), PutObjectCommand: vi.fn() }));
vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: vi.fn(async () => "https://tigris.example.com/firmada"),
}));

import handler from "../../api/sign-upload";

function crearRespuesta() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return { res: { status, json } as never, status, json };
}

beforeEach(() => {
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
  vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
  vi.stubEnv("TIGRIS_ENDPOINT", "https://t3.storage.dev");
  vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
  vi.stubEnv("TIGRIS_PUBLIC_BASE_URL", "https://publica.example.com");
  vi.stubEnv("TIGRIS_ACCESS_KEY_ID", "key");
  vi.stubEnv("TIGRIS_SECRET_ACCESS_KEY", "secret");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/api/sign-upload", () => {
  it("rechaza peticiones sin token", async () => {
    const { res, status } = crearRespuesta();
    await handler({ method: "POST", headers: {}, body: {} }, res);
    expect(status).toHaveBeenCalledWith(401);
  });

  it("rechaza tipos de archivo que no son imagen", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: {
          productoId: "p-1",
          fileName: "pieza.html",
          contentType: "text/html",
          size: 1024,
        },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(400);
  });

  it("firma la subida para un administrador", async () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
    vi.stubEnv("TIGRIS_ENDPOINT", "https://t3.storage.dev");
    vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
    vi.stubEnv("TIGRIS_PUBLIC_BASE_URL", "https://publica.example.com");
    vi.stubEnv("TIGRIS_ACCESS_KEY_ID", "key");
    vi.stubEnv("TIGRIS_SECRET_ACCESS_KEY", "secret");

    const { res, status, json } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: {
          productoId: "p-1",
          fileName: "pieza.png",
          contentType: "image/png",
          size: 1024,
        },
      },
      res,
    );

    expect(status).toHaveBeenCalledWith(200);
    expect(json.mock.calls[0][0]).toMatchObject({
      url: "https://tigris.example.com/firmada",
      publicUrl: expect.stringContaining("/api/image?key="),
    });
  });

  it("rechaza un productoId con traversal", async () => {
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: {
          productoId: "../../p-1",
          fileName: "foto.png",
          contentType: "image/png",
          size: 1024,
        },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(400);
  });

  it.each([0, -1, 1.5, 5 * 1024 * 1024 + 1])("rechaza el tamaño %s", async (size) => {
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: {
          productoId: "p-1",
          fileName: "foto.png",
          contentType: "image/png",
          size,
        },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(400);
  });

  it("rechaza nombres de archivo con separadores de ruta", async () => {
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: {
          productoId: "p-1",
          fileName: "../foto.png",
          contentType: "image/png",
          size: 1024,
        },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(400);
  });

  it("deriva la extensión del contentType, no del nombre de archivo", async () => {
    const { res, status, json } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: {
          productoId: "p-1",
          fileName: "foto.png.jpg",
          contentType: "image/png",
          size: 1024,
        },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(200);
    expect(json.mock.calls[0][0].key).toMatch(/^catalogo\/p-1\/\d+\.png$/);
  });
});
