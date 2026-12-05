import { Link, useNavigate } from "react-router-dom";
import {
  IconoDestello,
  IconoGema,
  IconoCorazon,
  IconoBendicion,
  IconoOrdenar,
} from "../../../../components/icons";
import { AdminCard, AdminCardHeader, AdminCardBody } from "../../components/AdminCard";
import { AdminButton } from "../../components/AdminButton";
import {
  AdminSection,
  AdminDominioEtiqueta,
  AdminSeccionTitulo,
} from "../../components/AdminSection";
import { AdminContent, AdminVistaEncabezado } from "../../layout/AdminContent";

/**
 * Vista de resumen del dominio Landing.
 * Muestra tarjetas de acceso rápido a cada editor de sección de la portada.
 */
export default function LandingIndex({ onAviso }: { onAviso: (texto: string) => void }) {
  const navigate = useNavigate();

  const tarjetas = [
    {
      id: "portada",
      label: "Portada / Hero",
      descripcion: "Título, escritura, badges e imagen de fondo del inicio.",
      icono: IconoDestello,
      path: "/admin/landing/portada",
    },
    {
      id: "colecciones",
      label: "Colecciones",
      descripcion: "Categorías destacadas de la página principal.",
      icono: IconoGema,
      path: "/admin/landing/colecciones",
    },
    {
      id: "nosotros",
      label: "Nosotros",
      descripcion: "Promesa de la marca, cita bíblica y valores.",
      icono: IconoCorazon,
      path: "/admin/landing/nosotros",
    },
    {
      id: "sacramentos",
      label: "Sacramentos",
      descripcion: "Encargos personalizados y formulario de contacto.",
      icono: IconoBendicion,
      path: "/admin/landing/sacramentos",
    },
    {
      id: "orden",
      label: "Orden de secciones",
      descripcion: "Visibilidad y orden en que aparecen en la home.",
      icono: IconoOrdenar,
      path: "/admin/landing/orden",
    },
  ];

  return (
    <AdminContent>
      <AdminVistaEncabezado
        titulo="Landing page"
        descripcion="Edita las secciones de la página principal: portada, colecciones, nosotros, sacramentos y su orden."
      />

      <AdminSection>
        <AdminDominioEtiqueta dominio="Landing" />
        <AdminSeccionTitulo
          titulo="Secciones de la portada"
          descripcion="Selecciona una sección para editar sus textos e imagen. Los cambios se publican al instante."
        />
      </AdminSection>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tarjetas.map((t) => (
          <AdminCard key={t.id} className="hover:border-blue-900/50 cursor-pointer group">
            <AdminCardHeader titulo={t.label} descripcion={t.descripcion} />
            <AdminCardBody>
              <div className="flex items-center justify-between">
                <t.icono className="h-6 w-6 text-blue-900 group-hover:text-blue-800 transition-colors" />
                <AdminButton
                  onClick={() => void navigate(t.path)}
                  className="text-[10px] px-4 py-2"
                >
                  Abrir
                </AdminButton>
              </div>
            </AdminCardBody>
          </AdminCard>
        ))}
      </div>
    </AdminContent>
  );
}
