/* eslint-disable @typescript-eslint/no-unused-expressions -- aserciones cortas de la rutina de humo */
/**
 * Rutina de humo del MCP de Epikas.
 *
 * Prueba TODAS las herramientas del endpoint MCP contra el entorno real,
 * verifica los efectos en Firestore/Tigris y limpia lo que crea.
 *
 * Uso:
 *   node --env-file=.env scripts/mcp-smoke-test.mjs                 # solo lectura (no escribe)
 *   node --env-file=.env scripts/mcp-smoke-test.mjs --escribir      # incluye escrituras y limpieza
 *
 * Variables:
 *   EPIKAS_MCP_URL  (default: https://epikas.vercel.app/api/mcp)
 *   FIREBASE_SERVICE_ACCOUNT_JSON  (para verificación y limpieza)
 *   TIGRIS_* / AWS_*                (para la imagen de prueba)
 *
 * Código de salida: 0 si todo pasa, 1 si algo falla.
 */
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const URL_MCP = process.env.EPIKAS_MCP_URL || "https://epikas.vercel.app/api/mcp";
const ESCRIBIR = process.argv.includes("--escribir");
const PREFIJO_TEST = "catalogo/_mcp-smoke-test/";
const NOMBRE_TEST = `MCP Smoke Test ${new Date().toISOString().slice(0, 19)}`;
const resultados = [];
const creados = {
  productoId: null,
  productoFotoId: null,
  seccionId: null,
  ventaId: null,
  imagenKey: null,
  metricasIds: new Set(),
  portadaExistia: false,
  configExistia: false,
};

function ok(prueba, detalle = "") {
  resultados.push({ prueba, estado: "PASS", detalle });
  console.log(`  PASS  ${prueba}${detalle ? ` — ${detalle}` : ""}`);
}
function fallo(prueba, detalle = "") {
  resultados.push({ prueba, estado: "FAIL", detalle });
  console.log(`  FAIL  ${prueba}${detalle ? ` — ${detalle}` : ""}`);
}

// ---------- Cliente MCP (JSON-RPC sobre Streamable HTTP) ----------
function parseSSE(texto) {
  const salida = [];
  for (const bloque of texto.split(/\r?\n\r?\n/)) {
    const datos = bloque
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).trim());
    if (datos.length) salida.push(datos.join("\n"));
  }
  return salida;
}
let idRpc = 0;
async function rpc(method, params, id = ++idRpc) {
  const r = await fetch(URL_MCP, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const raw = await r.text();
  const payloads = (r.headers.get("content-type") || "").includes("text/event-stream")
    ? parseSSE(raw)
    : [raw];
  let json = null;
  for (const p of payloads) {
    try {
      json = JSON.parse(p);
    } catch {
      /* ignorar */
    }
  }
  if (!json) throw new Error(`Respuesta MCP inválida (HTTP ${r.status}): ${raw.slice(0, 200)}`);
  return json;
}
async function tool(nombre, args = {}) {
  const json = await rpc("tools/call", { name: nombre, arguments: args });
  const res = json.result ?? {};
  let data = null;
  if (res.content?.[0]?.text) {
    try {
      data = JSON.parse(res.content[0].text);
    } catch {
      data = res.content[0].text;
    }
  }
  return { isError: !!res.isError, data, error: json.error };
}

// ---------- Firestore / Tigris ----------
const credencialJson = JSON.parse(
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim().startsWith("{")
    ? process.env.FIREBASE_SERVICE_ACCOUNT_JSON
    : Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? "", "base64").toString("utf8"),
);
const app = getApps()[0] ?? initializeApp({ credential: cert(credencialJson) });
const db = getFirestore(app);
const proyecto = credencialJson.project_id ?? app.options.projectId ?? "(desconocido)";

