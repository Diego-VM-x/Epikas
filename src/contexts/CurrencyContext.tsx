import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface CurrencyRate {
  promedio: number;
  compra: number;
  venta: number;
  fecha: string;
}

interface CurrencyContextType {
  moneda: "USD" | "VES";
  toggle: () => void;
  tasa: number | null;
  cargando: boolean;
  error: string | null;
  convertir: (precioUSD: number) => { usd: number; ves: number };
}

/** Tasa de referencia (Bs. por USD) usada si la API no responde o devuelve un dato inválido. */
export const TASA_VES_FALLBACK = 36.5;

const URL_TASA = "https://ve.dolarapi.com/v1/dolares/oficial";
const STORAGE_KEY = "epikas_moneda";
const INTERVALO_TASA = 5 * 60 * 1000;

const esTasaValida = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isFinite(valor) && valor > 0;

/** Devuelve el número tal cual si es finito; en caso contrario, un valor seguro. */
const numeroSeguro = (valor: number, fallback = 0): number =>
  Number.isFinite(valor) ? valor : fallback;

/** Formato español (Venezuela): millares con punto y decimales con coma. */
const formatearNumero = (valor: number): string =>
  numeroSeguro(valor).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** Convierte un precio en USD a su par en VES usando la tasa vigente (o la fallback). */
export function convertirTasa(
  precioUSD: number,
  tasa: number | null,
): { usd: number; ves: number } {
  const usd = numeroSeguro(precioUSD);
  const efectiva = esTasaValida(tasa) ? tasa : TASA_VES_FALLBACK;
  const convertido = usd * efectiva;
  const ves = Number.isFinite(convertido) ? Math.round(convertido * 100) / 100 : 0;
  return { usd, ves };
}

/**
 * Formatea un precio en USD según la moneda seleccionada.
 * - USD: "$5.00 USD"
 * - VES: "Bs. 182,50"
 * Sirve tanto para la UI (panel, catálogo, carrito, favoritos) como para los
 * mensajes de WhatsApp, garantizando que la moneda elegida se mantenga en cualquier vista.
 */
export function formatearPrecioMoneda(
  precioUSD: number,
  moneda: "USD" | "VES",
  tasa: number | null,
): string {
  const { usd, ves } = convertirTasa(precioUSD, tasa);
  const textoUSD = `$${formatearNumero(usd)} USD`;
  const textoVES = `Bs. ${formatearNumero(ves)}`;
  return moneda === "USD" ? textoUSD : textoVES;
}

function monedaInicial(): "USD" | "VES" {
  try {
    const guardada = localStorage.getItem(STORAGE_KEY);
    return guardada === "USD" || guardada === "VES" ? guardada : "USD";
  } catch {
    return "USD";
  }
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [moneda, setMoneda] = useState<"USD" | "VES">(monedaInicial);
  const [tasa, setTasa] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const activoRef = useRef(true);

  // Sin dependencias: la tasa no debe reiniciar el intervalo cada vez que cambia.
  const fetchTasa = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await fetch(URL_TASA);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Partial<CurrencyRate>;
      if (!esTasaValida(data.promedio)) throw new Error("Tasa inválida");
      if (activoRef.current) setTasa(data.promedio);
    } catch (err) {
      console.error("Error fetching exchange rate:", err);
      if (activoRef.current) {
        setError("No se pudo obtener la tasa");
        // Conserva la última tasa buena; si no hay ninguna, usa la de referencia.
        setTasa((anterior) => (esTasaValida(anterior) ? anterior : TASA_VES_FALLBACK));
      }
    } finally {
      if (activoRef.current) setCargando(false);
    }
  }, []);

  useEffect(() => {
    activoRef.current = true;
    fetchTasa();
    const intervalo = setInterval(fetchTasa, INTERVALO_TASA);
    return () => {
      activoRef.current = false;
      clearInterval(intervalo);
    };
  }, [fetchTasa]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, moneda);
    } catch {
      // Almacenamiento no disponible (modo privado): el toggle sigue funcionando en memoria.
    }
  }, [moneda]);

  const toggle = useCallback(() => {
    setMoneda((prev) => (prev === "USD" ? "VES" : "USD"));
  }, []);

  const convertir = useCallback((precioUSD: number) => convertirTasa(precioUSD, tasa), [tasa]);

  return (
    <CurrencyContext.Provider value={{ moneda, toggle, tasa, cargando, error, convertir }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used within CurrencyProvider");
  return ctx;
}

export function formatearPrecioDual(
  precioUSD: number,
  moneda: "USD" | "VES",
  convertir: (n: number) => { usd: number; ves: number },
) {
  const resultado = convertir(precioUSD);
  const usd = numeroSeguro(resultado?.usd);
  const ves = numeroSeguro(resultado?.ves);

  const textoUSD = `$${formatearNumero(usd)} USD`;
  const textoVES = `Bs. ${formatearNumero(ves)}`;

  return moneda === "USD"
    ? { grande: textoUSD, pequeño: textoVES }
    : { grande: textoVES, pequeño: textoUSD };
}
