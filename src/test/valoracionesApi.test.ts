import { beforeEach, describe, expect, it, vi } from "vitest";

const estado = vi.hoisted(() => ({
  uid: "uid-del-token",
  where: vi.fn(),
  limit: vi.fn(),
  get: vi.fn(),
  add: vi.fn(),
  doc: vi.fn(),
  delete: vi.fn(),
  jwtVerify: vi.fn(),
}));

vi.mock("firebase-admin/app", () => ({
  cert: vi.fn(() => ({})),
  getApps: vi.fn(() => [{}]),
  initializeApp: vi.fn(() => ({})),
}));

vi.mock("firebase-admin/firestore", () => ({
  FieldValue: { serverTimestamp: vi.fn(() => "marca-de-tiempo") },
  getFirestore: vi.fn(() => ({
    collection: vi.fn(() => ({
      where: estado.where,
      add: estado.add,
      doc: estado.doc,
      limit: estado.limit,
    })),
  })),
}));

vi.mock("jose", () => ({
  createRemoteJWKSet: vi.fn(() => vi.fn()),
  jwtVerify: estado.jwtVerify,
}));

import handler from "../../api/valoraciones";

function crearRespuesta() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return { res: { status, json } as never, status, json };
}

beforeEach(() => {
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
  vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
  estado.where.mockReset().mockReturnValue({ get: estado.get, limit: estado.limit });
  estado.limit.mockReset().mockReturnValue({ get: estado.get });
  estado.get.mockReset().mockResolvedValue({ docs: [] });
  estado.add.mockReset().mockResolvedValue({ id: "valoracion-1" });
  estado.doc.mockReset().mockReturnValue({ delete: estado.delete });
  estado.delete.mockReset().mockResolvedValue(undefined);
  estado.jwtVerify.mockReset().mockImplementation(async () => ({ payload: { sub: estado.uid } }));
});

describe("/api/valoraciones", () => {
  it("rechaza un id de producto inválido en GET", async () => {
    const { res, status } = crearRespuesta();
    await handler({ method: "GET", query: { producto: "../p-1" } }, res);
    expect(status).toHaveBeenCalledWith(400);
    expect(estado.get).not.toHaveBeenCalled();
  });

  it("rechaza un id de producto inválido en POST", async () => {
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: { productoId: "p-1/../../x", autor: "Ana", estrellas: 5, comentario: "Bien" },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(400);
    expect(estado.add).not.toHaveBeenCalled();
  });

  it("rechaza caracteres de control en autor y comentario", async () => {
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: { productoId: "p-1", autor: "Ana\u0007", estrellas: 5, comentario: "Bien" },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(400);
    expect(estado.add).not.toHaveBeenCalled();
  });

  it("escribe una sola valoración con el uid verificado del token", async () => {
    const { res, status, json } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: {
          productoId: "p_1-2",
          autor: "Ana",
          estrellas: 5,
          comentario: "Preciosa pieza",
        },
      },
      res,
    );

    expect(status).toHaveBeenCalledWith(200);
    expect(estado.add).toHaveBeenCalledTimes(1);
    expect(estado.add).toHaveBeenCalledWith(
      expect.objectContaining({ productoId: "p_1-2", uid: "uid-del-token", autor: "Ana" }),
    );
    expect(json.mock.calls[0][0]).toMatchObject({ uid: "uid-del-token", id: "valoracion-1" });
  });

  it("devuelve 409 cuando el usuario ya valoró la pieza", async () => {
    estado.get.mockResolvedValue({ docs: [{ data: () => ({ uid: "uid-del-token" }) }] });
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: { productoId: "p-1", autor: "Ana", estrellas: 4, comentario: "Bien" },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(409);
    expect(estado.add).not.toHaveBeenCalled();
  });

  it("acota a 200 resultados la consulta de GET y la comprobación de duplicados", async () => {
    const lectura = crearRespuesta();
    await handler({ method: "GET", query: { producto: "p-1" } }, lectura.res);
    expect(lectura.status).toHaveBeenCalledWith(200);
    expect(estado.limit).toHaveBeenCalledWith(200);

    estado.limit.mockClear();
    const escritura = crearRespuesta();
    await handler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: { productoId: "p-1", autor: "Ana", estrellas: 5, comentario: "Bien" },
      },
      escritura.res,
    );
    expect(escritura.status).toHaveBeenCalledWith(200);
    expect(estado.limit).toHaveBeenCalledWith(200);
  });

  it("devuelve todas las valoraciones cuando no se especifica producto", async () => {
    estado.get.mockResolvedValue({
      docs: [
        {
          id: "v-1",
          data: () => ({ productoId: "p-1", uid: "u-1", autor: "Ana", estrellas: 5 }),
        },
      ],
    });
    const { res, status, json } = crearRespuesta();
    await handler({ method: "GET" }, res);
    expect(status).toHaveBeenCalledWith(200);
    expect(estado.limit).toHaveBeenCalledWith(500);
    expect(json.mock.calls[0][0].valoraciones).toHaveLength(1);
  });

  it("permite al dueño eliminar su valoración", async () => {
    estado.get.mockResolvedValue({
      docs: [{ id: "v-1", data: () => ({ uid: "uid-del-token", productoId: "p-1" }) }],
    });
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "DELETE",
        query: { producto: "p-1" },
        headers: { authorization: "Bearer token" },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(200);
    expect(estado.doc).toHaveBeenCalledWith("v-1");
    expect(estado.delete).toHaveBeenCalledTimes(1);
  });

  it("impide eliminar la valoración de otro usuario", async () => {
    estado.get.mockResolvedValue({
      docs: [{ id: "v-1", data: () => ({ uid: "otro-uid", productoId: "p-1" }) }],
    });
    const { res, status } = crearRespuesta();
    await handler(
      {
        method: "DELETE",
        query: { producto: "p-1" },
        headers: { authorization: "Bearer token" },
      },
      res,
    );
    expect(status).toHaveBeenCalledWith(404);
    expect(estado.delete).not.toHaveBeenCalled();
  });
});
