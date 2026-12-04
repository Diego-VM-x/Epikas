import { useMemo } from "react";
import { useCurrency, formatearPrecioDual } from "../contexts/CurrencyContext";

interface PrecioDualProps {
  precioUSD: number;
  className?: string;
  classNamePequeno?: string;
}

export default function PrecioDual({
  precioUSD,
  className = "",
  classNamePequeno = "",
}: PrecioDualProps) {
  const { moneda, convertir } = useCurrency();
  const { grande, pequeño } = useMemo(
    () => formatearPrecioDual(precioUSD, moneda, convertir),
    [precioUSD, moneda, convertir],
  );

  return (
    <div
      className={`flex flex-col ${className}`}
      role="group"
      aria-label={`${grande} — ${pequeño}`}
    >
      <span className="font-bold">{grande}</span>
      <span className={`text-[11px] font-medium text-stone-600 ${classNamePequeno}`}>
        {pequeño}
      </span>
    </div>
  );
}
