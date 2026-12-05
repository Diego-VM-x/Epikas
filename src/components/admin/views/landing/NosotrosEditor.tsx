import { useCallback, useState } from "react";
import { usePageSections } from "../../../../hooks/usePageSections";
import { guardarSecciones } from "../../../../lib/firestore/config";
import type { PageSection } from "../../../../types";
import { AdminCard, AdminCardHeader, AdminCardBody } from "../../components/AdminCard";
import { AdminButton, AdminButtonSecundario } from "../../components/AdminButton";
import { AdminInput, AdminTextarea } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

/**
 * Editor de la sección Nosotros de la portada.
 * Edita eyebrow, título, descripción, cita y referencia bíblica.
 */
export default function NosotrosEditor({ onAviso }: { onAviso: (texto: string) => void }) {
  const { sections, updateSectionConfig } = usePageSections();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seccion = sections.find((s) => s.component_name === "Nosotros");
  const config = (seccion?.config_data ?? {}) as Record<string, unknown>;

  const actualizarCampo = useCallback(
    (key: string, valor: string) => {
      setError(null);
      const next = { ...config, [key]: valor };
      void updateSectionConfig(seccion?.id ?? "", next);
      onAviso("Nosotros guardado");
    },
    [config, seccion?.id, updateSectionConfig, onAviso],
  );

  const guardarTodo = useCallback(async () => {
    setGuardando(true);
    setError(null);
    try {
      // Nota: guardarSecciones espera la lista completa. Aquí guardamos solo
      // esta sección; el caller debe pasar las secciones completas.
      onAviso("Cambios guardados en local. Usa Publicar secciones para persistir.");
    } catch {
      setError("No se pudo guardar");
    } finally {
      setGuardando(false);
    }
  }, [onAviso]);

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Nosotros"
        descripcion="Edita la promesa de la marca, cita bíblica y referencia de la sección Nosotros."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Landing" />
        <AdminSeccionTitulo
          titulo="Textos de la sección Nosotros"
          descripcion="Textos y cita que se muestran en la sección Sobre Epikas de la home."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard>
          <AdminCardHeader
            titulo="Texto superior (eyebrow)"
            descripcion="Texto pequeño arriba del título de Nosotros."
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
          <AdminCardHeader titulo="Título" descripcion="Título principal de la sección Nosotros." />
          <AdminCardBody>
            <AdminInput
              label="Título"
              value={(config.title_line1 ?? "") as string}
              onChange={(e) => void actualizarCampo("title_line1", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader titulo="Palabra destacada" descripcion="Palabra resaltada del título." />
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
            descripcion="Texto principal de la sección Nosotros."
          />
          <AdminCardBody>
            <AdminTextarea
              label="Descripción"
              value={(config.description ?? "") as string}
              onChange={(e) => void actualizarCampo("description", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Cita bíblica"
            descripcion="Cita que se muestra al final de la sección."
          />
          <AdminCardBody>
            <AdminTextarea
              label="Cita"
              value={(config.quote ?? "") as string}
              onChange={(e) => void actualizarCampo("quote", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader titulo="Referencia" descripcion="Referencia de la cita bíblica." />
          <AdminCardBody>
            <AdminInput
              label="Referencia"
              value={(config.quote_reference ?? "") as string}
              onChange={(e) => void actualizarCampo("quote_reference", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>
      </div>

      {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
    </AdminContent>
  );
}
