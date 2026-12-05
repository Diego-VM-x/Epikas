import { useCallback, useEffect, useState } from "react";
import { IconoCaja } from "../../../../components/icons";
import { guardarConfig, leerConfig } from "../../../../lib/firestore/config";
import { SITE_NAME, WHATSAPP_NUMBER, SITE_URL } from "../../../../lib/config";
import { AdminCard, AdminCardHeader, AdminCardBody } from "../../components/AdminCard";
import { AdminButton, AdminButtonSecundario } from "../../components/AdminButton";
import { AdminInput } from "../../components/AdminInput";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

/**
 * Configuración global de marca y datos de contacto.
 * Se guarda en site_config/main en Firestore.
 */
export default function ConfigGlobal({ onAviso }: { onAviso: (texto: string) => void }) {
  const [config, setConfig] = useState<{
    nombre_sitio: string;
    whatsapp: string;
    descripcion: string;
    url_sitio: string;
  }>({
    nombre_sitio: SITE_NAME,
    whatsapp: WHATSAPP_NUMBER,
    descripcion: "",
    url_sitio: SITE_URL,
  });
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const remoto = await leerConfig<Record<string, unknown>>("site_config");
        if (remoto) {
          setConfig({
            nombre_sitio: String(remoto.nombre_sitio ?? SITE_NAME),
            whatsapp: String(remoto.whatsapp ?? WHATSAPP_NUMBER),
            descripcion: String(remoto.descripcion ?? ""),
            url_sitio: String(remoto.url_sitio ?? SITE_URL),
          });
        }
      } catch {
        // Se mantienen los valores por defecto de lib/config
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const actualizarCampo = useCallback((campo: keyof typeof config, valor: string) => {
    setError(null);
    setConfig((prev) => ({ ...prev, [campo]: valor }));
  }, []);

  const guardarTodo = useCallback(async () => {
    setGuardando(true);
    setError(null);
    try {
      await guardarConfig("site_config", config as Record<string, unknown>);
      onAviso("Configuración global guardada");
    } catch {
      setError("No se pudo guardar la configuración");
    } finally {
      setGuardando(false);
    }
  }, [config, onAviso]);

  if (loading) {
    return (
      <AdminContent>
        <p className="text-sm text-slate-500">Cargando configuración…</p>
      </AdminContent>
    );
  }

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Configuración global"
        descripcion="Datos de marca y contacto que se usan en toda la web (footer, header, WhatsApp)."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Configuración" />
        <AdminSeccionTitulo
          titulo="Datos de marca"
          descripcion="Nombre del sitio, número de WhatsApp y URL base."
        />
      </AdminSection>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard>
          <AdminCardHeader
            titulo="Nombre del sitio"
            descripcion="Nombre que se muestra en el header, footer y metaetiquetas."
          />
          <AdminCardBody>
            <AdminInput
              label="Nombre del sitio"
              value={config.nombre_sitio}
              onChange={(e) => void actualizarCampo("nombre_sitio", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="WhatsApp"
            descripcion="Número de WhatsApp para pedidos y consultas (formato internacional sin +)."
          />
          <AdminCardBody>
            <AdminInput
              label="WhatsApp"
              value={config.whatsapp}
              onChange={(e) => void actualizarCampo("whatsapp", e.target.value)}
              ayuda="Ejemplo: 584245307377"
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard>
          <AdminCardHeader
            titulo="URL del sitio"
            descripcion="URL base usada en metaetiquetas y sitemap."
          />
          <AdminCardBody>
            <AdminInput
              label="URL"
              value={config.url_sitio}
              onChange={(e) => void actualizarCampo("url_sitio", e.target.value)}
              ayuda="Ejemplo: https://epikas.vercel.app"
            />
          </AdminCardBody>
        </AdminCard>

        <AdminCard className="col-span-full sm:col-span-2">
          <AdminCardHeader
            titulo="Descripción del sitio"
            descripcion="Descripción corta para metaetiquetas y redes sociales."
          />
          <AdminCardBody>
            <AdminInput
              label="Descripción"
              value={config.descripcion}
              onChange={(e) => void actualizarCampo("descripcion", e.target.value)}
            />
          </AdminCardBody>
        </AdminCard>
      </div>

      <div className="flex items-center gap-2 text-sm text-slate-500">
        <IconoCaja className="h-4 w-4" />
        <span>
          El rol de administrador y las reglas de Firestore se gestionan desde la consola de
          Firebase, no desde este panel.
        </span>
      </div>

      {error && <p className="mt-3 text-[11px] font-medium text-red-600">{error}</p>}
    </AdminContent>
  );
}
