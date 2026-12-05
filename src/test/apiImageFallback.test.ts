import { beforeEach, describe, expect, it, vi } from "vitest";

const estado = vi.hoisted(() => ({
  getObject: vi.fn(),
  listObjects: vi.fn(),
  consultasFirestore: vi.fn(),
  limiteFirestore: vi.fn(),
}));

vi.mock("@aws-sdk/client-s3", () => {
  class GetObjectCommand {
    input: { Bucket?: string; Key?: string };
    constructor(input: { Bucket?: string; Key?: string }) {
      this.input = input;
    }
  }
  class ListObjectsV2Command {
    input: { Bucket?: string; Prefix?: string; MaxKeys?: number };
    constructor(input: { Bucket?: string; Prefix?: string; MaxKeys?: number }) {
      this.input = input;
    }
  }
  class S3Client {
    send(comando: unknown) {
      if (comando instanceof GetObjectCommand) return estado.getObject(comando.input);
      if (comando instanceof ListObjectsV2Command) return estado.listObjects(comando.input);
      return Promise.reject(new Error("Comando inesperado"));
    }
  }
  return { S3Client, GetObjectCommand, ListObjectsV2Command };
});

vi.mock("sharp", () => {
  return {
    default: vi.fn(() => ({
      resize: vi.fn().mockReturnThis(),
      webp: vi.fn().mockReturnThis(),
      toBuffer: vi.fn().mockResolvedValue(Buffer.from([42])),
    })),
  };
});

vi.mock("firebase-admin/app", () => ({
  cert: vi.fn(),
  getApps: () => [{}],
  initializeApp: vi.fn(() => ({})),
}));
vi.mock("firebase-admin/firestore", () => ({
  getFirestore: () => ({
    collection: () => {
      const get = async () => {
        estado.consultasFirestore();
        return {
          docs: [
            {
              id: "p-1",
              data: () => ({
                imagen: "https://epikas-catalogo.t3.storage.dev/catalogo/nuevo-123/vieja.jpeg",
              }),
            },
          ],
        };
      };
      const consulta = {
        where: () => consulta,
        limit: (maximo: number) => {
          estado.limiteFirestore(maximo);
          return consulta;
        },
        get,
      };
      return consulta;
    },
  }),
}));

import handler from "../../api/image";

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
  vi.stubEnv("TIGRIS_BUCKET", "epikas-catalogo");
  vi.stubEnv("TIGRIS_ENDPOINT", "https://t3.storage.dev");
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
  vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas");
  estado.getObject.mockReset();
  estado.listObjects.mockReset();
  estado.consultasFirestore.mockReset();
  estado.limiteFirestore.mockReset();
});

describe("/api/image con claves antiguas", () => {
  it("sirve otra foto del producto cuando la clave guardada ya no existe", async () => {
    estado.getObject.mockImplementation(async ({ Key }: { Key?: string }) => {
      if (Key === "catalogo/nuevo-123/vieja.jpeg") {
        throw Object.assign(new Error("NoSuchKey"), { name: "NoSuchKey" });
      }
      return {
        ContentType: "image/jpeg",
        Body: { transformToByteArray: async () => new Uint8Array([9]) },
      };
    });
    estado.listObjects.mockResolvedValue({
      Contents: [{ Key: "catalogo/p-1/1795883524352.jpeg" }],
    });

    const { res, status, send } = crearRespuesta();
    await handler({ method: "GET", query: { key: "catalogo/nuevo-123/vieja.jpeg" } }, res);

    expect(estado.listObjects).toHaveBeenCalledWith(
      expect.objectContaining({ Prefix: "catalogo/p-1/" }),
    );
    expect(status).toHaveBeenCalledWith(200);
    expect(send).toHaveBeenCalledWith(Buffer.from([42]));
  });

  it("sirve un marcador visual cuando no queda ninguna foto del producto", async () => {
    estado.getObject.mockRejectedValue(
      Object.assign(new Error("NoSuchKey"), { name: "NoSuchKey" }),
    );
    estado.listObjects.mockResolvedValue({ Contents: [] });

    const { res, status, send, headers } = crearRespuesta();
    await handler({ method: "GET", query: { key: "catalogo/nuevo-123/vieja.jpeg" } }, res);

    expect(status).toHaveBeenCalledWith(200);
    expect(headers["Content-Type"]).toBe("image/svg+xml");
    expect(String(send.mock.calls[0][0])).toContain("Imagen no disponible");
  });

  it("consulta Firestore una sola vez para la misma clave ausente y acota la búsqueda", async () => {
    estado.getObject.mockRejectedValue(new Error("NoSuchKey"));
    estado.listObjects.mockResolvedValue({ Contents: [] });

    const primera = crearRespuesta();
    await handler({ method: "GET", query: { key: "catalogo/repetida-abc/foto.jpg" } }, primera.res);
    const segunda = crearRespuesta();
    await handler({ method: "GET", query: { key: "catalogo/repetida-abc/foto.jpg" } }, segunda.res);

    expect(estado.consultasFirestore).toHaveBeenCalledTimes(1);
    expect(estado.limiteFirestore).toHaveBeenCalledWith(200);
    expect(primera.status).toHaveBeenCalledWith(200);
    expect(segunda.status).toHaveBeenCalledWith(200);
  });
});