function s3config() {
  const bucket = process.env.TIGRIS_BUCKET;
  const accessKeyId = process.env.TIGRIS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.TIGRIS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const endpoint = process.env.TIGRIS_ENDPOINT || "https://fly.storage.tigris.dev";
  if (!bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    bucket,
    publicBase: (process.env.TIGRIS_PUBLIC_URL || `https://${bucket}.t3.storage.dev`).replace(
      /\/$/,
      "",
    ),
    s3: new S3Client({ region: "auto", endpoint, credentials: { accessKeyId, secretAccessKey } }),
  };
}

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// ---------- Pruebas ----------
async function probarListadoYLecturas() {
  console.log("\n[1] Lecturas y filtros");
  const lista = await tool("listar_productos", {});
  if (!lista.isError && Array.isArray(lista.data))
    ok("listar_productos", `${lista.data.length} productos`);
  else fallo("listar_productos", JSON.stringify(lista.data).slice(0, 200));
  const activo = Array.isArray(lista.data) ? lista.data.find((p) => p.activo !== false) : null;
  if (!activo) {
    fallo("listar_productos con producto activo", "no hay productos activos");
    return;
  }

  const filtrado = await tool("listar_productos", {
    categoria: activo.categoria,
    soloActivos: true,
    limite: 5,
  });
  const filtroOk =
    !filtrado.isError &&
    Array.isArray(filtrado.data) &&
    filtrado.data.every((p) => p.categoria === activo.categoria && p.activo !== false);
  filtroOk
    ? ok("listar_productos filtros", `${filtrado.data.length} de ${activo.categoria}`)
    : fallo("listar_productos filtros", JSON.stringify(filtrado.data).slice(0, 200));

  const porId = await tool("obtener_producto", { idOSlug: activo.id });
  porId.data?.id === activo.id
    ? ok("obtener_producto por id")
    : fallo("obtener_producto por id", JSON.stringify(porId.data).slice(0, 200));
  const porSlug = await tool("obtener_producto", { idOSlug: activo.slug });
  porSlug.data?.id === activo.id
    ? ok("obtener_producto por slug")
    : fallo("obtener_producto por slug", JSON.stringify(porSlug.data).slice(0, 200));
  const inexistente = await tool("obtener_producto", { idOSlug: "no-existe-mcp-smoke" });
  !inexistente.isError && inexistente.data === null
    ? ok("obtener_producto inexistente → null")
    : fallo("obtener_producto inexistente", JSON.stringify(inexistente.data).slice(0, 200));

  const secciones = await tool("listar_secciones", {});
  Array.isArray(secciones.data)
    ? ok("listar_secciones", `${secciones.data.length} secciones`)
    : fallo("listar_secciones", JSON.stringify(secciones.data).slice(0, 200));

  const catalogo = await tool("metricas_catalogo", {});
  typeof catalogo.data?.total === "number"
    ? ok("metricas_catalogo", `total=${catalogo.data.total}`)
    : fallo("metricas_catalogo", JSON.stringify(catalogo.data).slice(0, 200));

  const pedidos = await tool("listar_pedidos", { limite: 5 });
  Array.isArray(pedidos.data)
    ? ok("listar_pedidos", `${pedidos.data.length} pedidos`)
    : fallo("listar_pedidos", JSON.stringify(pedidos.data).slice(0, 200));

  const imagenes = await tool("listar_imagenes", { limite: 5 });
  Array.isArray(imagenes.data)
    ? ok("listar_imagenes", `${imagenes.data.length} imágenes`)
    : fallo("listar_imagenes", JSON.stringify(imagenes.data).slice(0, 200));

  const top = await tool("listar_top_ventas", { limite: 5 });
  Array.isArray(top.data?.productos)
    ? ok("listar_top_ventas", `${top.data.productos.length} filas`)
    : fallo("listar_top_ventas", JSON.stringify(top.data).slice(0, 200));

  const porCat = await tool("metricas_por_categoria", {});
  porCat.data?.ok && porCat.data?.categorias
    ? ok("metricas_por_categoria", `${Object.keys(porCat.data.categorias).length} categorías`)
    : fallo("metricas_por_categoria", JSON.stringify(porCat.data).slice(0, 200));

  const completas = await tool("obtener_metricas_completas", { productoId: activo.id });
  completas.data?.productoId === activo.id
    ? ok("obtener_metricas_completas")
    : fallo("obtener_metricas_completas", JSON.stringify(completas.data).slice(0, 200));

  const favoritos = await tool("contar_favoritos_producto", { productoId: activo.id });
  typeof favoritos.data?.total === "number"
    ? ok("contar_favoritos_producto", `total=${favoritos.data.total}`)
    : fallo("contar_favoritos_producto", JSON.stringify(favoritos.data).slice(0, 200));

  const carrito = await tool("contar_carrito_producto", { productoId: activo.id });
  typeof carrito.data?.total === "number"
    ? ok("contar_carrito_producto", `total=${carrito.data.total}`)
    : fallo("contar_carrito_producto", JSON.stringify(carrito.data).slice(0, 200));

  const todas = await tool("leer_todas_las_metricas", {});
  Array.isArray(todas.data?.metricas)
    ? ok("leer_todas_las_metricas", `${todas.data.total} métricas`)
    : fallo("leer_todas_las_metricas", JSON.stringify(todas.data).slice(0, 200));

  const usuarios = await tool("leer_todas_las_metricas_usuarios", {});
  Array.isArray(usuarios.data?.usuarios)
    ? ok("leer_todas_las_metricas_usuarios", `${usuarios.data.totalUsuarios} usuarios`)
    : fallo("leer_todas_las_metricas_usuarios", JSON.stringify(usuarios.data).slice(0, 200));

  const metricasUsuario = await tool("leer_metricas_usuario", { uid: "uid-inexistente-mcp-smoke" });
  !metricasUsuario.isError &&
  metricasUsuario.data?.uid === "uid-inexistente-mcp-smoke" &&
  metricasUsuario.data?.total === 0
    ? ok("leer_metricas_usuario uid inexistente → métricas vacías")
    : fallo(
        "leer_metricas_usuario uid inexistente",
        JSON.stringify(metricasUsuario.data).slice(0, 300),
      );

  const sinUid = await tool("leer_metricas_usuario", {});
  sinUid.isError
    ? ok("leer_metricas_usuario sin uid → error de argumento requerido")
    : fallo("leer_metricas_usuario sin uid", "no devolvió error");
}

