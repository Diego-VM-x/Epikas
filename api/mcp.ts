import type { IncomingMessage, ServerResponse } from "node:http";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { DeleteObjectCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import type { DocumentSnapshot, Query } from "firebase-admin/firestore";
import { cuentaDesde, credencialesCrudas } from "./_credenciales.js";

function getDb(): FirebaseFirestore.Firestore {
  const apps = getApps();
  if (apps.length > 0) return getFirestore(apps[0]);
  const serviceAccount = credencialesCrudas();
  if (!serviceAccount) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT_JSON");
  const parsed = cuentaDesde(serviceAccount) as Parameters<typeof cert>[0];
  initializeApp({ credential: cert(parsed) });
  return getFirestore();
}

function getS3(): { s3: S3Client; bucket: string; publicBase: string } {
  const endpoint = process.env.TIGRIS_ENDPOINT || "https://fly.storage.tigris.dev";
  const bucket = process.env.TIGRIS_BUCKET;
  const accessKeyId = process.env.TIGRIS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.TIGRIS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  if (!bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Falta configuración de Tigris (TIGRIS_BUCKET / credenciales)");
  }
  const publicBase = process.env.TIGRIS_PUBLIC_URL || `https://${bucket}.t3.storage.dev`;
  const s3 = new S3Client({
    region: "auto",
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });
  return { s3, bucket, publicBase: publicBase.replace(/\/$/, "") };
}

const ADMIN_UID = process.env.MCP_ADMIN_UID;

async function requerirAdmin(db: FirebaseFirestore.Firestore, maybeUid?: string): Promise<string> {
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

function productoDeDoc(doc: DocumentSnapshot) {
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

function crearServidorMCP(): Server {
  const db = getDb();
  const server = new Server(
    {
      name: "epikas-admin-mcp",
      version: "1.0.0",
      icons: [
        {
          src: "https://epikas.vercel.app/admin-logo.png",
          mimeType: "image/png",
        },
      ],
    },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: "listar_productos",
        description:
          "Lista los productos del catálogo de Epikas con filtros opcionales por categoría, estado activo o búsqueda de texto.",
        inputSchema: {
          type: "object",
          properties: {
            categoria: { type: "string", description: "Filtrar por categoría" },
            soloActivos: {
              type: "boolean",
              description: "Si true, devuelve solo activos",
            },
            limite: { type: "number", description: "Máximo de resultados (default 50)" },
            q: { type: "string", description: "Buscar por nombre, slug, material o categoría" },
          },
        },
      },
      {
        name: "obtener_producto",
        description: "Obtiene el detalle completo de un producto por su ID o slug.",
        inputSchema: {
          type: "object",
          properties: {
            idOSlug: { type: "string", description: "ID del documento o slug" },
          },
          required: ["idOSlug"],
        },
      },
      {
        name: "listar_secciones",
        description:
          "Lista todas las secciones configurables de la landing (hero, footer, categorias, contacto, etc.).",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "metricas_catalogo",
        description:
          "Devuelve resumen de métricas del catálogo: total productos, sin stock, bajo stock, destacados y categorías. Úsalo para obtener un panorama general de la tienda sin filtrar por producto específico.",
        inputSchema: { type: "object", properties: {} },
      },
      {
        name: "listar_pedidos",
        description:
          "Lista los pedidos registrados en Firestore, opcionalmente filtrados por estado.",
        inputSchema: {
          type: "object",
          properties: {
            estado: { type: "string" },
            limite: { type: "number" },
          },
        },
      },
      {
        name: "crear_producto",
        description: "Crea un nuevo producto en Firestore. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID admin (opcional si hay MCP_ADMIN_UID)" },
            nombre: { type: "string" },
            categoria: {
              type: "string",
              enum: [
                "rosarios",
                "pulseras",
                "collares",
                "aretes",
                "anillos",
                "sets",
                "dijes",
                "decenarios",
                "cadenas",
              ],
            },
            precio: { type: "number" },
            material: { type: "string" },
            descripcion: { type: "string" },
            imagen: { type: "string", description: "URL de la imagen principal (opcional)" },
            imagenes: { type: "array", items: { type: "string" } },
            imagen_fit: { type: "string", enum: ["contain", "cover"] },
            stock: { type: "number" },
            destacado: { type: "boolean" },
            nuevo: { type: "boolean" },
            favorito: { type: "boolean" },
            activo: { type: "boolean" },
          },
          required: ["nombre", "categoria", "precio", "material", "descripcion"],
        },
      },
      {
        name: "editar_producto",
        description: "Actualiza campos de un producto existente por ID.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            id: { type: "string" },
            cambios: { type: "object", description: "Campos a actualizar" },
          },
          required: ["id", "cambios"],
        },
      },
      {
        name: "eliminar_producto",
        description: "Elimina un producto por ID.",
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
        name: "editar_seccion",
        description:
          "Actualiza el config_data de una sección de la landing (hero, footer, categorias, etc.).",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            id: { type: "string" },
            config_data: { type: "object" },
          },
          required: ["id", "config_data"],
        },
      },
      {
        name: "listar_imagenes",
        description: "Lista las imágenes almacenadas en Tigris (galería del catálogo).",
        inputSchema: {
          type: "object",
          properties: {
            prefijo: {
              type: "string",
              description: "Prefijo opcional (default: catalogo/)",
            },
            limite: { type: "number", description: "Máximo de resultados (default 50)" },
          },
        },
      },
      {
        name: "eliminar_imagen",
        description:
          "Elimina una imagen de Tigris por su clave (key). Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            key: {
              type: "string",
              description: "Clave completa en Tigris (ej. catalogo/productos/foto.webp)",
            },
          },
          required: ["key"],
        },
      },
      {
        name: "subir_producto_con_foto",
        description:
          "Crea un producto en Firestore con su imagen ya subida a Tigris (URL pública). Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID admin (opcional si hay MCP_ADMIN_UID)" },
            nombre: { type: "string" },
            categoria: {
              type: "string",
              enum: [
                "rosarios",
                "pulseras",
                "collares",
                "aretes",
                "anillos",
                "sets",
                "dijes",
                "decenarios",
                "cadenas",
              ],
            },
            precio: { type: "number" },
            material: { type: "string" },
            descripcion: { type: "string" },
            imagen: {
              type: "string",
              description: "URL pública de la imagen ya subida a Tigris (opcional)",
            },
            imagenes: { type: "array", items: { type: "string" } },
            stock: { type: "number" },
            destacado: { type: "boolean" },
            nuevo: { type: "boolean" },
            favorito: { type: "boolean" },
            activo: { type: "boolean" },
          },
          required: ["nombre", "categoria", "precio", "material", "descripcion"],
        },
      },
      {
        name: "editar_site_config",
        description:
          "Actualiza la configuración global del sitio (colores, fuentes, WhatsApp, etc.) en site_config. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            id: {
              type: "string",
              description: "ID del documento de configuración (default: main)",
            },
            config_data: { type: "object" },
          },
          required: ["config_data"],
        },
      },
      {
        name: "editar_portada",
        description:
          "Actualiza la configuración de portada en portada_config/main. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            config_data: { type: "object" },
          },
          required: ["config_data"],
        },
      },
      {
        name: "crear_seccion",
        description:
          "Crea una nueva sección de la landing (hero, categorías, contacto, etc.) en page_sections. Requiere autenticación admin.",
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
        name: "eliminar_seccion",
        description: "Elimina una sección de la landing por su ID. Requiere autenticación admin.",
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
        name: "registrar_venta",
        description:
          "Registra una venta de un producto con cantidad, fecha, hora y medio de pago. El precio unitario y el total se calculan automáticamente desde el precio del producto en la base de datos (USD). Reduce el stock automáticamente. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID admin (opcional si hay MCP_ADMIN_UID)" },
            productoId: { type: "string", description: "ID del producto" },
            productoNombre: { type: "string", description: "Nombre del producto" },
            productoCategoria: { type: "string", description: "Categoría del producto" },
            cantidad: { type: "number", description: "Cantidad vendida" },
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
            "medioPago",
            "fecha",
            "hora",
          ],
        },
      },
      {
        name: "agregar_stock",
        description:
          "Aumenta o disminuye el stock de un producto (cantidad positiva para sumar, negativa para restar). Requiere autenticación admin.",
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
        name: "obtener_metricas_completas",
        description:
          "Devuelve métricas completas de un producto específico: vistas, clicks, favoritos, en carrito, ventas, ingresos totales y stock. Úsalo cuando el usuario pregunte por el desempeño de un producto en particular o necesite ver sus estadísticas individuales. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: {
              type: "string",
              description: "ID del producto del cual obtener métricas",
            },
          },
          required: ["productoId"],
        },
      },
      {
        name: "listar_top_ventas",
        description:
          "Lista los productos más vendidos ordenados por cantidad de ventas (descendente). Úsalo para saber qué productos son los más populares o para generar reportes de ventas. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            limite: { type: "number", description: "Máximo de resultados a devolver (default 10)" },
          },
        },
      },
      {
        name: "metricas_por_categoria",
        description:
          "Devuelve métricas agregadas por categoría de producto: ventas, ingresos totales, clicks, vistas y stock. Úsalo para comparar el desempeño entre categorías (rosarios, collares, pulseras, etc.). Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
      {
        name: "limpiar_metricas_huerfanas",
        description:
          "Borra las métricas de productos que ya no existen en la colección productos. Úsala después de eliminar productos para no dejar documentos huérfanos en métricas. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID admin (opcional si hay MCP_ADMIN_UID)" },
          },
        },
      },
      {
        name: "contar_favoritos_producto",
        description:
          "Cuenta cuántos usuarios tienen un producto específico en favoritos (agregado global de todos los usuarios). Úsalo para medir el interés o deseo de compra de un producto. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: { type: "string", description: "ID del producto a consultar" },
          },
          required: ["productoId"],
        },
      },
      {
        name: "contar_carrito_producto",
        description:
          "Cuenta cuántos usuarios tienen un producto específico en su carrito de compras (agregado global). Úsalo para medir la intención de compra inmediata de un producto. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            productoId: { type: "string", description: "ID del producto a consultar" },
          },
          required: ["productoId"],
        },
      },
      {
        name: "leer_todas_las_metricas",
        description:
          "Lee todas las métricas de productos almacenadas (vistas, clicks, favoritos, en carrito, ventas, ingresos, stock). Úsala para obtener un panorama completo de todos los productos con métricas registradas. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
      {
        name: "leer_metricas_usuario",
        description:
          "Lee las métricas de un usuario específico para un producto: vistas, clicks, favoritos, en carrito, ventas e ingresos. Úsalo para ver el comportamiento de un cliente en particular. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string", description: "UID del usuario del cual obtener métricas" },
            productoId: {
              type: "string",
              description:
                "ID del producto (opcional, si no se especifica devuelve todas sus métricas)",
            },
          },
          required: ["uid"],
        },
      },
      {
        name: "leer_todas_las_metricas_usuarios",
        description:
          "Lee todas las métricas de todos los usuarios: vistas, clicks, favoritos, en carrito, ventas e ingresos por usuario y producto. Úsala para obtener un panorama completo del comportamiento de compra de todos los clientes. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
          },
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const { name, arguments: args = {} } = req.params;
    const input = args as Record<string, unknown>;

    function requerido(campo: string, valor: unknown): asserts valor {
      if (
        valor === undefined ||
        valor === null ||
        (typeof valor === "string" && valor.trim() === "")
      ) {
        throw new Error(`Falta el argumento obligatorio: ${campo}`);
      }
    }

    try {
      let resultado: unknown;
      switch (name) {
        case "listar_productos": {
          const limite = Number(input.limite ?? 50);
          let q: Query = db.collection("productos");
          if (input.categoria) q = q.where("categoria", "==", String(input.categoria));
          const snap = await q.limit(limite * 3).get();
          let lista = snap.docs.map(productoDeDoc);
          if (input.soloActivos) lista = lista.filter((p) => p.activo !== false);
          if (input.q) {
            const termino = String(input.q).toLowerCase();
            lista = lista.filter(
              (p) =>
                p.nombre.toLowerCase().includes(termino) ||
                (p.slug ?? "").includes(termino) ||
                p.material.toLowerCase().includes(termino) ||
                p.categoria.toLowerCase().includes(termino),
            );
          }
          resultado = lista.slice(0, limite);
          break;
        }
        case "obtener_producto": {
          requerido("idOSlug", input.idOSlug);
          const idOSlug = String(input.idOSlug);
          const doc = await db.collection("productos").doc(idOSlug).get();
          if (doc.exists) {
            resultado = productoDeDoc(doc);
          } else {
            const q = await db.collection("productos").where("slug", "==", idOSlug).limit(1).get();
            resultado = q.empty ? null : productoDeDoc(q.docs[0]);
          }
          break;
        }
        case "listar_secciones": {
          const snap = await db.collection("page_sections").get();
          resultado = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          break;
        }
        case "metricas_catalogo": {
          const snap = await db.collection("productos").get();
          const productos = snap.docs.map(productoDeDoc);
          const porCategoria: Record<string, number> = {};
          for (const p of productos) {
            porCategoria[p.categoria] = (porCategoria[p.categoria] || 0) + 1;
          }
          resultado = {
            total: productos.length,
            activos: productos.filter((p) => p.activo !== false).length,
            sinStock: productos.filter((p) => p.stock === 0).length,
            bajoStock: productos.filter((p) => p.stock > 0 && p.stock <= 3).length,
            destacados: productos.filter((p) => p.destacado).length,
            porCategoria,
          };
          break;
        }
        case "listar_pedidos": {
          const limite = Number(input.limite ?? 30);
          let q: Query = db.collection("pedidos");
          if (input.estado) q = q.where("estado", "==", String(input.estado));
          const snap = await q.limit(limite).get();
          resultado = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          break;
        }
        case "crear_producto": {
          await requerirAdmin(db, input.uid as string | undefined);
          const slug = slugify(String(input.nombre));
          const imagenPrincipal = String(input.imagen ?? "");
          const data: Record<string, unknown> = {
            nombre: String(input.nombre),
            slug,
            categoria: String(input.categoria),
            precio: Number(input.precio),
            material: String(input.material),
            descripcion: String(input.descripcion),
            imagen: imagenPrincipal,
            imagenes: Array.isArray(input.imagenes)
              ? input.imagenes
              : imagenPrincipal
                ? [imagenPrincipal]
                : [],
            imagen_fit: input.imagen_fit === "cover" ? "cover" : "contain",
            stock: Number(input.stock ?? 5),
            destacado: !!input.destacado,
            nuevo: !!input.nuevo,
            favorito: !!input.favorito,
            activo: input.activo !== false,
            creadoEn: FieldValue.serverTimestamp(),
            actualizadoEn: FieldValue.serverTimestamp(),
          };
          const ref = await db.collection("productos").add(data);
          resultado = { id: ref.id, slug };
          break;
        }
        case "editar_producto": {
          await requerirAdmin(db, input.uid as string | undefined);
          const id = String(input.id);
          const cambios = { ...(input.cambios as Record<string, unknown>) };
          delete cambios.id;
          cambios.actualizadoEn = FieldValue.serverTimestamp();
          await db.collection("productos").doc(id).update(cambios);
          resultado = { ok: true, id };
          break;
        }
        case "eliminar_producto": {
          await requerirAdmin(db, input.uid as string | undefined);
          const id = String(input.id);
          const batch = db.batch();
          batch.delete(db.collection("productos").doc(id));
          batch.delete(db.collection("metricas").doc(id));
          await batch.commit();
          resultado = { ok: true, id };
          break;
        }
        case "editar_seccion": {
          await requerirAdmin(db, input.uid as string | undefined);
          const id = String(input.id);
          await db.collection("page_sections").doc(id).set(
            {
              config_data: input.config_data,
              actualizadoEn: FieldValue.serverTimestamp(),
            },
            { merge: true },
          );
          resultado = { ok: true, id };
          break;
        }
        case "listar_imagenes": {
          const { s3, bucket, publicBase } = getS3();
          const prefijo = String(input.prefijo ?? "catalogo/");
          const limite = Number(input.limite ?? 50);
          const resp = await s3.send(
            new ListObjectsV2Command({
              Bucket: bucket,
              Prefix: prefijo,
              MaxKeys: limite,
            }),
          );
          resultado = (resp.Contents ?? []).map((obj) => ({
            key: obj.Key,
            url: `/api/image?key=${encodeURIComponent(obj.Key ?? "")}`,
            publicUrl: `${publicBase}/${obj.Key}`,
            size: obj.Size,
            lastModified: obj.LastModified,
          }));
          break;
        }
        case "eliminar_imagen": {
          await requerirAdmin(db, input.uid as string | undefined);
          const { s3, bucket } = getS3();
          const key = String(input.key);
          if (!key.startsWith("catalogo/") || key.includes("..")) {
            throw new Error("Clave de imagen inválida");
          }
          await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
          resultado = { ok: true, key };
          break;
        }
        case "subir_producto_con_foto": {
          await requerirAdmin(db, input.uid as string | undefined);
          const nombre = String(input.nombre);
          const slug = slugify(nombre);
          const imagenPrincipal = String(input.imagen ?? "");
          const data: Record<string, unknown> = {
            nombre,
            slug,
            categoria: String(input.categoria),
            precio: Number(input.precio ?? 0),
            material: String(input.material),
            descripcion: String(input.descripcion),
            imagen: imagenPrincipal,
            imagenes: Array.isArray(input.imagenes)
              ? input.imagenes.filter((x): x is string => typeof x === "string")
              : imagenPrincipal
                ? [imagenPrincipal]
                : [],
            stock: Number(input.stock ?? 5),
            destacado: !!input.destacado,
            nuevo: !!input.nuevo,
            favorito: !!input.favorito,
            activo: input.activo !== false,
            creadoEn: FieldValue.serverTimestamp(),
            actualizadoEn: FieldValue.serverTimestamp(),
          };
          const ref = await db.collection("productos").add(data);
          resultado = { ok: true, id: ref.id, slug, nombre };
          break;
        }
        case "editar_site_config": {
          await requerirAdmin(db, input.uid as string | undefined);
          const id = String(input.id ?? "main");
          await db
            .collection("site_config")
            .doc(id)
            .set(
              {
                ...(input.config_data as Record<string, unknown>),
                actualizadoEn: FieldValue.serverTimestamp(),
              },
              { merge: true },
            );
          resultado = { ok: true, id };
          break;
        }
        case "editar_portada": {
          await requerirAdmin(db, input.uid as string | undefined);
          await db
            .collection("portada_config")
            .doc("main")
            .set(
              {
                ...(input.config_data as Record<string, unknown>),
                actualizadoEn: FieldValue.serverTimestamp(),
              },
              { merge: true },
            );
          resultado = { ok: true };
          break;
        }
        case "crear_seccion": {
          await requerirAdmin(db, input.uid as string | undefined);
          const component_name = String(input.component_name);
          const id = `sec-${slugify(component_name)}-${Date.now().toString(36)}`;
          await db
            .collection("page_sections")
            .doc(id)
            .set({
              component_name,
              config_data: input.config_data ?? {},
              order_index: Number(input.order_index ?? 0),
              is_active: input.is_active !== false,
              creadoEn: FieldValue.serverTimestamp(),
              actualizadoEn: FieldValue.serverTimestamp(),
            });
          resultado = { ok: true, id };
          break;
        }
        case "eliminar_seccion": {
          await requerirAdmin(db, input.uid as string | undefined);
          const id = String(input.id);
          await db.collection("page_sections").doc(id).delete();
          resultado = { ok: true, id };
          break;
        }
        case "registrar_venta": {
          await requerirAdmin(db, input.uid as string | undefined);
          const cantidad = Number(input.cantidad);
          const productoId = String(input.productoId);
          const productoNombre = String(input.productoNombre);
          const productoCategoria = String(input.productoCategoria);
          const medioPago = String(input.medioPago);
          const fecha = String(input.fecha);
          const hora = String(input.hora);

          // Leer el precio del producto desde la base de datos (USD fijo).
          const productoSnapVenta = await db.collection("productos").doc(productoId).get();
          if (!productoSnapVenta.exists) {
            throw new Error("Producto no encontrado");
          }
          const precioUnitario = Number(
            (productoSnapVenta.data() as Record<string, unknown>).precio ?? 0,
          );
          const precioTotal = precioUnitario * cantidad;

          const ventaId = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

          await db.collection("ventas").doc(ventaId).set({
            productoId,
            productoNombre,
            productoCategoria,
            cantidad,
            precioUnitario,
            precioTotal,
            medioPago,
            fecha,
            hora,
            creadoEn: new Date().toISOString(),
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
              ventas: cantidad,
              ingresosTotales: precioTotal,
              stock: Math.max(
                0,
                Number((productoSnap.data() as Record<string, unknown>).stock ?? 0) - cantidad,
              ),
              actualizadoEn: FieldValue.serverTimestamp(),
            });
          }

          resultado = { ok: true, id: ventaId };
          break;
        }
        case "agregar_stock": {
          await requerirAdmin(db, input.uid as string | undefined);
          const productoId = String(input.productoId);
          const cantidad = Number(input.cantidad);

          const productoRef = db.collection("productos").doc(productoId);
          const productoSnap = await productoRef.get();
          if (!productoSnap.exists) {
            resultado = { ok: false, error: "Producto no encontrado" };
            break;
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

          resultado = { ok: true, stock: nuevoStock };
          break;
        }
        case "obtener_metricas_completas": {
          await requerirAdmin(db, input.uid as string | undefined);
          const productoId = String(input.productoId);
          const metricaSnap = await db.collection("metricas").doc(productoId).get();
          const productoSnap = await db.collection("productos").doc(productoId).get();

          const m = metricaSnap.exists ? (metricaSnap.data() as Record<string, unknown>) : {};
          const p = productoSnap.exists ? (productoSnap.data() as Record<string, unknown>) : {};

          resultado = {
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
          break;
        }
        case "listar_top_ventas": {
          await requerirAdmin(db, input.uid as string | undefined);
          const limite = Number(input.limite ?? 10);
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
            .sort((a, b) => b.ventas - a.ventas)
            .slice(0, limite);

          const enriquecido = await Promise.all(
            filas.map(async (f) => {
              const pSnap = await db.collection("productos").doc(f.id).get();
              const existe = pSnap.exists;
              const p = existe ? (pSnap.data() as Record<string, unknown>) : {};
              return {
                ...f,
                existe,
                nombre: existe ? String(p.nombre ?? "") : null,
                categoria: existe ? String(p.categoria ?? "") : null,
              };
            }),
          );

          resultado = { ok: true, productos: enriquecido };
          break;
        }
        case "limpiar_metricas_huerfanas": {
          await requerirAdmin(db, input.uid as string | undefined);
          const productosSnapLimpieza = await db.collection("productos").get();
          const idsProductos = new Set(productosSnapLimpieza.docs.map((d) => d.id));
          const metricasSnapLimpieza = await db.collection("metricas").get();
          const batch = db.batch();
          let borradas = 0;
          for (const d of metricasSnapLimpieza.docs) {
            if (!idsProductos.has(d.id)) {
              batch.delete(d.ref);
              borradas++;
            }
          }
          if (borradas > 0) {
            await batch.commit();
          }
          resultado = { ok: true, borradas, totalMetricas: metricasSnapLimpieza.size };
          break;
        }
        case "metricas_por_categoria": {
          await requerirAdmin(db, input.uid as string | undefined);
          const productosSnap = await db.collection("productos").get();
          const metricasSnap = await db.collection("metricas").get();

          const metricasMap: Record<string, Record<string, unknown>> = {};
          metricasSnap.docs.forEach((d) => {
            metricasMap[d.id] = d.data() as Record<string, unknown>;
          });

          const porCategoria: Record<
            string,
            { ventas: number; ingresos: number; clicks: number; vistas: number; stock: number }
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

          resultado = { ok: true, categorias: porCategoria };
          break;
        }
        case "contar_favoritos_producto": {
          await requerirAdmin(db, input.uid as string | undefined);
          const productoId = String(input.productoId);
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
          resultado = { ok: true, productoId, total };
          break;
        }
        case "contar_carrito_producto": {
          await requerirAdmin(db, input.uid as string | undefined);
          const productoId = String(input.productoId);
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
          resultado = { ok: true, productoId, total };
          break;
        }
        case "leer_todas_las_metricas": {
          await requerirAdmin(db, input.uid as string | undefined);
          const snap = await db.collection("metricas").get();
          const metricas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          resultado = { ok: true, metricas, total: metricas.length };
          break;
        }
        case "leer_metricas_usuario": {
          await requerirAdmin(db);
          const uid = input.uid ? String(input.uid) : undefined;
          if (!uid) throw new Error("Falta el argumento obligatorio: uid");
          const productoId = input.productoId ? String(input.productoId) : undefined;
          const snap = await db.collection("usuarios").doc(uid).collection("metricas").get();
          const metricas = snap.docs.map(
            (d) => ({ id: d.id, ...d.data() }) as Record<string, unknown>,
          );
          const filtrado = productoId
            ? metricas.filter((m) => String(m.productoId ?? "") === productoId)
            : metricas;
          resultado = { ok: true, uid, productoId, metricas: filtrado, total: filtrado.length };
          break;
        }
        case "leer_todas_las_metricas_usuarios": {
          await requerirAdmin(db, input.uid as string | undefined);
          const usuariosSnap = await db.collection("usuarios").get();
          const usuariosConMetricas = [];
          for (const uDoc of usuariosSnap.docs) {
            const uid = uDoc.id;
            const perfilesSnap = await db.collection("perfiles").doc(uid).get();
            const perfilData = perfilesSnap.exists
              ? (perfilesSnap.data() as Record<string, unknown>)
              : {};
            const metricasSnap = await db
              .collection("usuarios")
              .doc(uid)
              .collection("metricas")
              .get();
            const metricas = metricasSnap.docs.map(
              (d) => ({ id: d.id, ...d.data() }) as Record<string, unknown>,
            );
            if (metricas.length > 0) {
              usuariosConMetricas.push({
                uid,
                email: String(perfilData.email ?? ""),
                nombre: String(perfilData.nombre ?? ""),
                metricas,
                totalMetricas: metricas.length,
              });
            }
          }
          usuariosConMetricas.sort((a, b) => b.totalMetricas - a.totalMetricas);
          resultado = {
            ok: true,
            usuarios: usuariosConMetricas,
            totalUsuarios: usuariosConMetricas.length,
          };
          break;
        }
        default:
          throw new Error(`Herramienta desconocida: ${name}`);
      }
      return {
        content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }],
      };
    } catch (e) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: e instanceof Error ? e.message : "Error desconocido",
          },
        ],
      };
    }
  });

  return server;
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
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

  const server = crearServidorMCP();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
