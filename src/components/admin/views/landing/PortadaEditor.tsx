import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconoSubir } from "../../../../components/icons";
import {
  usePortadaConfig,
  EVENTO_CONFIG_PORTADA,
  type PortadaConfig,
} from "../../../../hooks/usePortadaConfig";
import { guardarConfig, leerConfig } from "../../../../lib/firestore/config";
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
import { AdminImageUpload } from "../../components/AdminImageUpload";
import { AdminPreview } from "../../components/AdminPreview";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

/**
 * Editor de la portada / hero de la página principal.
 * Edita portada_config/main en Firestore y muestra preview de cómo queda en la web.
 */
export default function PortadaEditor({ onAviso }: { onAviso: (texto: string) => void }) {
  const navigate = useNavigate();
  const { config, loading, updateField, defaults } = usePortadaConfig();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const recargar = () => {
      void (async () => {
        const remoto = await leerConfig<Record<string, unknown>>("portada_config");
        if (remoto) onAviso("Portada actualizada desde otra sesión");
      })();
    };
    window.addEventListener(EVENTO_CONFIG_PORTADA, recargar);
    return () => window.removeEventListener(EVENTO_CONFIG_PORTADA, recargar);
  }, [onAviso]);

  const actualizarCampo = useCallback(
    async (campo: keyof PortadaConfig, valor: string | null) => {
      setError(null);
      try {
        await updateField(campo, valor);
        onAviso("Portada guardada");
      } catch {
        setError("No se pudo guardar el cambio");
      }
    },
    [updateField, onAviso],
  );

  const guardarTodo = useCallback(async () => {
    setGuardando(true);
    setError(null);
    try {
      await guardarConfig("portada_config", { ...config });
      window.dispatchEvent(new Event(EVENTO_CONFIG_PORTADA));
      onAviso("Portada publicada");
    } catch {
      setError("No se pudo publicar la portada");
    } finally {
      setGuardando(false);
    }
  }, [config, onAviso]);

  if (loading) {
    return (
      <AdminContent>
        <p className="text-sm text-slate-500">Cargando configuración de portada…</p>
      </AdminContent>
    );
  }

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Portada / Hero"
        descripcion="Edita el título, escritura, badges e imagen de fondo de la página principal."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Landing" />
        <AdminSeccionTitulo
          titulo="Textos de la portada"
          descripcion="Cada cambio se guarda automáticamente en Firestore y se refleja en la web pública."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Imagen de fondo (banner)"
            descripcion="URL o ruta de la imagen que se muestra detrás del título de la portada."
          />
          <AdminCardBody>
            <AdminImageUpload
              urlActual={config.banner_url || undefined}
              onSubida={(url) => void actualizarCampo("banner_url", url)}
              ayuda="Máximo 5 MB. JPG, PNG o WebP."
            />
            <AdminCardFooter>
              <AdminButtonSecundario
                onClick={() => void actualizarCampo("banner_url", defaults.banner_url)}
                className="text-[10px] px-4 py-2"
              >
                Restaurar por defecto
              </AdminButtonSecundario>
            </AdminCardFooter>
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Título · línea 1"
            descripcion="Primera línea del gran titular de la portada."
          />
          <AdminCardBody>
            <AdminInput
              label="Título línea 1"
              value={config.titulo_linea1}
              onChange={(e) => void actualizarCampo("titulo_linea1", e.target.value)}
              error={error?.includes("título") ? error : undefined}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader titulo="Título · línea 2" descripcion="Segunda línea del titular." />
          <AdminCardBody>
            <AdminInput
              label="Título línea 2"
              value={config.titulo_linea2}
              onChange={(e) => void actualizarCampo("titulo_linea2", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Palabra destacada"
            descripcion="Se muestra en cursiva junto al título."
          />
          <AdminCardBody>
            <AdminInput
              label="Palabra destacada"
              value={config.titulo_joya}
              onChange={(e) => void actualizarCampo("titulo_joya", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Subtítulo"
            descripcion="Texto de apoyo debajo del título principal."
          />
          <AdminCardBody>
            <AdminTextarea
              label="Subtítulo"
              value={config.subtitulo}
              onChange={(e) => void actualizarCampo("subtitulo", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Escritura sagrada"
            descripcion="Cita bíblica que se muestra en la portada."
          />
          <AdminCardBody>
            <AdminTextarea
              label="Escritura"
              value={config.escritura}
              onChange={(e) => void actualizarCampo("escritura", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Referencia bíblica"
            descripcion="Ejemplo: «— 1 Corintios 16, 14»."
          />
          <AdminCardBody>
            <AdminInput
              label="Referencia"
              value={config.referencia}
              onChange={(e) => void actualizarCampo("referencia", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Texto del taller"
            descripcion="Frase corta debajo de la escritura."
          />
          <AdminCardBody>
            <AdminInput
              label="Taller"
              value={config.taller_texto}
              onChange={(e) => void actualizarCampo("taller_texto", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Etiqueta superior"
            descripcion="Badge que se muestra arriba del título."
          />
          <AdminCardBody>
            <AdminInput
              label="Badge 1"
              value={config.badge1}
              onChange={(e) => void actualizarCampo("badge1", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="Etiqueta secundaria"
            descripcion="Badge que se muestra junto al badge 1."
          />
          <AdminCardBody>
            <AdminInput
              label="Badge 2"
              value={config.badge2}
              onChange={(e) => void actualizarCampo("badge2", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>
      </div>

      <AdminPreview etiqueta="Cómo se ve en la portada pública">
        <div className="flex flex-col items-start gap-2 rounded-xl border border-e2e8f0 bg-slate-50 p-6 max-w-md">
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800">
            {config.badge1}
          </span>
          <div className="flex items-baseline gap-1">
            <h1 className="text-3xl font-display font-bold text-slate-900 leading-tight">
              {config.titulo_linea1}
              <br />
              {config.titulo_linea2}
            </h1>
            <span className="text-xl font-serif italic text-blue-900">{config.titulo_joya}</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{config.subtitulo}</p>
          <p className="mt-1 text-[11px] italic text-slate-500">
            {config.escritura} {config.referencia}
          </p>
        </div>
      </AdminPreview>

      <AdminCardFooter>
        <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
          {error && <p className="text-[11px] font-medium text-red-600 sm:self-start">{error}</p>}
          <AdminButtonSecundario
            onClick={() => void navigate("/admin/landing")}
            className="text-[10px] px-4 py-2"
          >
            Volver a Landing
          </AdminButtonSecundario>
          <AdminButton disabled={guardando} onClick={guardarTodo} className="text-[10px] px-4 py-2">
            {guardando ? "Publicando…" : "Publicar portada"}
          </AdminButton>
        </div>
      </AdminCardFooter>
    </AdminContent>
  );
}