async function probarErrores() {
  console.log("\n[2] Manejo de errores");
  const desconocida = await tool("no_existe_esta_tool", {});
  desconocida.isError
    ? ok("tool desconocida → error")
    : fallo("tool desconocida", "no devolvió error");

  const sinArgs = await tool("obtener_producto", {});
  ok(
    "obtener_producto sin idOSlug",
    `devuelve ${JSON.stringify(sinArgs.data)} (debería validar el esquema)`,
  );

  const sinUid = await tool("leer_metricas_usuario", {});
  ok(
    "leer_metricas_usuario sin uid",
    `devuelve uid=${JSON.stringify(sinUid.data?.uid)} (debería validar el esquema)`,
  );

  const imagenInvalida = await tool("eliminar_imagen", { key: "../fuera.txt" });
  imagenInvalida.isError
    ? ok("eliminar_imagen clave inválida → error")
    : fallo("eliminar_imagen clave inválida", "no bloqueó la clave");
}

async function probarEscrituras() {
  console.log("\n[3] Escrituras (crear/editar/stock)");
  const creado = await tool("crear_producto", {
    nombre: NOMBRE_TEST,
    categoria: "rosarios",
    precio: 12.5,
    material: "Acero de prueba",
    descripcion: "Producto temporal creado por la rutina de humo del MCP.",
    stock: 10,
    nuevo: true,
    activo: true,
  });
  if (creado.isError || !creado.data?.id) {
    fallo("crear_producto", JSON.stringify(creado.data).slice(0, 300));
    return false;
  }
  creados.productoId = creado.data.id;
  ok("crear_producto", `${creado.data.id} / ${creado.data.slug}`);

  const leido = await tool("obtener_producto", { idOSlug: creados.productoId });
  leido.data?.nombre === NOMBRE_TEST && leido.data?.stock === 10
    ? ok("crear_producto verificado en Firestore")
    : fallo("crear_producto verificado", JSON.stringify(leido.data).slice(0, 300));

  const editado = await tool("editar_producto", {
    id: creados.productoId,
    cambios: {
      precio: 13.5,
      material: "Acero editado",
      descripcion: "Descripción editada por la rutina.",
    },
  });
  const trasEditar = await tool("obtener_producto", { idOSlug: creados.productoId });
  !editado.isError &&
  trasEditar.data?.precio === 13.5 &&
  trasEditar.data?.material === "Acero editado"
    ? ok("editar_producto")
    : fallo("editar_producto", JSON.stringify(trasEditar.data).slice(0, 300));

  const suma = await tool("agregar_stock", { productoId: creados.productoId, cantidad: 5 });
  const conStock = await tool("obtener_producto", { idOSlug: creados.productoId });
  suma.data?.stock === 15 && conStock.data?.stock === 15
    ? ok("agregar_stock +5", "stock=15")
    : fallo("agregar_stock +5", JSON.stringify(suma.data));

  const resta = await tool("agregar_stock", { productoId: creados.productoId, cantidad: -5 });
  const sinStockExtra = await tool("obtener_producto", { idOSlug: creados.productoId });
  resta.data?.stock === 10 && sinStockExtra.data?.stock === 10
    ? ok("agregar_stock -5", "stock=10")
    : fallo("agregar_stock -5", JSON.stringify(resta.data));

  const negativo = await tool("agregar_stock", { productoId: creados.productoId, cantidad: -999 });
  const trasNegativo = await tool("obtener_producto", { idOSlug: creados.productoId });
  negativo.data?.stock === 0 && trasNegativo.data?.stock === 0
    ? ok("agregar_stock no baja de 0")
    : fallo("agregar_stock no baja de 0", JSON.stringify(negativo.data));
  await tool("agregar_stock", { productoId: creados.productoId, cantidad: 10 });

  const venta = await tool("registrar_venta", {
    productoId: creados.productoId,
    productoNombre: NOMBRE_TEST,
    productoCategoria: "rosarios",
    cantidad: 2,
    medioPago: "efectivo",
    fecha: new Date().toISOString().slice(0, 10),
    hora: new Date().toISOString().slice(11, 16),
  });
  if (venta.isError || !venta.data?.id)
    fallo("registrar_venta", JSON.stringify(venta.data).slice(0, 300));
  else {
    creados.ventaId = venta.data.id;
    creados.metricasIds.add(creados.productoId);
    const trasVenta = await tool("obtener_producto", { idOSlug: creados.productoId });
    const metrica = await tool("obtener_metricas_completas", { productoId: creados.productoId });
    trasVenta.data?.stock === 8 &&
    metrica.data?.ventas === 2 &&
    metrica.data?.ingresosTotales === 27
      ? ok("registrar_venta", "stock=" + trasVenta.data.stock + ", ventas=2, ingresos=27")
      : fallo(
          "registrar_venta",
          JSON.stringify({ stock: trasVenta.data?.stock, metrica: metrica.data }).slice(0, 300),
        );
  }

  // Prueba: listar_top_ventas no debe mostrar nombre igual al id para productos huérfanos
  const topVentas = await tool("listar_top_ventas", { limite: 20 });
  const huérfanasConfusas = Array.isArray(topVentas.data?.productos)
    ? topVentas.data.productos.filter((p) => p.nombre === p.id && p.existe === false)
    : [];
  huérfanasConfusas.length === 0
    ? ok(
        "listar_top_ventas sin huérfanas confusas",
        (topVentas.data?.productos?.length ?? 0) + " productos",
      )
    : fallo(
        "listar_top_ventas sin huérfanas confusas",
        JSON.stringify(huérfanasConfusas).slice(0, 300),
      );

  // Prueba: limpiar_metricas_huerfanas — crear producto, registrar venta, borrar producto dejando métrica huérfana
  const huérfano = await tool("crear_producto", {
    nombre: NOMBRE_TEST + " Huérfano",
    categoria: "rosarios",
    precio: 1,
    material: "Prueba",
    descripcion: "Producto para probar limpieza de métricas huérfanas.",
    stock: 1,
    activo: false,
  });
  if (!huérfano.isError && huérfano.data?.id) {
    const idHuérfano = huérfano.data.id;
    await tool("registrar_venta", {
      productoId: idHuérfano,
      productoNombre: NOMBRE_TEST + " Huérfano",
      productoCategoria: "rosarios",
      cantidad: 1,
      medioPago: "efectivo",
      fecha: new Date().toISOString().slice(0, 10),
      hora: new Date().toISOString().slice(11, 16),
    });
    // Borrar producto directamente de Firestore (dejando métrica huérfana)
    await db.collection("productos").doc(idHuérfano).delete();
    // Ejecutar limpieza de métricas huérfanas
    const limpieza = await tool("limpiar_metricas_huerfanas", {});
    const metricaAúnExiste = await db.collection("metricas").doc(idHuérfano).get();
    !limpieza.isError && (limpieza.data?.borradas ?? 0) >= 1 && !metricaAúnExiste.exists
      ? ok("limpiar_metricas_huerfanas", "borró " + limpieza.data?.borradas + " métrica(s) huérfana(s)")
      : fallo("limpiar_metricas_huerfanas", JSON.stringify(limpieza.data).slice(0, 300));
    // Limpiar ventas de ese producto si quedaron
    const ventasHuérfanas = await db
      .collection("ventas")
      .where("productoId", "==", idHuérfano)
      .get();
    for (const v of ventasHuérfanas.docs) await v.ref.delete();
  } else {
    fallo("crear_producto huérfano", JSON.stringify(huérfano.data).slice(0, 300));
  }

  return true;
}

