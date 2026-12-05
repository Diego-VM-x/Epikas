import type { ReactNode } from "react";
import type { PageSection, SectionComponentName, Categoria, Producto } from "../types";
import Portada from "./Portada";
import Colecciones from "./Colecciones";
import Destacados from "./Destacados";
import Sacramentos from "./Sacramentos";
import Nosotros from "./Nosotros";

interface DynamicPageProps {
  sections: PageSection[];
  onExplorar: () => void;
  esAdmin: boolean;
  productos: Producto[];
  categoria: Categoria | "todos";
  onCategoria: (c: Categoria | "todos") => void;
  busqueda: string;
  onBusqueda: (b: string) => void;
  onVer: (p: Producto) => void;
  onEditar: (p: Producto) => void;
  onEliminar: (id: string) => void;
  favoritos: string[];
  onToggleFavorito: (id: string) => void;
  esFavorito: (id: string) => boolean;
  irA: (id: string) => void;
  onVerCatalogo: (categoria?: Categoria | "todos") => void;
}

function renderSection(
  name: SectionComponentName,
  props: DynamicPageProps,
  section: PageSection,
): ReactNode {
  const config = section.config_data;
  switch (name) {
    case "Portada":
      return (
        <Portada
          onExplorar={props.onExplorar}
          esAdmin={props.esAdmin}
          productos={props.productos}
        />
      );
    case "Colecciones":
      return (
        <Colecciones
          onCategoria={(c) => {
            props.onCategoria(c);
            props.onVerCatalogo(c);
          }}
          irA={props.irA}
          productos={props.productos}
          onVerProducto={props.onVer}
          config_data={config}
        />
      );
    case "Catalogo":
      return <Destacados productos={props.productos} onVerCatalogo={() => props.onVerCatalogo()} />;
    case "Sacramentos":
      return <Sacramentos config_data={config} />;
    case "Nosotros":
      return <Nosotros config_data={config} />;
    default:
      return null;
  }
}

export default function EpikasDynamicPage(props: DynamicPageProps) {
  const vistas = new Set<SectionComponentName>();
  const sorted = [...props.sections]
    .filter((s) => s.is_active)
    .sort((a, b) => a.order_index - b.order_index)
    .filter((s) => {
      if (vistas.has(s.component_name)) return false;
      vistas.add(s.component_name);
      return true;
    });

  // Cada sección ya anima sus propios bloques con Reveal. Envolver aquí cada
  // sección creaba reveals anidados (opacity compuesta y transiciones duplicadas).
  return (
    <>
      {sorted.map((section) => (
        <section key={section.id}>{renderSection(section.component_name, props, section)}</section>
      ))}
    </>
  );
}
