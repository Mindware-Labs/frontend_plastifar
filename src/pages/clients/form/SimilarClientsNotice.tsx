import { CopyCheck } from "lucide-react";
import type { SimilarClient } from "../../../types/clients";
import { similarSignalsLabel } from "./clientFormModel";

/** Aviso de posible duplicado: no bloquea, solo ofrece abrir en otra pestaña la ficha que ya existe. */
export function SimilarClientsNotice({ matches, isEdit }: { matches: SimilarClient[]; isEdit: boolean }) {
  if (matches.length === 0) return null;
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[12px] leading-relaxed text-amber-900"
    >
      <CopyCheck aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
      <div className="min-w-0">
        <p className="font-semibold">{matches.length === 1 ? "Ya existe una ficha parecida" : "Ya existen fichas parecidas"}</p>
        <ul className="mt-1 space-y-0.5">
          {matches.map((match) => (
            <li key={match.id}>
              <a
                href={`/clientes/${match.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono font-semibold text-amber-950 underline decoration-amber-400 hover:decoration-amber-700"
              >
                {match.code}
              </a>{" "}
              {match.name}
              {!match.isActive && <span className="text-amber-700"> (inactivo)</span>}
              <span className="text-amber-700"> · {similarSignalsLabel(match.signals)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-amber-800">
          Si es el mismo cliente, usa esa ficha en vez de {isEdit ? "repetir sus datos aquí" : "crear otra"}.
        </p>
      </div>
    </div>
  );
}
