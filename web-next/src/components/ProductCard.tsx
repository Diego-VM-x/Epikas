import Image from "next/image";
import Link from "next/link";
import type { ProductoWeb } from "../lib/productos";
import { urlImagen } from "../lib/productos";

interface ProductCardProps {
  producto: ProductoWeb;
}

function IconoEtiqueta() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      style={{ width: 14, height: 14 }}
    >
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3.4 13.4a2 2 0 0 1-.6-1.4V4a.6.6 0 0 1 .6-.6h8a2 2 0 0 1 1.4.6l7.8 7.8a2 2 0 0 1 0 2.6Z" />
      <circle cx="7.5" cy="7.5" r="1.4" />
    </svg>
  );
}

function IconoImagen() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      style={{ width: 32, height: 32 }}
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m4 17 5-5 4 4 3-3 4 4" />
    </svg>
  );
}

export default function ProductCard({ producto }: ProductCardProps) {
  const src = urlImagen(producto.imagen ?? "");
  const sinOptimizar = src.startsWith("/api/image") || !src.startsWith("/");
  const agotado = producto.stock <= 0 || !producto.disponible;
  const precio = `Bs. ${producto.precio.toLocaleString("es-VE")}`;
  const href = `/productos/${producto.slug}`;

  return (
    <article
      className="card rounded-lg"
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        padding: 0,
        overflow: "hidden",
      }}
    >
      <Link href={href} aria-label={`Ver detalles de ${producto.nombre}`}>
        {src ? (
          <Image
            src={src}
            alt={producto.nombre}
            width={600}
            height={600}
            unoptimized={sinOptimizar}
            style={{ width: "100%", height: 220, objectFit: "cover", background: "var(--ivory)" }}
          />
        ) : (
          <div
            role="img"
            aria-label="Esta pieza todavía no tiene imagen publicada"
            style={{
              width: "100%",
              height: 220,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--ivory)",
              color: "var(--stone)",
            }}
          >
            <IconoImagen />
          </div>
        )}
      </Link>

      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "1.25rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              padding: "0.25rem 0.5rem",
              borderRadius: "0.5rem",
              background: "rgba(138, 109, 31, 0.12)",
              color: "var(--wine-900)",
              fontSize: "0.8rem",
              fontWeight: 600,
            }}
          >
            <IconoEtiqueta />
            {producto.material || "Material por confirmar"}
          </span>
          {agotado ? (
            <span
              style={{
                padding: "0.25rem 0.5rem",
                borderRadius: "0.5rem",
                background: "rgba(20, 5, 11, 0.06)",
                color: "var(--wine-950)",
                fontSize: "0.8rem",
                fontWeight: 700,
              }}
            >
              Agotado
            </span>
          ) : null}
        </div>

        <h3 style={{ margin: "0.85rem 0 0" }}>
          <Link href={href} style={{ textDecoration: "none" }}>
            {producto.nombre}
          </Link>
        </h3>

        {producto.descripcion ? (
          <p style={{ color: "var(--muted)", fontSize: "0.92rem", margin: "0.6rem 0 0" }}>
            {producto.descripcion}
          </p>
        ) : null}

        <p
          style={{
            margin: "auto 0 0",
            paddingTop: "1rem",
            fontWeight: 700,
            color: "var(--wine-950)",
          }}
        >
          {precio}
        </p>
      </div>
    </article>
  );
}
