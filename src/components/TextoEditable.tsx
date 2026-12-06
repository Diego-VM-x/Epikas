import { useState } from "react";
import { Pencil, Check, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

interface TextoEditableProps {
  valor: string;
  onGuardar: (nuevoValor: string) => Promise<void> | void;
  multiline?: boolean;
  className?: string;
}

/**
 * Permite al administrador editar cualquier texto directamente en la landing
 * mostrando un icono de lápiz. Para visitantes normales renderiza solo el texto.
 */
export default function TextoEditable({
  valor,
  onGuardar,
  multiline = false,
  className = "",
}: TextoEditableProps) {
  const { isAdmin } = useAuth();
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(valor);
  const [guardando, setGuardando] = useState(false);

  if (!isAdmin) {
    return <span className={className}>{valor}</span>;
  }

  if (editando) {
    const guardar = async () => {
      setGuardando(true);
      try {
        await onGuardar(borrador);
        setEditando(false);
      } finally {
        setGuardando(false);
      }
    };

    return (
      <span
        className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-oro-400/70 bg-white/95 p-1.5 text-stone-900 shadow-md"
        onClick={(e) => e.stopPropagation()}
      >
        {multiline ? (
          <textarea
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            rows={3}
            className="min-w-[240px] rounded border border-stone-300 px-2 py-1 text-sm text-stone-900 focus:border-oro-500 focus:outline-none"
          />
        ) : (
          <input
            type="text"
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            className="min-w-[180px] rounded border border-stone-300 px-2 py-1 text-sm text-stone-900 focus:border-oro-500 focus:outline-none"
          />
        )}
        <button
          type="button"
          disabled={guardando}
          onClick={() => void guardar()}
          aria-label="Guardar texto"
          className="inline-flex h-7 w-7 items-center justify-center rounded bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setBorrador(valor);
            setEditando(false);
          }}
          aria-label="Cancelar edición"
          className="inline-flex h-7 w-7 items-center justify-center rounded bg-stone-200 text-stone-700 hover:bg-stone-300"
        >
          <X className="h-4 w-4" />
        </button>
      </span>
    );
  }

  return (
    <span className={`group/edit relative inline-flex items-center gap-1.5 ${className}`}>
      <span>{valor}</span>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setBorrador(valor);
          setEditando(true);
        }}
        title="Editar texto"
        aria-label="Editar texto"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-oro-400/60 bg-vino-950/80 text-oro-300 opacity-80 transition hover:scale-110 hover:bg-oro-400 hover:text-vino-950 hover:opacity-100"
      >
        <Pencil className="h-3 w-3" />
      </button>
    </span>
  );
}
