import { StatusTagSummary, type StatusTag } from "../../../components/app/StatusTagSummary";
import type { SedeCounts } from "../../../types/sedes";

export type SedeChipKey = "todos" | "activos" | "inactivos";

interface SedesSummaryProps {
  counts: SedeCounts | undefined;
  chip: SedeChipKey;
  onSelect: (chip: SedeChipKey) => void;
  /** Tall, finger-sized tags for the phone list. */
  touch?: boolean;
}

/** Sede totals by status; each tag filters by its status. */
export function SedesSummary({ counts, chip, onSelect, touch = false }: SedesSummaryProps) {
  const tags: StatusTag<SedeChipKey>[] | null = counts
    ? [
        {
          key: "todos",
          label: counts.all === 1 ? "sede" : "sedes",
          count: counts.all,
          tone: "neutral",
          title: "Mostrar todas las sedes",
        },
        {
          key: "activos",
          label: counts.active === 1 ? "activa" : "activas",
          count: counts.active,
          tone: "emerald",
          dot: true,
          title: "Filtrar por sedes activas",
        },
        {
          key: "inactivos",
          label: counts.inactive === 1 ? "inactiva" : "inactivas",
          count: counts.inactive,
          tone: "red",
          dot: true,
          title: "Filtrar por sedes inactivas",
        },
      ]
    : null;

  return (
    <StatusTagSummary
      tags={tags}
      active={chip}
      onSelect={onSelect}
      loadingLabel="Cargando catálogo de sedes…"
      touch={touch}
    />
  );
}
