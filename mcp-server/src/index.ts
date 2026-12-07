import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import type { DocumentSnapshot, Query } from "firebase-admin/firestore";
import dotenv from "dotenv";

dotenv.config();

let db!: FirebaseFirestore.Firestore;

function initFirebase() {
  const apps = getApps();
  if (apps.length > 0) {
    db = getFirestore(apps[0]);
    return;
  }
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccount) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT_JSON");
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(serviceAccount);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON no es JSON válido");
  }
  initializeApp({ credential: cert(parsed as Parameters<typeof cert>[0]) });
  db = getFirestore();
}

initFirebase();

const ADMIN_UID = process.env.MCP_ADMIN_UID;

async function requerirAdmin(maybeUid?: string): Promise<string> {
  const uid = maybeUid ?? ADMIN_UID;
  if (!uid) throw new Error("Se requiere autenticación de administrador");
  const snap = await db.collection("perfiles").doc(uid).get();
  if (!snap.exists) throw new Error("El usuario no tiene rol de administrador");
  return uid;
}

function slugify(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const server = new Server(
  { name: "epikas-admin-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } },
);

interface ProductoFirestore {
  id: string;
  slug?: string;
  nombre: string;
  categoria: string;
  precio: number;
  material: string;
  descripcion: string;
  imagen: string;
  imagenes?: string[];
  imagen_fit?: "contain" | "cover";
  stock: number;
  materialGrupo?: string;
  ocasion?: string[];
  nuevo?: boolean;
  favorito?: boolean;
  destacado?: boolean;
  esEjemplo?: boolean;
  descripcionCorta?: string;
  descripcionLarga?: string;
  materiales?: string;
  medidas?: string;
  cuidados?: string;
  envio?: string;
  activo?: boolean;
  actualizadoEn?: unknown;
}

function productoDeDoc(doc: DocumentSnapshot): ProductoFirestore {
  const d = doc.data() as Record<string, unknown>;
  return {
    id: doc.id,
    slug: (d.slug as string) || undefined,
    nombre: String(d.nombre ?? ""),
    categoria: String(d.categoria ?? "rosarios"),
    precio: Number(d.precio ?? 0),
    material: String(d.material ?? ""),
    descripcion: String(d.descripcion ?? ""),
    imagen: String(d.imagen ?? ""),
    imagenes: Array.isArray(d.imagenes)
      ? (d.imagenes as string[]).filter((x): x is string => typeof x === "string")
      : undefined,
    imagen_fit: d.imagen_fit === "cover" ? "cover" : "contain",
    stock: Number(d.stock ?? 0),
    materialGrupo: d.materialGrupo as string | undefined,
    ocasion: d.ocasion as string[] | undefined,
    nuevo: !!d.nuevo,
    favorito: !!d.favorito,
    destacado: !!d.destacado,
    esEjemplo: !!d.esEjemplo,
    descripcionCorta: (d.descripcionCorta as string) || undefined,
    descripcionLarga: (d.descripcionLarga as string) || undefined,
    materiales: (d.materiales as string) || undefined,
    medidas: (d.medidas as string) || undefined,
    cuidados: (d.cuidados as string) || undefined,
    envio: (d.envio as string) || undefined,
    activo: d.activo !== false,
    actualizadoEn: d.actualizadoEn,
  };
}

// ===== Lectura =====

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "admin_listar_productos",
        description: "Lista productos del catálogo con filtros opcionales.",
        inputSchema: {
          type: "object",
          properties: {
            categoria: { type: "string" },
            activo: { type: "boolean" },
            destacado: { type: "boolean" },
            limite: { type: "number" },
          },
        },
      },
      {
        name: "admin_obtener_producto",
        description: "Obtiene el detalle completo de un producto por su id.",
        inputSchema: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
      {
        name: "admin_listar_secciones_landing",
        description: "Lista las secciones de la página principal con su orden y visibilidad.",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "admin_obtener_portada",
        description: "Obtiene la configuración de portada (portada_config/main).",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "admin_listar_imagenes_tigris",
        description: "Lista imágenes de la galería de Tigris.",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "admin_obtener_config_global",
        description: "Obtiene la configuración global del sitio.",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "admin_obtener_metrica_producto",
        description: "Obtiene vistas, clicks y favoritos de un producto.",
        inputSchema: {
          type: "object",
          properties: { id: { type: "string" } },
          required: ["id"],
        },
      },
      {
        name: "admin_editar_site_config",
        description: "Actualiza la configuración global del sitio en site_config.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            id: { type: "string", description: "ID del documento (default: main)" },
            config_data: { type: "object" },
          },
          required: ["config_data"],
        },
      },
      {
        name: "admin_crear_seccion",
        description: "Crea una nueva sección de la landing en page_sections.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            component_name: {
              type: "string",
              enum: ["Portada", "Colecciones", "Catalogo", "Sacramentos", "Nosotros"],
            },
            config_data: { type: "object" },
            order_index: { type: "number" },
            is_active: { type: "boolean" },
          },
          required: ["component_name", "config_data"],
        },
      },
      {
        name: "admin_eliminar_seccion",
        description: "Elimina una sección de la landing por su ID.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            id: { type: "string" },
          },
          required: ["id"],
        },
      },
      {
        name: "admin_listar_top_productos",
        description:
          "Lista los productos más destacados por una métrica (vistas, clicks, favoritos).",
        inputSchema: {
          type: "object",
          properties: {
            metrica: { type: "string", enum: ["vistas", "clicks", "favoritos"] },
            limite: { type: "number" },
          },
          required: ["metrica"],
        },
      },
      {
        name: "admin_resumen_tienda",
        description:
          "Resumen general de la tienda: totales de productos, vistas, clicks, favoritos.",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "admin_registrar_venta",
        description:
          "Registra una venta de un producto con cantidad, fecha, hora y medio de pago. Reduce el stock automáticamente.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: { type: "string", description: "ID del producto" },
            productoNombre: { type: "string", description: "Nombre del producto" },
            productoCategoria: { type: "string", description: "Categoría del producto" },
            cantidad: { type: "number", description: "Cantidad vendida" },
            precioUnitario: { type: "number", description: "Precio unitario" },
            precioTotal: { type: "number", description: "Precio total" },
            medioPago: {
              type: "string",
              enum: ["efectivo", "transferencia", "pago_movil", "zelle", "otro"],
              description: "Medio de pago",
            },
            fecha: { type: "string", description: "Fecha (YYYY-MM-DD)" },
            hora: { type: "string", description: "Hora (HH:mm)" },
          },
          required: [
            "productoId",
            "productoNombre",
            "productoCategoria",
            "cantidad",
            "precioTotal",
            "medioPago",
            "fecha",
            "hora",
          ],
        },
      },
      {
        name: "admin_agregar_stock",
        description:
          "Aumenta o disminuye el stock de un producto (cantidad positiva para sumar, negativa para restar).",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: { type: "string", description: "ID del producto" },
            cantidad: { type: "number", description: "Cantidad a sumar (puede ser negativa)" },
          },
          required: ["productoId", "cantidad"],
        },
      },
      {
        name: "admin_obtener_metricas_completas",
        description:
          "Devuelve métricas completas de un producto: vistas, clicks, favoritos, en carrito, ventas, ingresos totales y stock.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: { type: "string", description: "ID del producto" },
          },
          required: ["productoId"],
        },
      },
      {
        name: "admin_listar_top_ventas",
        description: "Lista los productos más vendidos ordenados por cantidad de ventas.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            limite: { type: "number", description: "Máximo de resultados (default 10)" },
          },
        },
      },
      {
        name: "admin_metricas_por_categoria",
        description:
          "Devuelve métricas agregadas por categoría (ventas, ingresos, clicks, vistas, stock).",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
      {
        name: "admin_contar_favoritos_producto",
        description: "Cuenta cuántos usuarios tienen un producto en favoritos (agregado global).",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: { type: "string", description: "ID del producto" },
          },
          required: ["productoId"],
        },
      },
      {
        name: "admin_contar_carrito_producto",
        description: "Cuenta cuántos usuarios tienen un producto en el carrito (agregado global).",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: { type: "string", description: "ID del producto" },
          },
          required: ["productoId"],
        },
      },
      {
        name: "admin_leer_metricas_usuario",
        description: "Lee las métricas de un usuario específico para un producto: vistas, clicks, favoritos, en carrito, ventas, ingresos. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID del usuario del cual obtener métricas" },
            productoId: { type: "string", description: "ID del producto (opcional, si no se especifica devuelve todas sus métricas)" },
          },
          required: ["uid"],
        },
      },
      {
        name: "admin_leer_todas_las_metricas_usuarios",
        description: "Lee todas las métricas de todos los usuarios: vistas, clicks, favoritos, en carrito, ventas, ingresos por usuario y producto. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
      {
        name: "admin_leer_metricas_usuario",
        description: "Lee las métricas de un usuario específico para un producto: vistas, clicks, favoritos, en carrito, ventas, ingresos. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID del usuario del cual obtener métricas" },
            productoId: { type: "string", description: "ID del producto (opcional, si no se especifica devuelve todas sus métricas)" },
          },
          required: ["uid"],
        },
      },
      {
        name: "admin_leer_todas_las_metricas_usuarios",
        description: "Lee todas las métricas de todos los usuarios: vistas, clicks, favoritos, en carrito, ventas, ingresos por usuario y producto. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
      {
        name: "admin_leer_metricas_usuario",
        description: "Lee las métricas de un usuario específico para un producto: vistas, clicks, favoritos, en carrito, ventas, ingresos. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID del usuario del cual obtener métricas" },
            productoId: { type: "string", description: "ID del producto (opcional, si no se especifica devuelve todas sus métricas)" },
          },
          required: ["uid"],
        },
      },
      {
        name: "admin_leer_todas_las_metricas_usuarios",
        description: "Lee todas las métricas de todos los usuarios: vistas, clicks, favoritos, en carrito, ventas, ingresos por usuario y producto. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
    ],
      {
        name: "admin_leer_metricas_usuario",
        description: "Lee las métricas de un usuario específico para un producto: vistas, clicks, favoritos, en carrito, ventas, ingresos. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID del usuario del cual obtener métricas" },
            productoId: { type: "string", description: "ID del producto (opcional, si no se especifica devuelve todas sus métricas)" },
          },
          required: ["uid"],
        },
      },
      {
        name: "admin_leer_todas_las_metricas_usuarios",
        description: "Lee todas las métricas de todos los usuarios: vistas, clicks, favoritos, en carrito, ventas, ingresos por usuario y producto. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
    };
  }

  if (name === "admin_obtener_producto") {
    const snap = await db.collection("productos").doc(String(a.id)).get();
    if (!snap.exists)
      return {
        content: [
          { type: "text", text: JSON.stringify({ ok: false, error: "Producto no encontrado" }) },
        ],
      };
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ ok: true, producto: productoDeDoc(snap) }, null, 2),
        },
      ],
    };
  }

  if (name === "admin_listar_secciones_landing") {
    const snap = await db.collection("page_sections").get();
    const secciones = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        component_name: data.component_name,
        is_active: data.is_active,
        order_index: data.order_index,
        config_data: data.config_data,
      };
    });
    secciones.sort((x, y) => (x.order_index ?? 0) - (y.order_index ?? 0));
    return { content: [{ type: "text", text: JSON.stringify({ ok: true, secciones }, null, 2) }] };
  }

  if (name === "admin_obtener_portada") {
    const snap = await db.collection("portada_config").doc("main").get();
    if (!snap.exists)
      return {
        content: [
          { type: "text", text: JSON.stringify({ ok: false, error: "Portada no configurada" }) },
        ],
      };
    return {
      content: [{ type: "text", text: JSON.stringify({ ok: true, config: snap.data() }, null, 2) }],
    };
  }

  if (name === "admin_listar_imagenes_tigris") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              ok: true,
              imagenes: [],
              nota: "Usa /api/images del backend Vite para listar imágenes de Tigris",
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  if (name === "admin_obtener_config_global") {
    const snap = await db.collection("site_config").doc("main").get();
    if (!snap.exists)
      return {
        content: [
          { type: "text", text: JSON.stringify({ ok: false, error: "Config no encontrada" }) },
        ],
      };
    return {
      content: [{ type: "text", text: JSON.stringify({ ok: true, config: snap.data() }, null, 2) }],
    };
  }

  if (name === "admin_obtener_metrica_producto") {
    const snap = await db.collection("metricas").doc(String(a.id)).get();
    if (!snap.exists)
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, id: a.id, vistas: 0, clicks: 0, favoritos: 0 }),
          },
        ],
      };
    const d = snap.data() as Record<string, unknown>;
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            ok: true,
            id: a.id,
            vistas: Number(d.vistas ?? 0),
            clicks: Number(d.clicks ?? 0),
            favoritos: Number(d.favoritos ?? 0),
          }),
        },
      ],
    };
  }

  if (name === "admin_listar_top_productos") {
    const metrica = String(a.metrica ?? "vistas");
    const snap = await db.collection("metricas").get();
    const filas = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        vistas: Number(data.vistas ?? 0),
        clicks: Number(data.clicks ?? 0),
        favoritos: Number(data.favoritos ?? 0),
      };
    });
    filas.sort(
      (x, y) =>
        Number(y[metrica as keyof typeof x] ?? 0) - Number(x[metrica as keyof typeof x] ?? 0),
    );
    const limite = a.limite ? Number(a.limite) : 10;
    const top = filas.slice(0, limite);
    const enriquecido = await Promise.all(
      top.map(async (f) => {
        const pSnap = await db.collection("productos").doc(f.id).get();
        const nombre = pSnap.exists ? ((pSnap.data() as { nombre?: string }).nombre ?? f.id) : f.id;
        return { ...f, nombre };
      }),
    );
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ ok: true, metrica, productos: enriquecido }, null, 2),
        },
      ],
    };
  }

  if (name === "admin_resumen_tienda") {
    const pSnap = await db.collection("productos").where("activo", "==", true).get();
    const mSnap = await db.collection("metricas").get();
    let vistas = 0,
      clicks = 0,
      favoritos = 0;
    mSnap.docs.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      vistas += Number(data.vistas ?? 0);
      clicks += Number(data.clicks ?? 0);
      favoritos += Number(data.favoritos ?? 0);
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            ok: true,
            productos_activos: pSnap.size,
            vistas_totales: vistas,
            clicks_totales: clicks,
            favoritos_totales: favoritos,
          }),
        },
      ],
    };
  }

  // Escritura (requiere admin)
  if (name === "admin_crear_producto") {
    const resultado = await crearProducto(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_editar_producto") {
    const resultado = await editarProducto(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_eliminar_producto") {
    const resultado = await eliminarProducto(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_editar_portada") {
    const resultado = await editarPortada(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_editar_seccion") {
    const resultado = await editarSeccion(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_editar_site_config") {
    const resultado = await editarSiteConfig(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_crear_seccion") {
    const resultado = await crearSeccion(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_eliminar_seccion") {
    const resultado = await eliminarSeccion(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_registrar_venta") {
    const resultado = await registrarVenta(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_agregar_stock") {
    const resultado = await agregarStock(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_obtener_metricas_completas") {
    const resultado = await obtenerMetricasCompletas(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_listar_top_ventas") {
    const resultado = await listarTopVentas(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_metricas_por_categoria") {
    const resultado = await metricasPorCategoria(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_contar_favoritos_producto") {
    const resultado = await contarFavoritosProducto(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_contar_carrito_producto") {
    const resultado = await contarCarritoProducto(a);
    return { content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }] };
  }
  if (name === "admin_leer_metricas_usuario") {
    await requerirAdmin(a.uid as string | undefined);
    const uid = String(a.uid);
    const productoId = a.productoId ? String(a.productoId) : undefined;
    const snap = await db.collection("usuarios").doc(uid).collection("metricas").get();
    const metricas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const filtrado = productoId
      ? metricas.filter((m) => m.productoId === productoId)
      : metricas;
    return {
      content: [{
        type: "text",
        text: JSON.stringify({ ok: true, uid, productoId, metricas: filtrado, total: filtrado.length }, null, 2),
      }],
    };
  }
  if (name === "admin_leer_todas_las_metricas_usuarios") {
    await requerirAdmin(a.uid as string | undefined);
    const usuariosSnap = await db.collection("usuarios").get();
    const usuariosConMetricas = [];
    for (const uDoc of usuariosSnap.docs) {
      const uId = uDoc.id;
      const perfilSnap = await db.collection("perfiles").doc(uId).get();
      const perfilData = perfilSnap.exists ? perfilSnap.data() : {};
      const mSnap = await db.collection("usuarios").doc(uId).collection("metricas").get();
      const metricas = mSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (metricas.length > 0) {
        usuariosConMetricas.push({
          uid: uId,
          email: String(perfilData.email ?? ""),
          nombre: String(perfilData.nombre ?? ""),
          metricas,
          totalMetricas: metricas.length,
        });
      }
    }
    usuariosConMetricas.sort((a, b) => b.totalMetricas - a.totalMetricas);
    return {
      content: [{
        type: "text",
        text: JSON.stringify({ ok: true, usuarios: usuariosConMetricas, totalUsuarios: usuariosConMetricas.length }, null, 2),
      }],
    };
  }

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ ok: false, error: `Herramienta desconocida: ${name}` }),
      },
    ],
  };
});

// ===== Escritura (requiere admin) =====

async function crearProducto(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const nombre = String(args.nombre);
  const slug = slugify(nombre);
  const id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const producto: ProductoFirestore = {
    id,
    slug,
    nombre,
    categoria: String(args.categoria ?? "rosarios"),
    precio: Number(args.precio ?? 0),
    material: String(args.material ?? ""),
    descripcion: String(args.descripcion ?? ""),
    imagen: String(args.imagen ?? ""),
    imagenes: args.imagenes ? (args.imagenes as string[]) : [],
    imagen_fit: "contain",
    stock: Number(args.stock ?? 0),
    materialGrupo: String(args.materialGrupo ?? "otro"),
    ocasion: args.ocasion ? (args.ocasion as string[]) : ["devocion"],
    nuevo: !!args.nuevo,
    favorito: !!args.favorito,
    destacado: !!args.destacado,
    esEjemplo: false,
    activo: true,
    actualizadoEn: FieldValue.serverTimestamp(),
  };
  await db.collection("productos").doc(id).set(producto);
  return { ok: true, id, slug, nombre };
}

async function editarProducto(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const id = String(args.id);
  const snap = await db.collection("productos").doc(id).get();
  if (!snap.exists) return { ok: false, error: "Producto no encontrado" };
  const actualizar: Record<string, unknown> = {
    ...args,
    actualizadoEn: FieldValue.serverTimestamp(),
  };
  delete actualizar.uid;
  delete actualizar.id;
  await db.collection("productos").doc(id).update(actualizar);
  return { ok: true, id };
}

async function eliminarProducto(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const id = String(args.id);
  await db.collection("productos").doc(id).update({ activo: false });
  return { ok: true, id };
}

async function editarPortada(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  await db
    .collection("portada_config")
    .doc("main")
    .set(
      {
        ...(args.datos as Record<string, unknown>),
        actualizadoEn: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  return { ok: true };
}

async function editarSeccion(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const id = String(args.id);
  await db.collection("page_sections").doc(id).set(
    {
      config_data: args.config_data,
      actualizadoEn: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  return { ok: true, id };
}

async function editarSiteConfig(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const id = String(args.id ?? "main");
  await db.collection("site_config").doc(id).set(
    {
      config_data: args.config_data,
      actualizadoEn: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  return { ok: true, id };
}

async function crearSeccion(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const component_name = String(args.component_name);
  const id = `sec-${slugify(component_name)}-${Date.now().toString(36)}`;
  await db
    .collection("page_sections")
    .doc(id)
    .set({
      component_name,
      config_data: args.config_data ?? {},
      order_index: Number(args.order_index ?? 0),
      is_active: args.is_active !== false,
      creadoEn: FieldValue.serverTimestamp(),
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  return { ok: true, id };
}

async function eliminarSeccion(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const id = String(args.id);
  await db.collection("page_sections").doc(id).delete();
  return { ok: true, id };
}

async function registrarVenta(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const cantidad = Number(args.cantidad);
  const productoId = String(args.productoId);
  const productoNombre = String(args.productoNombre);
  const productoCategoria = String(args.productoCategoria);
  const medioPago = String(args.medioPago);
  const fecha = String(args.fecha);
  const hora = String(args.hora);

  // Leer el precio del producto desde la base de datos (USD fijo).
  const productoSnap = await db.collection("productos").doc(productoId).get();
  if (!productoSnap.exists) {
    return { ok: false, error: "Producto no encontrado" };
  }
  const precioUnitario = Number(
    (productoSnap.data() as Record<string, unknown>).precio ?? 0,
  );
  const precioTotal = precioUnitario * cantidad;

  const ventaId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  await db
    .collection("ventas")
    .doc(ventaId)
    .set({
      productoId,
      productoNombre,
      productoCategoria,
      cantidad,
      precioUnitario,
      precioTotal,
      medioPago,
      fecha,
      hora,
      creadoEn: FieldValue.serverTimestamp(),
    });

  // Reducir stock
  const productoRef = db.collection("productos").doc(productoId);
  const productoSnap = await productoRef.get();
  if (productoSnap.exists) {
    const stockActual = Number((productoSnap.data() as Record<string, unknown>).stock ?? 0);
    await productoRef.update({
      stock: Math.max(0, stockActual - cantidad),
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  }

  // Actualizar métricas
  const metricaRef = db.collection("metricas").doc(productoId);
  const metricaSnap = await metricaRef.get();
  if (!metricaSnap.exists) {
    await metricaRef.set({
      vistas: 0,
      clicks: 0,
      favoritos: 0,
      enCarrito: 0,
      ventas: cantidad,
      ingresosTotales: precioTotal,
      stock: Math.max(
        0,
        Number((productoSnap.data() as Record<string, unknown>).stock ?? 0) - cantidad,
      ),
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  } else {
    await metricaRef.update({
      ventas: FieldValue.increment(cantidad),
      ingresosTotales: FieldValue.increment(precioTotal),
      stock: Math.max(
        0,
        Number((productoSnap.data() as Record<string, unknown>).stock ?? 0) - cantidad,
      ),
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  }

  return { ok: true, id: ventaId };
}

async function agregarStock(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const productoId = String(args.productoId);
  const cantidad = Number(args.cantidad);

  const productoRef = db.collection("productos").doc(productoId);
  const productoSnap = await productoRef.get();
  if (!productoSnap.exists) {
    return { ok: false, error: "Producto no encontrado" };
  }

  const stockActual = Number((productoSnap.data() as Record<string, unknown>).stock ?? 0);
  const nuevoStock = Math.max(0, stockActual + cantidad);

  await productoRef.update({
    stock: nuevoStock,
    actualizadoEn: FieldValue.serverTimestamp(),
  });

  const metricaRef = db.collection("metricas").doc(productoId);
  const metricaSnap = await metricaRef.get();
  if (!metricaSnap.exists) {
    await metricaRef.set({
      vistas: 0,
      clicks: 0,
      favoritos: 0,
      enCarrito: 0,
      ventas: 0,
      ingresosTotales: 0,
      stock: nuevoStock,
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  } else {
    await metricaRef.update({
      stock: nuevoStock,
      actualizadoEn: FieldValue.serverTimestamp(),
    });
  }

  return { ok: true, stock: nuevoStock };
}

async function obtenerMetricasCompletas(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const productoId = String(args.productoId);
  const metricaSnap = await db.collection("metricas").doc(productoId).get();
  const productoSnap = await db.collection("productos").doc(productoId).get();

  const m = metricaSnap.exists ? (metricaSnap.data() as Record<string, unknown>) : {};
  const p = productoSnap.exists ? (productoSnap.data() as Record<string, unknown>) : {};

  return {
    productoId,
    nombre: String(p.nombre ?? ""),
    categoria: String(p.categoria ?? ""),
    stock: Number(p.stock ?? m.stock ?? 0),
    vistas: Number(m.vistas ?? 0),
    clicks: Number(m.clicks ?? 0),
    favoritos: Number(m.favoritos ?? 0),
    enCarrito: Number(m.enCarrito ?? 0),
    ventas: Number(m.ventas ?? 0),
    ingresosTotales: Number(m.ingresosTotales ?? 0),
    actualizadoEn: m.actualizadoEn,
  };
}

async function listarTopVentas(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const limite = Number(args.limite ?? 10);
  const metricaSnap = await db.collection("metricas").get();
  const filas = metricaSnap.docs
    .map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        ventas: Number(data.ventas ?? 0),
        ingresosTotales: Number(data.ingresosTotales ?? 0),
        clicks: Number(data.clicks ?? 0),
        vistas: Number(data.vistas ?? 0),
      };
    })
    .sort((x, y) => y.ventas - x.ventas)
    .slice(0, limite);

  const enriquecido = await Promise.all(
    filas.map(async (f) => {
      const pSnap = await db.collection("productos").doc(f.id).get();
      const p = pSnap.exists ? (pSnap.data() as Record<string, unknown>) : {};
      return {
        ...f,
        nombre: String(p.nombre ?? f.id),
        categoria: String(p.categoria ?? ""),
      };
    }),
  );

  return { ok: true, productos: enriquecido };
}

async function metricasPorCategoria(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const productosSnap = await db.collection("productos").get();
  const metricasSnap = await db.collection("metricas").get();

  const metricasMap: Record<string, Record<string, unknown>> = {};
  metricasSnap.docs.forEach((d) => {
    metricasMap[d.id] = d.data() as Record<string, unknown>;
  });

  const porCategoria: Record<
    string,
    {
      ventas: number;
      ingresos: number;
      clicks: number;
      vistas: number;
      stock: number;
    }
  > = {};
  productosSnap.docs.forEach((d) => {
    const data = d.data() as Record<string, unknown>;
    const cat = String(data.categoria ?? "otro");
    const m = metricasMap[d.id] ?? {};
    if (!porCategoria[cat]) {
      porCategoria[cat] = { ventas: 0, ingresos: 0, clicks: 0, vistas: 0, stock: 0 };
    }
    porCategoria[cat].ventas += Number(m.ventas ?? 0);
    porCategoria[cat].ingresos += Number(m.ingresosTotales ?? 0);
    porCategoria[cat].clicks += Number(m.clicks ?? 0);
    porCategoria[cat].vistas += Number(m.vistas ?? 0);
    porCategoria[cat].stock += Number(data.stock ?? m.stock ?? 0);
  });

  return { ok: true, categorias: porCategoria };
}

async function contarFavoritosProducto(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const productoId = String(args.productoId);
  let total = 0;
  try {
    const usuariosSnap = await db.collection("perfiles").get();
    for (const uDoc of usuariosSnap.docs) {
      const favSnap = await db
        .collection("favoritos")
        .doc(uDoc.id)
        .collection("items")
        .doc(productoId)
        .get();
      if (favSnap.exists) total += 1;
    }
  } catch {
    // Ignorar errores de lectura de perfiles
  }
  return { ok: true, productoId, total };
}

async function contarCarritoProducto(args: Record<string, unknown>): Promise<unknown> {
  await requerirAdmin(args.uid as string | undefined);
  const productoId = String(args.productoId);
  let total = 0;
  try {
    const usuariosSnap = await db.collection("perfiles").get();
    for (const uDoc of usuariosSnap.docs) {
      const carritoSnap = await db
        .collection("carrito")
        .doc(uDoc.id)
        .collection("items")
        .doc(productoId)
        .get();
      if (carritoSnap.exists) {
        const datos = carritoSnap.data() as Record<string, unknown> | undefined;
        total += Number(datos?.cantidad ?? 1);
      }
    }
  } catch {
    // Ignorar errores de lectura de perfiles
  }
  return { ok: true, productoId, total };
}

// ===== Transporte =====

async function main() {
  const modo = process.env.MCP_TRANSPORTE || "stdio";
  if (modo === "http") {
    const { createServer } = await import("http");
    const { StreamableHTTPServerTransport } =
      await import("@modelcontextprotocol/sdk/server/streamableHttp.js");
    const puerto = Number(process.env.MCP_PUERTO || 3001);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    await server.connect(transport);

    const httpServer = createServer(async (req, res) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "POST, GET, DELETE, OPTIONS");
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Accept, Mcp-Session-Id, x-admin-uid",
      );
      if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
      }

      const url = new URL(req.url || "/", `http://localhost:${puerto}`);
      if (url.pathname === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, service: "epikas-admin-mcp" }));
        return;
      }

      if (url.pathname === "/mcp" || url.pathname === "/") {
        await transport.handleRequest(req, res);
        return;
      }

      res.writeHead(404);
      res.end("Ruta no encontrada");
    });
    httpServer.listen(puerto, () => {
      console.error(`MCP HTTP escuchando en http://localhost:${puerto}/mcp`);
    });
  } else {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("MCP stdio conectado");
  }
}

main().catch((e) => {
  console.error("Error iniciando MCP:", e);
  process.exit(1);
});
