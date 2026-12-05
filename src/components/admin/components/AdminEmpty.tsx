import { IconoCaja } from "../../../components/icons";

/** Estado vacío para listas sin contenido. */
export function AdminEmpty({ mensaje, accion }: { mensaje: string; accion?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-e2e8f0 bg-slate-50">
        <IconoCaja className="h-8 w-8 text-slate-400" />
      </div>
      <p className="text-sm text-slate-500">{mensaje}</p>
      {accion && <div className="mt-6">{accion}</div>}
    </div>
  );
}
