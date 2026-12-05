import type { IncomingMessage, ServerResponse } from "node:http";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import type { DocumentSnapshot, Query } from "firebase-admin/firestore";

function getDb(): FirebaseFirestore.Firestore {
  const apps = getApps();
  if (apps.length > 0) return getFirestore(apps[0]);
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccount) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT_JSON");
  const parsed = JSON.parse(serviceAccount) as Parameters<typeof cert>[0];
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
          "Devuelve resumen de métricas del catálogo: total productos, sin stock, bajo stock, destacados y categorías.",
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
            imagen: { type: "string", description: "URL de la imagen principal" },
            imagenes: { type: "array", items: { type: "string" } },
            imagen_fit: { type: "string", enum: ["contain", "cover"] },
            stock: { type: "number" },
            destacado: { type: "boolean" },
            nuevo: { type: "boolean" },
            favorito: { type: "boolean" },
            activo: { type: "boolean" },
          },
          required: ["nombre", "categoria", "precio", "material", "descripcion", "imagen"],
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
        name: "subir_imagen",
        description:
          "Sube una imagen a Tigris desde base64 o desde una URL pública (imageUrl) y devuelve su ruta interna (/api/image?key=...) y URL pública. Requiere autenticación admin.",
        inputSchema: {
          type: "object",
          properties: {
            uid: { type: "string" },
            carpeta: {
              type: "string",
              description: "Subcarpeta dentro de catalogo/ (ej. productos, colecciones, portada)",
            },
            nombreArchivo: {
              type: "string",
              description: "Nombre del archivo (ej. rosario-dorado.webp)",
            },
            contenidoBase64: {
              type: "string",
              description: "Contenido de la imagen codificado en base64 (sin prefijo data:)",
            },
            imageUrl: {
              type: "string",
              description:
                "URL pública de la imagen para descargar y subir a Tigris (alternativa a contenidoBase64)",
            },
            contentType: {
              type: "string",
              description: "MIME type (ej. image/webp, image/png, image/jpeg)",
            },
          },
          required: ["nombreArchivo"],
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
            imagen: { type: "string", description: "URL pública de la imagen ya subida a Tigris" },
            imagenes: { type: "array", items: { type: "string" } },
            stock: { type: "number" },
            destacado: { type: "boolean" },
            nuevo: { type: "boolean" },
            favorito: { type: "boolean" },
            activo: { type: "boolean" },
          },
          required: ["nombre", "categoria", "precio", "material", "descripcion", "imagen"],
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
            datos: { type: "object" },
          },
          required: ["datos"],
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
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const { name, arguments: args = {} } = req.params;
    const input = args as Record<string, unknown>;
    try {
      let resultado: unknown;
      switch (name) {
        case "listar_productos": {
          const limite = Number(input.limite ?? 50);
          let q: Query = db.collection("productos");
          if (input.categoria) q = q.where("categoria", "==", String(input.categoria));
          const snap = await q.limit(limite).get();
          let lista = snap.docs.map(productoDeDoc);
          if (input.soloActivos) lista = lista.filter((p) => p.activo !== false);
          resultado = lista;
          break;
        }
        case "obtener_producto": {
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
          const data: Record<string, unknown> = {
            nombre: String(input.nombre),
            slug,
            categoria: String(input.categoria),
            precio: Number(input.precio),
            material: String(input.material),
            descripcion: String(input.descripcion),
            imagen: String(input.imagen),
            imagenes: Array.isArray(input.imagenes) ? input.imagenes : [String(input.imagen)],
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
          await db.collection("productos").doc(id).delete();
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
        case "subir_imagen": {
          await requerirAdmin(db, input.uid as string | undefined);
          const { s3, bucket, publicBase } = getS3();
          const carpeta = String(input.carpeta ?? "general").replace(/[^a-zA-Z0-9_-]/g, "");
          const nombre = String(input.nombreArchivo).replace(/[^a-zA-Z0-9._-]/g, "-");
          const key = `catalogo/${carpeta}/${Date.now()}-${nombre}`;
          let buffer: Buffer;
          let contentType = String(input.contentType ?? "image/webp");
          if (input.imageUrl) {
            const resp = await fetch(String(input.imageUrl));
            if (!resp.ok) throw new Error(`No se pudo descargar la imagen (${resp.status})`);
            buffer = Buffer.from(await resp.arrayBuffer());
            contentType = resp.headers.get("content-type") || contentType;
          } else if (input.contenidoBase64) {
            buffer = Buffer.from(String(input.contenidoBase64), "base64");
          } else {
            throw new Error("Debes enviar contenidoBase64 o imageUrl");
          }
          await s3.send(
            new PutObjectCommand({
              Bucket: bucket,
              Key: key,
              Body: buffer,
              ContentType: contentType,
            }),
          );
          resultado = {
            ok: true,
            key,
            url: `/api/image?key=${encodeURIComponent(key)}`,
            publicUrl: `${publicBase}/${key}`,
          };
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
          const data: Record<string, unknown> = {
            nombre,
            slug,
            categoria: String(input.categoria),
            precio: Number(input.precio ?? 0),
            material: String(input.material),
            descripcion: String(input.descripcion),
            imagen: String(input.imagen),
            imagenes: Array.isArray(input.imagenes)
              ? input.imagenes.filter((x): x is string => typeof x === "string")
              : [String(input.imagen)],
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
          await db.collection("site_config").doc(id).set(
            {
              config_data: input.config_data,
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
                ...(input.datos as Record<string, unknown>),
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
