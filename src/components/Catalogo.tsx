import { useEffect, useMemo, useState } from "react";
import type { Categoria, Producto } from "../types";
import {
  CATEGORIAS,
  MATERIAL_GRUPOS,
  OCASIONES,
  nombreCategoria,
  enlaceWhatsApp,
  type MaterialGrupo,
  type Ocasion,
} from "../types";
import { useCurrency, formatearPrecioMoneda } from "../contexts/CurrencyContext";
import {
  ordenarProductos,
  type Calificaciones,
  type TipoOrden,
  OPCIONES_ORDEN,
} from "../lib/utils";
import { trackEvent } from "../lib/analytics";
import { mensajeObsequio, mensajePedido } from "../lib/whatsappMensajes";
import { cantidadValida, coincideFiltros, estaDisponible } from "../lib/filtros";
import { urlImagenOptimizada, srcSetImagen } from "../lib/galeria";
import { incrementarMetrica, incrementarMetricaUsuario } from "../lib/metricas";
import { listarTodasValoraciones } from "../lib/valoraciones";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import ImagenSegura from "./ImagenSegura";
import PrecioDual from "./PrecioDual";
import Reveal from "./Reveal";
import {
  IconoBorrar,
  IconoBolsa,
  IconoBuscar,
  IconoCorazonFill,
  IconoCorazonOutline,
  IconoEditar,
  IconoOjo,
  IconoRegalo,
  IconoWhatsApp,
} from "./icons";
import { BotonSecundario, EnlacePrincipal, EnlaceWhatsApp } from "./Botones";

/** Texto llano (sin emoji) para consultar disponibilidad real: no inventamos piezas. */
const MENSAJE_DISPONIBILIDAD = "Hola Epikas, ¿qué piezas tienen disponibles?";

const COPIA_PROHIBIDA =
  /\b(bendici[oó]n|bendecid[oa]s?|consagrad[oa]s?|lujo|alta joyer[ií]a|joyer[ií]a fina|oro|plata|piedras preciosas|piedras naturales|metales preciosos)\b/i;

/** El copy configurado en Firestore no puede reintroducir reclamos prohibidos. */
function copiaHonesta(valor: unknown, fallback: string): string {
  return typeof valor === "string" && valor.trim() !== "" && !COPIA_PROHIBIDA.test(valor)
    ? valor
    : fallback;
}

interface CatalogoProps {
  productos: Producto[];
  categoria: Categoria | "todos";
  onCategoria: (c: Categoria | "todos") => void;
  busqueda: string;
  onBusqueda: (b: string) => void;
  onVer: (p: Producto) => void;
  esAdmin: boolean;
  onEditar: (p: Producto) => void;
  onEliminar: (id: string) => void;
  favoritos: string[];
  onToggleFavorito: (id: string) => void;
  esFavorito: (id: string) => boolean;
  config_data?: Record<string, unknown>;
  /** Orden inicial leído de la URL (?orden=precio-asc). */
  ordenInicial?: TipoOrden;
  onOrden?: (orden: TipoOrden) => void;
}

/** Opciones de un filtro desplegable (material, ocasión, orden, calificación). */
interface OpcionFiltro {
  id: string;
  label: string;
}

/**
 * Filtro específico: etiqueta visible + desplegable con borde y chevron propio.
 * La etiqueta visible coincide con el nombre accesible del control.
 */
