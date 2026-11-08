import { Fragment } from "react";
import { HeaderTag, type HeaderTagTone } from "../ui/HeaderTag";

export interface StatusTag<K extends string> {
  key: K;
  label: string;
  count: number;
  tone: HeaderTagTone;
  dot?: boolean;
  title: string;
}

interface StatusTagSummaryProps<K extends string> {
  /** null mientras no llegan los conteos. */
  tags: StatusTag<K>[] | null;
  active: K;
  onSelect: (key: K) => void;
  loadingLabel: string;
  /** Color del texto de carga; Motivos y Tareas usan uno más tenue. */
  loadingTextClass?: string;
  /** Separación entre etiquetas; Tareas las espacia más y sin cifras tabulares. */
  layoutClass?: string;
}

/** Totales por estado de un listado en su cabecera; cada etiqueta filtra por su estado. */
export function StatusTagSummary<K extends string>({
  tags,
  active,
  onSelect,
  loadingLabel,
  loadingTextClass = "text-faint",
  layoutClass = "gap-1.5 tabular-nums",
}: StatusTagSummaryProps<K>) {
  if (!tags) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-[12px] ${loadingTextClass}`}>
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
        {loadingLabel}
      </span>
    );
  }

  return (
    <div className={`flex flex-wrap items-center ${layoutClass}`}>
      {tags.map((tag, index) => (
        <Fragment key={tag.key}>
          {index > 0 && (
            <span aria-hidden className="text-zinc-300">
              ·
            </span>
          )}
          <HeaderTag
            label={tag.label}
            count={tag.count}
            active={active === tag.key}
            onClick={() => onSelect(tag.key)}
            tone={tag.tone}
            dot={tag.dot}
            title={tag.title}
          />
        </Fragment>
      ))}
    </div>
  );
}