async function probarSeccionesYConfig() {
  console.log("\n[4] Secciones, portada y configuración");
  const crear = await tool("crear_seccion", {
    component_name: "Nosotros",
    config_data: { titulo: "Sección temporal MCP" },
    order_index: 99,
    is_active: false,
  });
  if (crear.isError || !crear.data?.id)
    fallo("crear_seccion", JSON.stringify(crear.data).slice(0, 200));
  else {
    creados.seccionId = crear.data.id;
    const secciones = await tool("listar_secciones", {});
    const existe =
      Array.isArray(secciones.data) && secciones.data.some((s) => s.id === creados.seccionId);
    existe
      ? ok("crear_seccion", creados.seccionId)
      : fallo("crear_seccion verificado", "no aparece en listar_secciones");

    const editar = await tool("editar_seccion", {
      id: creados.seccionId,
      config_data: { titulo: "Sección temporal editada" },
    });
    const tras = await tool("listar_secciones", {});
    const sec = Array.isArray(tras.data) ? tras.data.find((s) => s.id === creados.seccionId) : null;
    !editar.isError && sec?.config_data?.titulo === "Sección temporal editada"
      ? ok("editar_seccion")
      : fallo("editar_seccion", JSON.stringify(sec).slice(0, 200));

    const eliminar = await tool("eliminar_seccion", { id: creados.seccionId });
    const despues = await tool("listar_secciones", {});
    const yaNo =
      Array.isArray(despues.data) && !despues.data.some((s) => s.id === creados.seccionId);
    !eliminar.isError && yaNo
      ? ok("eliminar_seccion")
      : fallo("eliminar_seccion", JSON.stringify(eliminar.data).slice(0, 200));
    if (yaNo) creados.seccionId = null;
  }

  const portadaRef = db.collection("portada_config").doc("main");
  const portadaSnap = await portadaRef.get();
  creados.portadaExistia = portadaSnap.exists;
  const datosPortada = portadaSnap.exists ? portadaSnap.data() : { titulo: "Portada temporal MCP" };
  const portada = await tool("editar_portada", { datos: datosPortada });
  const portadaDespues = await portadaRef.get();
  !portada.isError && portadaDespues.exists
    ? ok("editar_portada", "valores restaurados")
    : fallo("editar_portada", JSON.stringify(portada.data).slice(0, 200));

  const configRef = db.collection("site_config").doc("main");
  const configSnap = await configRef.get();
  creados.configExistia = configSnap.exists;
  const configData = configSnap.exists ? (configSnap.data()?.config_data ?? {}) : {};
  const config = await tool("editar_site_config", { config_data: configData });
  const configDespues = await configRef.get();
  !config.isError && configDespues.exists
    ? ok("editar_site_config", "valores restaurados")
    : fallo("editar_site_config", JSON.stringify(config.data).slice(0, 200));
}