function FiltroSelect({
  id,
  etiqueta,
  valor,
  onChange,
  opciones,
}: {
  id: string;
  etiqueta: string;
  valor: string;
  onChange: (valor: string) => void;
  opciones: OpcionFiltro[];
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500"
      >
        {etiqueta}
      </label>
      <div className="relative">
        <select
          id={id}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          aria-label={etiqueta}
          className="foco-oro min-h-11 w-full cursor-pointer appearance-none rounded-xl border border-stone-200 bg-marfil-50 py-2.5 pl-3 pr-9 text-xs font-medium text-stone-700 transition-colors hover:border-oro-400 hover:bg-white focus:border-oro-500 focus:ring-1 focus:ring-oro-500"
        >
          {opciones.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-oro-600"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}

export default function Catalogo({
  productos,
  categoria,
  onCategoria,
  busqueda,
  onBusqueda,
  onVer,
  esAdmin,
  onEditar,
  onEliminar,
  // El sufijo favoritos es histórico: el estado real vive en esFavorito/onToggleFavorito.
  favoritos: _favoritos,
  onToggleFavorito,
  esFavorito,
  config_data,
  ordenInicial,
  onOrden,
}: CatalogoProps) {
  const eyebrow = copiaHonesta(config_data?.eyebrow, "— CATÁLOGO ARTESANAL");
  const title = copiaHonesta(config_data?.title, "PIEZAS CON");
  const titleHighlight = copiaHonesta(config_data?.title_highlight, "alma");
  const description = copiaHonesta(
    config_data?.description,
    "Piezas hechas a mano con acero, cuentas y tela.",
  );
  const searchPlaceholder = copiaHonesta(
    config_data?.search_placeholder,
    "Buscar por tipo, material o pieza...",
  );

  const [orden, setOrden] = useState<TipoOrden>(ordenInicial ?? "nuevos");
  const [pagina, setPagina] = useState(1);
  const [materialGrupo, setMaterialGrupo] = useState<MaterialGrupo | "todos">("todos");
  const [ocasion, setOcasion] = useState<Ocasion | "todos">("todos");
  // En móvil los filtros avanzados se colapsan: la primera pantalla del catálogo
  // debe mostrar piezas, no solo controles. En md+ siempre están visibles.
  const [masFiltros, setMasFiltros] = useState(false);
  const [calificaciones, setCalificaciones] = useState<Calificaciones>({});
  const [minCalificacion, setMinCalificacion] = useState("0");
  const { user } = useAuth();
  const uid = user?.uid ?? undefined;

  useEffect(() => {
    setPagina(1);
  }, [categoria, busqueda, materialGrupo, ocasion, minCalificacion, orden]);

  useEffect(() => {
    if (ordenInicial) setOrden(ordenInicial);
  }, [ordenInicial]);

  useEffect(() => {
    let vivo = true;
    listarTodasValoraciones().then((todas) => {
      if (!vivo) return;
      const mapa: Calificaciones = {};
      for (const p of productos) {
        const notas = p.valoraciones ?? [];
        if (notas.length) {
          mapa[p.id] = {
            promedio: notas.reduce((s, v) => s + (Number(v.estrellas) || 0), 0) / notas.length,
            cantidad: notas.length,
          };
        }
      }
      for (const v of todas) {
        if (!v.productoId) continue;
        const actual = mapa[v.productoId] ?? { promedio: 0, cantidad: 0 };
        const total = actual.promedio * actual.cantidad + (Number(v.estrellas) || 0);
        const cantidad = actual.cantidad + 1;
        mapa[v.productoId] = { promedio: total / cantidad, cantidad };
      }
      setCalificaciones(mapa);
    });
    return () => {
      vivo = false;
    };
  }, [productos]);

  const texto = useMemo(() => busqueda.trim().toLowerCase(), [busqueda]);
  const filtrados = useMemo(
    () =>
      productos.filter((p) => {
        const porCategoria = categoria === "todos" || p.categoria === categoria;
        const porTexto =
          texto === "" ||
          `${p.nombre} ${p.material} ${p.descripcion} ${nombreCategoria(p.categoria)}`
            .toLowerCase()
            .includes(texto);
        const porFiltros = coincideFiltros(p, { materialGrupo, ocasion });
        const porCalificacion = (calificaciones[p.id]?.promedio ?? 0) >= Number(minCalificacion);
        return porCategoria && porTexto && porFiltros && porCalificacion;
      }),
    [productos, categoria, texto, materialGrupo, ocasion, calificaciones, minCalificacion],
  );

  const visibles = useMemo(
    () => ordenarProductos(filtrados, orden, calificaciones),
    [filtrados, orden, calificaciones],
  );

  const POR_PAGINA = 12;
  const totalPaginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const fin = inicio + POR_PAGINA;
  const paginados = visibles.slice(inicio, fin);

  const rangoDesde = visibles.length === 0 ? 0 : inicio + 1;
  const rangoHasta = Math.min(fin, visibles.length);

  const paginasNumeradas = useMemo(() => {
    const nums: (number | "...")[] = [];
    if (totalPaginas <= 5) {
      for (let i = 1; i <= totalPaginas; i++) nums.push(i);
    } else {
      nums.push(1);
      if (paginaActual > 3) nums.push("...");
      for (
        let i = Math.max(2, paginaActual - 1);
        i <= Math.min(totalPaginas - 1, paginaActual + 1);
        i++
      ) {
        nums.push(i);
      }
      if (paginaActual < totalPaginas - 2) nums.push("...");
      nums.push(totalPaginas);
    }
    return nums;
  }, [totalPaginas, paginaActual]);

  const filtrosActivos =
    categoria !== "todos" ||
    busqueda.trim() !== "" ||
    materialGrupo !== "todos" ||
    ocasion !== "todos" ||
    minCalificacion !== "0";

  const limpiarFiltros = () => {
    onBusqueda("");
    onCategoria("todos");
    setMaterialGrupo("todos");
    setOcasion("todos");
    setMinCalificacion("0");
  };

  const conteo = (c: Categoria) => productos.filter((p) => p.categoria === c).length;

  const opcionesMaterial: OpcionFiltro[] = [
    { id: "todos", label: "Material: Todos" },
    ...MATERIAL_GRUPOS.map((m) => ({ id: m.id, label: m.label })),
  ];
  const opcionesOcasion: OpcionFiltro[] = [
    { id: "todos", label: "Ocasión: Todos los sacramentos" },
    ...OCASIONES.map((o) => ({ id: o.id, label: o.label })),
  ];
  const opcionesOrden: OpcionFiltro[] = OPCIONES_ORDEN.map((o) => ({ id: o.id, label: o.label }));
  const opcionesCalificacion: OpcionFiltro[] = [
    { id: "0", label: "Calificación: Todas" },
    { id: "5", label: "5 estrellas" },
    { id: "4", label: "4 o más" },
    { id: "3", label: "3 o más" },
  ];

  return (
    <section id="catalogo" className="bg-marfil-50 pb-12 pt-10 sm:pb-16 sm:pt-12">
      <div className="w-full px-4 sm:px-6 lg:px-10">
        {/* Encabezado de sección: más aire arriba para que no se vea apretado */}
        <Reveal className="mx-auto mb-8 max-w-3xl text-center sm:mb-10">
          <span className="mb-3 block text-[11px] font-bold uppercase tracking-[0.3em] text-oro-600 sm:text-xs">
            {eyebrow}
          </span>
          <h2 className="font-display text-3xl font-medium tracking-tight text-stone-900 sm:text-4xl lg:text-5xl">
            {title} <span className="italic-gold font-serif">{titleHighlight}</span>
          </h2>
          <p className="mt-3 text-xs font-light leading-relaxed text-stone-600 sm:text-sm">
            {description}
          </p>
        </Reveal>

        {/* PC: panel de filtros y búsqueda a la IZQUIERDA, productos a la DERECHA.
            Móvil: el mismo panel, arriba, tal como estaba. */}
        <div className="catalogo-layout lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-6 xl:gap-8">
          <div data-testid="columna-filtros" className="min-w-0">
            <aside
              aria-label="Filtros y búsqueda del catálogo"
              data-testid="panel-filtros"
              className="mb-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:mb-0 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:p-5"
            >
              {/* Búsqueda */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12 lg:grid-cols-1">
                <div className="md:col-span-4 lg:col-span-1">
                  <label
                    htmlFor="busqueda-catalogo"
                    className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500"
                  >
                    Buscar
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-stone-400">
                      <IconoBuscar className="h-3.5 w-3.5" />
                    </span>
                    <input
                      id="busqueda-catalogo"
                      type="search"
                      value={busqueda}
                      onChange={(e) => onBusqueda(e.target.value)}
                      placeholder={searchPlaceholder}
                      aria-label="Buscar piezas"
                      className="foco-oro min-h-11 w-full rounded-xl border border-stone-200 bg-marfil-50 py-2.5 pl-9 pr-4 text-xs text-stone-800 placeholder-stone-400 transition-colors hover:border-oro-400 focus:border-oro-500 focus:ring-1 focus:ring-oro-500"
                    />
                  </div>
                </div>

                {/* Móvil: solo búsqueda y categorías; el resto se despliega a demanda. */}
                <button
                  type="button"
                  onClick={() => setMasFiltros((abierto) => !abierto)}
                  aria-expanded={masFiltros}
                  aria-controls="filtros-avanzados"
                  className="foco-oro flex min-h-11 items-center justify-between rounded-xl border border-stone-200 bg-marfil-50 px-3 text-xs font-semibold text-stone-700 md:hidden"
                >
                  Más filtros (material, ocasión, orden)
                  <svg
                    viewBox="0 0 24 24"
                    className={`h-4 w-4 transition-transform ${masFiltros ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>

                {/* Filtros específicos */}
                <div
                  id="filtros-avanzados"
                  className={`grid grid-cols-1 gap-4 overflow-hidden transition-all duration-300 md:col-span-8 md:grid-cols-4 md:gap-3 md:overflow-visible lg:col-span-1 lg:grid-cols-1 lg:gap-4 ${
                    masFiltros
                      ? "max-h-[42rem] opacity-100"
                      : "max-h-0 opacity-0 md:max-h-none md:overflow-visible md:opacity-100"
                  }`}
                >
                  <FiltroSelect
                    id="filtro-material"
                    etiqueta="Material"
                    valor={materialGrupo}
                    onChange={(v) => setMaterialGrupo(v as MaterialGrupo | "todos")}
                    opciones={opcionesMaterial}
                  />
                  <FiltroSelect
                    id="filtro-ocasion"
                    etiqueta="Ocasión"
                    valor={ocasion}
                    onChange={(v) => setOcasion(v as Ocasion | "todos")}
                    opciones={opcionesOcasion}
                  />
                  <FiltroSelect
                    id="filtro-orden"
                    etiqueta="Ordenar"
                    valor={orden}
                    onChange={(v) => {
                      const nuevo = v as TipoOrden;
                      setOrden(nuevo);
                      onOrden?.(nuevo);
                    }}
                    opciones={opcionesOrden}
                  />
                  <FiltroSelect
                    id="filtro-calificacion"
                    etiqueta="Calificación"
                    valor={minCalificacion}
                    onChange={(v) => setMinCalificacion(v)}
                    opciones={opcionesCalificacion}
                  />
                </div>
              </div>

              {/* Categorías */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto whitespace-nowrap text-xs sm:flex-wrap sm:overflow-visible">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-stone-600">
                    Filtrar:
                  </span>
                  <button
                    onClick={() => onCategoria("todos")}
                    aria-pressed={categoria === "todos"}
                    className={`transicion-suave foco-oro min-h-11 shrink-0 rounded-full px-3 py-1 text-xs font-semibold active:scale-95 motion-reduce:active:scale-100 ${
                      categoria === "todos"
                        ? "seleccion-activa bg-vino-900 text-white shadow-sm"
                        : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                    }`}
                  >
                    Todas ({productos.length})
                  </button>
                  {CATEGORIAS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => onCategoria(c.id)}
                      aria-pressed={categoria === c.id}
                      className={`transicion-suave foco-oro min-h-11 shrink-0 rounded-full px-3 py-1 text-xs font-medium active:scale-95 motion-reduce:active:scale-100 ${
                        categoria === c.id
                          ? "seleccion-activa bg-vino-900 text-white shadow-sm"
                          : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      {c.nombre} ({conteo(c.id)})
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>

          {/* Productos (columna derecha en PC) */}
          <div data-testid="columna-productos" className="min-w-0">
            {visibles.length > 0 && (
              <p className="mb-4 text-[11px] font-medium text-stone-500 sm:text-xs">
                Mostrando{" "}
                <strong>
                  {rangoDesde}–{rangoHasta} de {visibles.length} piezas
                </strong>
              </p>
            )}

            {visibles.length === 0 ? (
              <div className="animar-entrada mt-2 flex flex-col items-center rounded-lg border border-dashed border-oro-500/40 bg-white/70 px-6 py-12 text-center sm:mt-6 sm:py-20">
                <IconoBuscar className="h-12 w-12 text-oro-500/50" />
                {filtrosActivos ? (
                  <>
                    <h3 className="mt-5 font-display text-xl font-semibold text-stone-900">
                      No hay piezas con estos filtros
                    </h3>
                    <p className="mt-2 max-w-sm text-sm text-stone-600">
                      Prueba con otra categoría, ocasión o término de búsqueda.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="mt-5 font-display text-xl font-semibold text-stone-900">
                      Todavía no tenemos piezas publicadas
                    </h3>
                    <p className="mt-2 max-w-sm text-sm text-stone-600">
                      Escríbenos por WhatsApp y te mostramos las disponibles
                    </p>
                  </>
                )}
                <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
                  {filtrosActivos ? (
                    <BotonSecundario onClick={limpiarFiltros}>Ver todas</BotonSecundario>
                  ) : (
                    <EnlacePrincipal href="/admin">Añadir piezas desde /admin</EnlacePrincipal>
                  )}
                  <EnlaceWhatsApp
                    href={enlaceWhatsApp(MENSAJE_DISPONIBILIDAD)}
                    ariaLabel="Escríbenos por WhatsApp"
                    title="Escríbenos por WhatsApp"
                  >
                    <IconoWhatsApp className="h-5 w-5 shrink-0" />
                    <span>Escríbenos por WhatsApp</span>
                  </EnlaceWhatsApp>
                </div>
              </div>
            ) : (
              <>
                <div
                  data-testid="catalogo-grid"
                  className="catalogo-productos grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 xl:gap-6"
                >
                  {paginados.map((p, i) => (
                    <Reveal key={p.id} delay={(i % 3) * 100}>
                      <Tarjeta
                        producto={p}
                        calificacion={calificaciones[p.id]}
                        uid={uid}
                        onVer={() => {
                          void incrementarMetrica(p.id, "clicks");
                          if (uid) void incrementarMetricaUsuario(uid, p.id, "clicks");
                          void onVer(p);
                        }}
                        esAdmin={esAdmin}
                        onEditar={() => onEditar(p)}
                        onEliminar={() => onEliminar(p.id)}
                        favorito={esFavorito(p.id)}
                        onToggleFavorito={() => onToggleFavorito(p.id)}
                      />
                    </Reveal>
                  ))}
                </div>

                {/* Pagination */}
                {totalPaginas > 1 && (
                  <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-between sm:gap-0">
                    <p className="text-xs text-stone-500">
                      Mostrando{" "}
                      <strong>
                        {rangoDesde}–{rangoHasta}
                      </strong>{" "}
                      de <strong>{visibles.length}</strong> piezas
                    </p>

                    {/* Mobile: prev / next */}
                    <div className="flex items-center gap-2 sm:hidden">
                      <button
                        onClick={() => setPagina((p) => Math.max(1, p - 1))}
                        disabled={paginaActual <= 1}
                        className={`foco-oro rounded-lg px-3 py-2 text-xs font-semibold transition ${
                          paginaActual <= 1
                            ? "opacity-40 cursor-not-allowed border border-stone-200 text-stone-400"
                            : "border border-stone-200 text-stone-600 hover:border-oro-400"
                        }`}
                      >
                        ← Anterior
                      </button>
                      <span className="text-xs font-medium text-stone-500">
                        {paginaActual} / {totalPaginas}
                      </span>
                      <button
                        onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                        disabled={paginaActual >= totalPaginas}
                        className={`foco-oro rounded-lg px-3 py-2 text-xs font-semibold transition ${
                          paginaActual >= totalPaginas
                            ? "opacity-40 cursor-not-allowed border border-stone-200 text-stone-400"
                            : "border border-stone-200 text-stone-600 hover:border-oro-400"
                        }`}
                      >
                        Siguiente →
                      </button>
                    </div>

                    {/* Desktop: page numbers */}
                    <nav className="hidden items-center gap-1.5 sm:flex">
                      <button
                        onClick={() => setPagina((p) => Math.max(1, p - 1))}
                        disabled={paginaActual <= 1}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold transition ${
                          paginaActual <= 1
                            ? "opacity-40 cursor-not-allowed border border-stone-200 text-stone-400"
                            : "border border-stone-200 text-stone-600 hover:border-oro-400"
                        }`}
                      >
                        ‹
                      </button>
                      {paginasNumeradas.map((n, i) =>
                        n === "..." ? (
                          <span key={`e${i}`} className="px-1 text-sm text-stone-400">
                            …
                          </span>
                        ) : (
                          <button
                            key={n}
                            onClick={() => setPagina(n)}
                            className={`foco-oro flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold transition ${
                              n === paginaActual
                                ? "bg-oro-400 text-vino-950"
                                : "border border-stone-200 text-stone-600 hover:border-oro-400"
                            }`}
                          >
                            {n}
                          </button>
                        ),
                      )}
                      <button
                        onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                        disabled={paginaActual >= totalPaginas}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold transition ${
                          paginaActual >= totalPaginas
                            ? "opacity-40 cursor-not-allowed border border-stone-200 text-stone-400"
                            : "border border-stone-200 text-stone-600 hover:border-oro-400"
                        }`}
                      >
                        ›
                      </button>
                    </nav>
                  </div>
                )}
              </>
            )}

            {/* Assurance Ribbon */}
            <Reveal delay={120}>
              <div className="mt-12 flex flex-col items-center gap-6 rounded-2xl border border-oro-500/30 bg-vino-900 p-6 text-pearl-100 md:flex-row md:justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-oro-400 text-oro-400">
                    <IconoRegalo className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold tracking-wide text-white">
                      ¿Es para un obsequio o sacramento especial?
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-300">
                      Incluimos tarjeta personalizada con el nombre del festejado y su fecha de
                      bautizo o comunión sin costo adicional.
                    </p>
                  </div>
                </div>
                <EnlaceWhatsApp
                  href={enlaceWhatsApp(mensajeObsequio())}
                  ariaLabel="Personalizar obsequio"
                  title="Personalizar obsequio"
                  className="h-12"
                >
                  <IconoRegalo className="h-5 w-5 shrink-0" />
                  <span>Personalizar obsequio</span>
                  <IconoWhatsApp className="h-4 w-4 shrink-0" />
                </EnlaceWhatsApp>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

function Tarjeta({
  producto,
  calificacion,
  uid,
  onVer,
  esAdmin,
  onEditar,
  onEliminar,
  favorito,
  onToggleFavorito,
}: {
  producto: Producto;
  calificacion?: { promedio: number; cantidad: number };
  uid?: string;
  onVer: () => void;
  esAdmin: boolean;
  onEditar: () => void;
  onEliminar: () => void;
  favorito: boolean;
  onToggleFavorito: () => void;
}) {
  const { addItem } = useCart();
  const { moneda, tasa } = useCurrency();
  const [confirmando, setConfirmando] = useState(false);
  const [cantidadSeleccionada, setCantidadSeleccionada] = useState(1);

  useEffect(() => {
    if (!confirmando) return;
    const t = setTimeout(() => setConfirmando(false), 3000);
    return () => clearTimeout(t);
  }, [confirmando]);

  const agotado = !estaDisponible(producto);
  const cantidad = cantidadValida(cantidadSeleccionada, producto.stock);

  return (
    <article className="transicion-suave group flex h-full flex-row sm:flex-col overflow-hidden rounded-lg border border-oro-400/30 bg-[#1F1018] shadow-[0_14px_38px_rgba(20,5,11,0.35)] hover:-translate-y-1 hover:border-oro-400/60 hover:shadow-[0_22px_50px_rgba(20,5,11,0.5)] motion-reduce:transform-none">
      {/* Imagen: cuadrado, a sangre, sin marco de arco ni borde pesado. */}
      <div
        className="relative w-32 shrink-0 sm:aspect-square sm:w-full cursor-pointer overflow-hidden bg-vino-950"
        onClick={onVer}
      >
        <ImagenSegura
          src={urlImagenOptimizada(producto.imagenes?.[0] ?? producto.imagen, 600)}
          srcSet={srcSetImagen(producto.imagenes?.[0] ?? producto.imagen)}
          sizes="(max-width: 640px) 100vw, 50vw"
          alt={producto.nombre}
          loading="lazy"
          decoding="async"
          width={600}
          height={600}
          className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
        />
        {/* Sombras interiores sutiles únicamente: nunca un marco decorativo. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-vino-950/55 via-vino-950/5 to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_28px_rgba(20,5,11,0.55)]"
        />

        {/* Insignias doradas */}
        {producto.destacado && (
          <span className="absolute left-3 top-3 rounded-full border border-oro-400/50 bg-vino-950/80 px-2 py-1 text-xs font-bold uppercase tracking-wide text-oro-300 backdrop-blur-sm">
            Destacada
          </span>
        )}
        {(producto.esEjemplo || producto.nuevo) && (
          <span className="absolute right-3 top-3 rounded-full bg-oro-400 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-vino-950 shadow">
            {producto.esEjemplo ? "Ejemplo" : "Nuevo"}
          </span>
        )}
        {agotado && (
          <span className="absolute bottom-3 right-3 rounded-full bg-vino-950/90 px-2 py-1 text-xs font-bold uppercase tracking-wide text-oro-300 backdrop-blur-sm">
            Agotado
          </span>
        )}
        <span className="absolute bottom-3 left-3 rounded bg-vino-950/75 px-2 py-1 text-xs font-medium uppercase tracking-wide text-oro-300 backdrop-blur-sm">
          {nombreCategoria(producto.categoria)}
        </span>

        {/* Favorito */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorito();
          }}
          aria-label={favorito ? "Quitar de favoritos" : "Agregar a favoritos"}
          title={favorito ? "Quitar de favoritos" : "Agregar a favoritos"}
          className={`transicion-suave foco-oro absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full shadow-lg active:scale-95 motion-reduce:active:scale-100 sm:right-3 sm:top-14 sm:h-11 sm:w-11 ${
            favorito
              ? "bg-oro-400 text-vino-950"
              : "bg-vino-950/80 text-oro-300 backdrop-blur-sm hover:bg-oro-400 hover:text-vino-950"
          }`}
        >
          {favorito ? (
            <IconoCorazonFill className="h-4 w-4" />
          ) : (
            <IconoCorazonOutline className="h-4 w-4" />
          )}
        </button>

        {/* Controles de administración */}
        {esAdmin && (
          <div className="absolute left-3 top-14 flex flex-col gap-2">
            <button
              onClick={onEditar}
              title="Editar pieza"
              className="control-suave foco-oro flex h-9 w-9 items-center justify-center rounded-full bg-marfil-50/95 text-vino-900 shadow-md hover:bg-oro-400"
            >
              <IconoEditar className="h-4 w-4" />
            </button>
            {confirmando ? (
              <button
                onClick={() => {
                  setConfirmando(false);
                  onEliminar();
                }}
                className="control-suave foco-oro rounded-full bg-vino-600 px-3 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-md hover:bg-vino-500"
              >
                ¿Borrar?
              </button>
            ) : (
              <button
                onClick={() => setConfirmando(true)}
                title="Eliminar pieza"
                className="control-suave foco-oro flex h-9 w-9 items-center justify-center rounded-full bg-marfil-50/95 text-vino-700 shadow-md hover:bg-vino-600 hover:text-white"
              >
                <IconoBorrar className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Contenido: material, nombre (Cinzel) y precio. Sin descripción. */}
      <div className="flex flex-1 flex-col px-3 pb-3 pt-3 sm:px-4 sm:pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-[0.15em] text-oro-300">
              {producto.material}
            </span>
            <h3
              onClick={(e) => {
                e.stopPropagation();
                onVer();
              }}
              className="font-display mt-0.5 cursor-pointer text-sm font-semibold uppercase leading-tight tracking-wide text-pearl transition group-hover:text-oro-300 sm:text-base"
            >
              {producto.nombre.toUpperCase()}
            </h3>
          </div>
          <button
            onClick={onVer}
            aria-label="Ver"
            title="Ver detalles"
            className="control-suave foco-oro hidden sm:inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-oro-400/40 bg-vino-950/60 px-3 text-xs font-semibold uppercase tracking-wide text-oro-200 hover:bg-oro-400 hover:text-vino-950"
          >
            <IconoOjo className="h-4 w-4 shrink-0" />
            <span>Ver</span>
          </button>
        </div>

        {(producto.descripcionCorta || producto.descripcion) && (
          <p className="mt-1 line-clamp-2 text-xs text-pearl/75 sm:hidden">
            {producto.descripcionCorta || producto.descripcion}
          </p>
        )}

        <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-oro-400/20 pt-2">
          <PrecioDual
            precioUSD={producto.precio}
            className="text-base font-semibold text-oro-200 sm:text-xl"
            classNamePequeno="text-xs! text-stone-400!"
          />
          <span className="hidden font-serif text-xs italic text-pearl/70 sm:inline">
            Hecho a mano
          </span>
          <span
            className={`text-[11px] font-semibold sm:hidden ${
              agotado ? "text-red-300" : "text-emerald-300"
            }`}
          >
            {agotado ? "Agotado" : "Disponible"}
          </span>
        </div>

        {calificacion && calificacion.cantidad > 0 && (
          <div
            data-testid="calificacion-tarjeta"
            className="mt-2 flex items-center gap-1.5"
            aria-label={`Calificación ${calificacion.promedio.toFixed(1)} de 5`}
          >
            <span className="flex items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <svg key={i} viewBox="0 0 24 24" className="h-3 w-3 fill-current text-oro-400">
                  <path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45l-5.8 3.05 1.1-6.45-4.7-4.6 6.5-.95L12 2.6Z" />
                </svg>
              ))}
            </span>
            <span className="text-[11px] font-semibold text-oro-200">
              {calificacion.promedio.toFixed(1)}
            </span>
            <span className="text-[10px] text-pearl/60">({calificacion.cantidad})</span>
          </div>
        )}

        {/* Cantidad y acciones */}
        <div className="mt-3 space-y-2">
          <div className="hidden sm:flex items-center gap-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-pearl/70">
              Cant:
            </label>
            <select
              value={cantidad}
              disabled={agotado}
              onChange={(e) => setCantidadSeleccionada(Number(e.target.value))}
              aria-label="Cantidad"
              className="foco-oro min-h-11 rounded-lg border border-oro-400/30 bg-vino-950 px-2 py-1.5 text-xs font-medium text-pearl focus:border-oro-400 focus:ring-1 focus:ring-oro-400 disabled:opacity-40"
            >
              {Array.from({ length: Math.max(1, producto.stock) }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            {!agotado && (
              <span className="ml-auto text-xs text-pearl/60">Quedan {producto.stock}</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {agotado ? (
              <button
                disabled
                className="inline-flex h-11 cursor-not-allowed items-center justify-center rounded-full border border-stone-300 text-xs font-semibold uppercase tracking-wide text-stone-400"
              >
                Agotado
              </button>
            ) : (
              <a
                href={enlaceWhatsApp(
                  mensajePedido(
                    cantidad,
                    producto.nombre,
                    producto.material,
                    formatearPrecioMoneda(producto.precio, moneda, tasa),
                  ),
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("WhatsApp", { product: producto.nombre })}
                aria-label="WhatsApp"
                title="WhatsApp"
                className="control-suave foco-oro inline-flex h-11 w-11 justify-self-center rounded-full bg-emerald-700 text-white hover:-translate-y-0.5 hover:bg-emerald-800 sm:w-full sm:justify-self-stretch sm:gap-1.5 sm:px-2"
              >
                {/* Móvil: círculo verde de 44 px, solo el icono. El texto se oculta. */}
                <span
                  className="flex h-11 w-11 items-center justify-center sm:hidden"
                  aria-hidden="true"
                >
                  <IconoWhatsApp className="h-5 w-5 shrink-0" />
                </span>
                {/* Escritorio: icono + texto. */}
                <span className="hidden items-center justify-center gap-1.5 text-xs font-semibold uppercase leading-tight tracking-wide sm:flex">
                  <IconoWhatsApp className="h-4 w-4 shrink-0" />
                  <span>WhatsApp</span>
                </span>
              </a>
            )}
            <button
              disabled={agotado}
              onClick={() => {
                void incrementarMetrica(producto.id, "clicks");
                // enCarrito acumula la cantidad de unidades, no las veces que se añadió.
                void incrementarMetrica(producto.id, "enCarrito", cantidad);
                if (uid) {
                  void incrementarMetricaUsuario(uid, producto.id, "clicks");
                  void incrementarMetricaUsuario(uid, producto.id, "enCarrito", cantidad);
                }
                for (let i = 0; i < cantidad; i++) addItem(producto);
              }}
              aria-label="Agregar al carrito"
              title="Agregar al carrito"
              className="control-suave foco-oro inline-flex h-11 items-center justify-center rounded-full bg-oro-400 px-2 text-xs font-semibold uppercase tracking-wide text-vino-950 hover:bg-oro-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {/* Móvil: únicamente el SVG del carrito (sin texto). */}
              <span className="flex items-center justify-center sm:hidden" aria-hidden="true">
                <IconoBolsa className="h-5 w-5" />
              </span>
              {/* Escritorio: icono + texto. */}
              <span className="hidden items-center justify-center gap-1.5 sm:flex">
                <IconoBolsa className="h-4 w-4 shrink-0" />
                <span>Agregar</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
