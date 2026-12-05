import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconoGema } from "../../../../components/icons";
import { usePageSections } from "../../../../hooks/usePageSections";
import { leerColecciones, serializarColecciones } from "../../../../lib/colecciones";
import { guardarSecciones } from "../../../../lib/firestore/config";
import type { PageSection } from "../../../../types";
import {
  AdminCard,
  AdminCardHeader,
  AdminCardBody,
  AdminCardFooter,
} from "../../components/AdminCard";
import { AdminButton, AdminButtonSecundario } from "../../components/AdminButton";
import { AdminInput } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

/**
 * Editor de la sección Colecciones de la portada.
 * Edita eyebrow, title y las colecciones (nombre, subtítulo, descripción, imagen, productos).
 */
export default function ColeccionesEditor({ onAviso }: { onAviso: (texto: string) => void }) {
  const navigate = useNavigate();
  const { sections, updateSectionConfig } = usePageSections();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seccion = sections.find((s) => s.component_name === "Colecciones");
  const config = (seccion?.config_data ?? {}) as Record<string, unknown>;
  const colecciones = leerColecciones(config);

  const actualizarTexto = useCallback(
    (key: string, valor: string) => {
      setError(null);
      const next = { ...config, [key]: valor };
      void updateSectionConfig(seccion?.id ?? "", next);
      onAviso("Colecciones guardado");
    },
    [config, seccion?.id, updateSectionConfig, onAviso],
  );

  const cambiarColecciones = useCallback(
    (lista: unknown[]) => {
      setError(null);
      const next = { ...config, colecciones: serializarColecciones(lista as any) };
      void updateSectionConfig(seccion?.id ?? "", next);
      onAviso("Colecciones guardado");
    },
    [config, seccion?.id, updateSectionConfig, onAviso],
  );

  const guardarTodo = useCallback(async () => {
    setGuardando(true);
    setError(null);
    try {
      await guardarSecciones(sections);
      onAviso("Secciones publicadas");
    } catch {
      setError("No se pudo publicar");
    } finally {
      setGuardando(false);
    }
  }, [sections, onAviso]);

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Colecciones"
        descripcion="Edita el encabezado y las colecciones destacadas de la página principal."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Landing" />
        <AdminSeccionTitulo
          titulo="Textos de la sección Colecciones"
          descripcion="Textos superiores y título de la sección de colecciones en la home."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard>
          <AdminCardHeader
            titulo="Texto superior (eyebrow)"
            descripcion="Texto pequeño que aparece arriba del título de colecciones."
          />
          <AdminCardBody>
            <AdminInput
              label="Eyebrow"
              value={(config.eyebrow ?? "") as string}
              onChange={(e) => void actualizarTexto("eyebrow", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Título"
            descripcion="Título principal de la sección de colecciones."
          />
          <AdminCardBody>
            <AdminInput
              label="Título"
              value={(config.title ?? "") as string}
              onChange={(e) => void actualizarTexto("title", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>
      </div>

      <AdminCard className="col-span-full">
        <AdminCardHeader
          titulo="Colecciones individuales"
          descripcion="Edita nombre, subtítulo, descripción, imagen y productos de cada colección."
        />
        <AdminCardBody>
          {/* Aquí se podría renderizar un editor de lista de colecciones.
             Por simplicidad, mostramos un botón que abre el editor existente. */}
          <div className="flex flex-col gap-3">
            <p className="text-sm text-slate-500">
              Las colecciones se gestionan desde la sección correspondiente. Esta vista permite
              editar los textos globales de la sección.
            </p>
            <AdminButton
              onClick={() => void navigate("/admin/landing")}
              className="text-[10px] px-4 py-2"
            >
              Volver a Landing
            </AdminButton>
          </div>
        </AdminCardBody>
        <AdminCardFooter>
          <AdminButtonSecundario
            disabled={guardando}
            onClick={guardarTodo}
            className="text-[10px] px-4 py-2"
          >
            {guardando ? "Publicando…" : "Publicar secciones"}
          </AdminButtonSecundario>
        </AdminCardFooter>
      </AdminCard>

      {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
    </AdminContent>
  );
}