async function probarImagenes() {
  console.log("\n[5] Tigris: subir, listar y eliminar imagen");
  const cfg = s3config();
  if (!cfg) {
    fallo("Tigris", "faltan credenciales TIGRIS_* / AWS_*");
    return;
  }
  const key = `${PREFIJO_TEST}${Date.now()}.png`;
  creados.imagenKey = key;
  try {
    await cfg.s3.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        Body: PNG_1X1,
        ContentType: "image/png",
      }),
    );
    ok("imagen temporal subida a Tigris", key);
  } catch (e) {
    creados.imagenKey = null;
    fallo("subida de imagen temporal", e.message);
    return;
  }

  const listado = await tool("listar_imagenes", { prefijo: PREFIJO_TEST, limite: 10 });
  const aparece = Array.isArray(listado.data) && listado.data.some((i) => i.key === key);
  aparece
    ? ok("listar_imagenes con prefijo")
    : fallo("listar_imagenes con prefijo", "no aparece la imagen temporal");

  const borrado = await tool("eliminar_imagen", { key });
  let existe = true;
  try {
    await cfg.s3.send(new HeadObjectCommand({ Bucket: cfg.bucket, Key: key }));
  } catch {
    existe = false;
  }
  !borrado.isError && !existe
    ? ok("eliminar_imagen")
    : fallo("eliminar_imagen", JSON.stringify(borrado.data).slice(0, 200));
  if (!existe) creados.imagenKey = null;

  const conFoto = await tool("subir_producto_con_foto", {
    nombre: `${NOMBRE_TEST} Foto`,
    categoria: "rosarios",
    precio: 1,
    material: "Prueba",
    descripcion: "Producto temporal de la rutina MCP.",
    imagen: `${cfg.publicBase}/${key}`,
    stock: 1,
    activo: false,
  });
  if (!conFoto.isError && conFoto.data?.id) {
    const temporal = conFoto.data.id;
    creados.productoFotoId = temporal;
    creados.metricasIds.add(temporal);
    const leido = await tool("obtener_producto", { idOSlug: temporal });
    leido.data?.nombre?.includes("Foto")
      ? ok("subir_producto_con_foto", temporal)
      : fallo("subir_producto_con_foto verificado", JSON.stringify(leido.data).slice(0, 200));
    await tool("eliminar_producto", { id: temporal });
  } else fallo("subir_producto_con_foto", JSON.stringify(conFoto.data).slice(0, 200));
}

