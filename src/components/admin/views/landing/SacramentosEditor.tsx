import { useCallback, useEffect, useState } from "react";
import { IconoBendicion } from "../../../../components/icons";
import { usePageSections } from "../../../../hooks/usePageSections";
import { guardarSecciones } from "../../../../lib/firestore/config";
import type { PageSection } from "../../../../types";
import { AdminCard, AdminCardHeader, AdminCardBody } from "../../components/AdminCard";
import { AdminInput, AdminTextarea } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

const DEFAULT_ID = "sec-sacramentos";

/**
 * Editor de la sección Sacramentos de la portada.
 * Edita eyebrow, título y descripción del servicio de encargos personalizados.
 */
export default function SacramentosEditor({ onAviso }: { onAviso: (texto: string) => void }) {
  const { sections, updateSectionConfig } = usePageSections();
  const [error, setError] = useState<string | null>(null);

  const seccion = sections.find((s) => s.component_name === "Sacramentos");
  const [draft, setDraft] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (seccion?.config_data) {
      setDraft(seccion.config_data as Record<string, unknown>);
    }
  }, [seccion]);

  const actualizarCampo = useCallback(
    (key: string, valor: string) => {
      setError(null);
      setDraft((prev) => {
        const next = { ...prev, [key]: valor };
        if (seccion) {
          void updateSectionConfig(seccion.id, next);
        } else {
          const nuevaSeccion: PageSection = {
            id: DEFAULT_ID,
            component_name: "Sacramentos",
            is_active: true,
            order_index: 3,
            config_data: next,
          };
          void guardarSecciones([...sections, nuevaSeccion]);
        }
        return next;
      });
      onAviso("Sacramentos guardado");
    },
    [seccion, sections, updateSectionConfig, onAviso],
  );

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Sacramentos"
        descripcion="Edita el servicio de encargos personalizados (sacramentos, celebraciones, motivos devocionales)."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Landing" />
        <AdminSeccionTitulo
          titulo="Textos de la sección Sacramentos"
          descripcion="Textos del formulario de encargo a medida en la home."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard>
          <AdminCardHeader
            titulo="Texto superior (eyebrow)"
            descripcion="Texto pequeño arriba del título de Sacramentos."
          />
          <AdminCardBody>
            <AdminInput
              label="Eyebrow"
              value={(draft.eyebrow ?? "") as string}
              onChange={(e) => void actualizarCampo("eyebrow", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Título"
            descripcion="Título principal de la sección Sacramentos."
          />
          <AdminCardBody>
            <AdminInput
              label="Título"
              value={(draft.title ?? "") as string}
              onChange={(e) => void actualizarCampo("title", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader titulo="Palabra destacada" descripcion="Palabra resaltada del título." />
          <AdminCardBody>
            <AdminInput
              label="Palabra destacada"
              value={(draft.title_highlight ?? "") as string}
              onChange={(e) => void actualizarCampo("title_highlight", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Descripción"
            descripcion="Texto explicativo del servicio de encargos."
          />
          <AdminCardBody>
            <AdminTextarea
              label="Descripción"
              value={(draft.description ?? "") as string}
              onChange={(e) => void actualizarCampo("description", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>
      </div>

      <div className="flex items-center gap-2 text-sm text-slate-500">
        <IconoBendicion className="h-4 w-4" />
        <span>
          El formulario de sacramentos abre WhatsApp con los datos del encargo. No se guarda en base
          de datos.
        </span>
      </div>

      {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
    </AdminContent>
  );
}
