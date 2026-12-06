import { beforeEach, describe, expect, it, vi } from "vitest";

const jwt = vi.hoisted(() => ({ verify: vi.fn() }));

vi.mock("firebase-admin/app", () => ({
  cert: vi.fn(() => ({})),
  getApps: vi.fn(() => [{}]),
  initializeApp: vi.fn(() => ({})),
}));

vi.mock("firebase-admin/firestore", () => {
  const increment = vi.fn((n: number) => ({ __increment: n }));
  const escrituras: { ruta: string[]; datos: Record<string, unknown>; opciones?: unknown }[] = [];
  const existentes = new Map<string, Record<string, unknown>>();

  function crearRef(ruta: string[]) {
    return {
      set: async (datos: Record<string, unknown>, opciones?: unknown) => {
        escrituras.push({ ruta, datos, opciones });
      },
      get: async () => {
        const datos = existentes.get(ruta.join("/"));
        return { exists: Boolean(datos), data: () => datos };
      },
      collection: (nombre: string) => crearColeccion([...ruta, nombre]),
    };
  }

  function crearColeccion(ruta: string[]) {
    return {
      doc: (id: string) => crearRef([...ruta, id]),
      get: async () => ({
        docs: [...existentes.entries()]
          .filter(([clave]) => clave.startsWith(ruta.join("/") + "/"))
          .map(([clave, datos]) => ({ id: clave.split("/").pop(), data: () => datos })),
      }),
    };
  }

  return {
    FieldValue: { increment, serverTimestamp: vi.fn(() => "marca") },
    getFirestore: vi.fn(() => ({ collection: (nombre: string) => crearColeccion([nombre]) })),
    __mock: { escrituras, existentes, increment },
  };
});

vi.mock("jose", () => ({
  createRemoteJWKSet: vi.fn(() => vi.fn()),
  jwtVerify: jwt.verify,
}));

import * as firestoreAdmin from "firebase-admin/firestore";
import metricaHandler from "../../api/metricas";
import metricaUsuarioHandler from "../../api/metricas-usuario";

const mock = (
  firestoreAdmin as unknown as {
    __mock: {
      escrituras: { ruta: string[]; datos: Record<string, unknown>; opciones?: unknown }[];
      existentes: Map<string, Record<string, unknown>>;
      increment: ReturnType<typeof vi.fn>;
    };
  }
).__mock;

function crearRespuesta() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return { res: { status, json } as never, status, json };
}

beforeEach(() => {
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT_JSON", "{}");
  vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "epikas-accesorios");
  mock.escrituras.length = 0;
  mock.existentes.clear();
  mock.increment.mockClear();
  jwt.verify.mockReset().mockImplementation(async () => ({ payload: { sub: "uid-real" } }));
});

describe("/api/metricas", () => {
  it("responde 200 con ceros cuando el producto aún no tiene métricas", async () => {
    const { res, status, json } = crearRespuesta();
    await metricaHandler({ method: "GET", query: { productoId: "p-1" } }, res);

    expect(status).toHaveBeenCalledWith(200);
    expect(json.mock.calls[0][0]).toMatchObject({ ok: true, productoId: "p-1", vistas: 0 });
  });

  it("devuelve las métricas existentes del producto", async () => {
    mock.existentes.set("metricas/p-1", { vistas: 7, clicks: 3 });
    const { res, json } = crearRespuesta();
    await metricaHandler({ method: "GET", query: { productoId: "p-1" } }, res);

    expect(json.mock.calls[0][0]).toMatchObject({ productoId: "p-1", vistas: 7, clicks: 3 });
  });

  it("registra el incremento con una sola escritura atómica", async () => {
    const { res, status } = crearRespuesta();
    await metricaHandler(
      { method: "POST", body: { productoId: "p-1", tipo: "vistas", cantidad: 1 } },
      res,
    );

    expect(status).toHaveBeenCalledWith(200);
    expect(mock.escrituras).toHaveLength(1);
    expect(mock.escrituras[0].ruta).toEqual(["metricas", "p-1"]);
    expect(mock.escrituras[0].datos.vistas).toEqual({ __increment: 1 });
    expect(mock.escrituras[0].opciones).toEqual({ merge: true });
  });

  it("acota la cantidad y permite -1 solo en favoritos", async () => {
    const alta = crearRespuesta();
    await metricaHandler(
      { method: "POST", body: { productoId: "p-1", tipo: "vistas", cantidad: 999 } },
      alta.res,
    );
    expect(mock.escrituras[0].datos.vistas).toEqual({ __increment: 50 });

    mock.escrituras.length = 0;
    const baja = crearRespuesta();
    await metricaHandler(
      { method: "POST", body: { productoId: "p-1", tipo: "favoritos", cantidad: -1 } },
      baja.res,
    );
    expect(mock.escrituras[0].datos.favoritos).toEqual({ __increment: -1 });

    mock.escrituras.length = 0;
    const abuso = crearRespuesta();
    await metricaHandler(
      { method: "POST", body: { productoId: "p-1", tipo: "vistas", cantidad: -10 } },
      abuso.res,
    );
    expect(mock.escrituras[0].datos.vistas).toEqual({ __increment: 1 });
  });

  it("rechaza tipos de métrica desconocidos", async () => {
    const { res, status } = crearRespuesta();
    await metricaHandler(
      { method: "POST", body: { productoId: "p-1", tipo: "ingresosTotales" } },
      res,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(mock.escrituras).toHaveLength(0);
  });
});

describe("/api/metricas-usuario", () => {
  it("exige token y no escribe sin sesión", async () => {
    const { res, status } = crearRespuesta();
    await metricaUsuarioHandler(
      { method: "POST", headers: {}, body: { productoId: "p-1", tipo: "vistas" } },
      res,
    );

    expect(status).toHaveBeenCalledWith(401);
    expect(mock.escrituras).toHaveLength(0);
  });

  it("guarda bajo el uid del token, no bajo el uid del cuerpo", async () => {
    const { res, status } = crearRespuesta();
    await metricaUsuarioHandler(
      {
        method: "POST",
        headers: { authorization: "Bearer token" },
        body: { uid: "uid-falso", productoId: "p-1", tipo: "clicks" },
      },
      res,
    );

    expect(status).toHaveBeenCalledWith(200);
    expect(mock.escrituras[0].ruta).toEqual(["usuarios", "uid-real", "metricas", "p-1"]);
    expect(mock.escrituras[0].datos.clicks).toEqual({ __increment: 1 });
  });
});