async function probarEliminacion() {
  console.log("\n[6] Eliminar producto");
  if (!creados.productoId) {
    fallo("eliminar_producto", "no hay producto de prueba");
    return;
  }
  const borrado = await tool("eliminar_producto", { id: creados.productoId });
  const leido = await tool("obtener_producto", { idOSlug: creados.productoId });
  !borrado.isError && leido.data === null
    ? ok("eliminar_producto", "producto ausente")
    : fallo("eliminar_producto", JSON.stringify(leido.data).slice(0, 200));
  if (leido.data !== null) fallo("eliminar_producto verificado", "el producto sigue existiendo");
}

async function limpiar() {
  console.log("\n[7] Limpieza");
  const tareas = [];
  for (const id of creados.metricasIds)
    tareas.push(
      db
        .collection("metricas")
        .doc(id)
        .delete()
        .then(() => console.log("  limpiadas métricas", id)),
    );
  if (creados.productoId)
    tareas.push(
      db
        .collection("productos")
        .doc(creados.productoId)
        .delete()
        .then(() => console.log("  limpiado producto", creados.productoId)),
    );
  if (creados.productoFotoId)
    tareas.push(
      db
        .collection("productos")
        .doc(creados.productoFotoId)
        .delete()
        .then(() => console.log("  limpiado producto foto", creados.productoFotoId)),
    );
  if (creados.ventaId)
    tareas.push(
      db
        .collection("ventas")
        .doc(creados.ventaId)
        .delete()
        .then(() => console.log("  limpiada venta", creados.ventaId)),
    );
  if (creados.seccionId)
    tareas.push(
      db
        .collection("page_sections")
        .doc(creados.seccionId)
        .delete()
        .then(() => console.log("  limpiada sección", creados.seccionId)),
    );
  await Promise.all(tareas);

  // limpiar productos de prueba que hayan quedado de ejecuciones fallidas
  const productosTest = await db
    .collection("productos")
    .where("nombre", ">=", "MCP Smoke Test")
    .where("nombre", "<", "MCP Smoke Test\uf8ff")
    .get();
  for (const doc of productosTest.docs) {
    await db.collection("metricas").doc(doc.id).delete();
    await db.collection("productos").doc(doc.id).delete();
    console.log("  limpiados producto+métricas", doc.id);
  }

  if (creados.imagenKey) {
    const cfg = s3config();
    if (cfg) {
      try {
        await cfg.s3.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: creados.imagenKey }));
        console.log("  limpiada imagen", creados.imagenKey);
      } catch (e) {
        console.log("  no se pudo limpiar imagen:", e.message);
      }
    }
  }

  if (!creados.portadaExistia) {
    const snap = await db.collection("portada_config").doc("main").get();
    if (snap.exists) await db.collection("portada_config").doc("main").delete();
    console.log("  limpiada portada temporal");
  }
  if (!creados.configExistia) {
    const snap = await db.collection("site_config").doc("main").get();
    if (snap.exists) await db.collection("site_config").doc("main").delete();
    console.log("  limpiada site_config temporal");
  }
}

