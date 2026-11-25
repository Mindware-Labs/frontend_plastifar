import { StatusTagSummary } from "../../../components/app/StatusTagSummary";
import type { SheetCounts } from "../../../types/quality";
import { HCA_CHIPS, type HcaChipKey } from "./hcaListModel";

interface HcaStatusSummaryProps {
  counts: SheetCounts | undefined;
  chip: HcaChipKey;
  onSelectChip: (chip: HcaChipKey) => void;
  /** Etiquetas altas para el dedo (teléfono). */
  touch?: boolean;
}

/** Totales de HCA por estado en la cabecera; cada uno filtra la lista. */
export function HcaStatusSummary({ counts, chip, onSelectChip, touch = false }: HcaStatusSummaryProps) {
  const tags = counts
    ? HCA_CHIPS.map((c) => {
        const count = counts[c.countKey];
        return {
          key: c.key,
          label: count === 1 ? c.singular : c.plural,
          count,
          tone: c.tone,
          dot: c.key !== "todas",
          title: c.key === "todas" ? "Mostrar todas las HCA" : `Filtrar por HCA ${c.plural}`,
        };
      })
    : null;

  return <StatusTagSummary tags={tags} active={chip} onSelect={onSelectChip} loadingLabel="Cargando las HCA…" touch={touch} />;
}
