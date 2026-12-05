import { useCallback, useState } from "react";
import { IconoCaja } from "../../../../components/icons";
import { usePageSections } from "../../../../hooks/usePageSections";
import { guardarSecciones } from "../../../../lib/firestore/config";
import type { PageSection } from "../../../../types";
import {
  AdminCard,
  AdminCardHeader,
  AdminCardBody,
  AdminCardFooter,
} from "../../components/AdminCard";
import { AdminButton, AdminButtonSecundario } from "../../components/AdminButton";
import { AdminInput, AdminTextarea } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

/**
 * Editor de los textos de la sección Catálogo de la landing.
 * Edita eyebrow, title, title_highlight, description y search_placeholder.
 */
export default function TextosCatalogo({ onAviso }: { onAviso: (texto: string) => void }) {
  const { sections, updateSectionConfig } = usePageSections();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seccion = sections.find((s) => s.component_name === "Catalogo");
  const config = (seccion?.config_data ?? {}) as Record<string, unknown>;

  const actualizarCampo = useCallback(
    (key: string, valor: string) => {
      setError(null);
      const next = { ...config, [key]: valor };
      void updateSectionConfig(seccion?.id ?? "", next);
      onAviso("Textos del catálogo guardados");
    },
    [config, seccion?.id, updateSectionConfig, onAviso],
  );

  const guardarTodo = useCallback(async () => {
    setGuardando(true);
    setError(null);
    try {
      onAviso("Cambios guardados en local.");
    } catch {
      setError("No se pudo guardar");
    } finally {
      setGuardando(false);
    }
  }, [onAviso]);

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Textos del catálogo"
        descripcion="Edita el encabezado, título, descripción y placeholder del buscador de la sección Catálogo."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Catálogo" />
        <AdminSeccionTitulo
          titulo="Configuración de la sección Catálogo"
          descripcion="Textos que se muestran en la sección de productos de la página principal."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard>
          <AdminCardHeader
            titulo="Texto superior (eyebrow)"
            descripcion="Texto pequeño arriba del título del catálogo."
          />
          <AdminCardBody>
            <AdminInput
              label="Eyebrow"
              value={(config.eyebrow ?? "") as string}
              onChange={(e) => void actualizarCampo("eyebrow", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader titulo="Título" descripcion="Título principal de la sección Catálogo." />
          <AdminCardBody>
            <AdminInput
              label="Título"
              value={(config.title ?? "") as string}
              onChange={(e) => void actualizarCampo("title", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Palabra destacada"
            descripcion="Palabra resaltada del título del catálogo."
          />
          <AdminCardBody>
            <AdminInput
              label="Palabra destacada"
              value={(config.title_highlight ?? "") as string}
              onChange={(e) => void actualizarCampo("title_highlight", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Descripción"
            descripcion="Texto explicativo debajo del título del catálogo."
          />
          <AdminCardBody>
            <AdminTextarea
              label="Descripción"
              value={(config.description ?? "") as string}
              onChange={(e) => void actualizarCampo("description", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Placeholder del buscador"
            descripcion="Texto que se muestra dentro del input de búsqueda del catálogo."
          />
          <AdminCardBody>
            <AdminInput
              label="Buscador"
              value={(config.search_placeholder ?? "") as string}
              onChange={(e) => void actualizarCampo("search_placeholder", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>
      </div>

      <div className="flex items-center gap-2 text-sm text-slate-500">
        <IconoCaja className="h-4 w-4" />
        <span>
          Estos textos afectan solo la sección Catálogo de la home. El listado completo de productos
          se gestiona en Productos.
        </span>
      </div>

      {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
    </AdminContent>
  );
}