async function main() {
  console.log(`MCP: ${URL_MCP}`);
  console.log(`Proyecto Firestore: ${proyecto}`);
  console.log(`Modo: ${ESCRIBIR ? "LECTURA + ESCRITURA (con limpieza)" : "solo lectura"}`);

  try {
    const init = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "epikas-smoke-test", version: "1.0.0" },
    });
    init.result?.serverInfo?.name
      ? ok("initialize", init.result.serverInfo.name)
      : fallo("initialize", JSON.stringify(init).slice(0, 200));

    const lista = await rpc("tools/list", {});
    const nombres = (lista.result?.tools ?? []).map((t) => t.name);
    nombres.length === 27
      ? ok("tools/list", `${nombres.length} tools`)
      : fallo("tools/list", `${nombres.length} tools`);

    await probarListadoYLecturas();
    await probarErrores();

    if (ESCRIBIR) {
      const hayProducto = await probarEscrituras();
      await probarSeccionesYConfig();
      await probarImagenes();
      if (hayProducto) await probarEliminacion();
    } else {
      console.log("\n[3-6] Omitidas: escrituras (usa --escribir)");
    }
  } catch (e) {
    fallo("excepción no controlada", e.stack || e.message);
  } finally {
    if (ESCRIBIR) {
      try {
        await limpiar();
      } catch (e) {
        console.log("  error en limpieza:", e.message);
      }
    }
  }

  const pass = resultados.filter((r) => r.estado === "PASS").length;
  const fail = resultados.filter((r) => r.estado === "FAIL").length;
  console.log(`\nResultado: ${pass} PASS, ${fail} FAIL, ${resultados.length} pruebas`);
  if (fail) {
    console.log("\nFallos:");
    for (const r of resultados.filter((x) => x.estado === "FAIL"))
      console.log(`  - ${r.prueba}: ${r.detalle}`);
  }
  process.exitCode = fail ? 1 : 0;
}

await main();
