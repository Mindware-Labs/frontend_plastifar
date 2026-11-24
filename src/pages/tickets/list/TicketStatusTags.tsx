import { Fragment } from "react";
import { HeaderTag, type HeaderTagTone } from "../../../components/ui/HeaderTag";
import type { TicketListResponse } from "../../../types/api";
import type { TicketOriginFilter } from "../ticketLegacy";
import type { TicketFilterKey } from "./ticketListModel";

interface TicketStatusTagsProps {
  origin: TicketOriginFilter;
  counts: TicketListResponse["counts"] | undefined;
  filter: TicketFilterKey;
  onSelectFilter: (filter: TicketFilterKey) => void;
  /** Etiquetas altas para el dedo, que pasan a la línea siguiente y van sin separadores. */
  touch?: boolean;
}

interface TagSpec {
  key: TicketFilterKey;
  label: string;
  count: number;
  tone: HeaderTagTone;
  dot?: boolean;
  title: string;
}

const SEPARATOR = (
  <span aria-hidden className="text-zinc-300">
    ·
  </span>
);

/** Total y vistas por estado (abiertos, vencidos, en espera); son filtros además de resumen. */
export function TicketStatusTags({ origin, counts, filter, onSelectFilter, touch = false }: TicketStatusTagsProps) {
  if (!counts) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-zinc-400">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
        Cargando los tickets…
      </span>
    );
  }

  const tags: TagSpec[] = [
    {
      key: "todos",
      label: counts.all === 1 ? "ticket" : "tickets",
      count: counts.all,
      tone: "neutral",
      title: "Mostrar todos los tickets",
    },
  ];
  if (counts.open > 0 || filter === "abiertos") {
    tags.push({
      key: "abiertos",
      label: counts.open === 1 ? "abierto" : "abiertos",
      count: counts.open,
      tone: "emerald",
      dot: true,
      title: "Filtrar por tickets abiertos",
    });
  }
  if (counts.overdue > 0 || filter === "vencidos") {
    tags.push({
      key: "vencidos",
      label: counts.overdue === 1 ? "vencido" : "vencidos",
      count: counts.overdue,
      tone: "red",
      dot: true,
      title: "Filtrar por tickets vencidos de SLA",
    });
  }
  if (counts.waitingOnClient > 0 || filter === "espera") {
    tags.push({
      key: "espera",
      label: "en espera",
      count: counts.waitingOnClient,
      tone: "amber",
      dot: true,
      title: "Filtrar por tickets en espera del cliente",
    });
  }
  if (filter === "cerrados") {
    tags.push({
      key: "cerrados",
      label: "cerrados",
      count: counts.closed,
      tone: "neutral",
      title: "Filtrar por tickets cerrados",
    });
  }

  return (
    <div
      key={origin}
      className={`animate-plf-header-fade flex flex-wrap items-center tabular-nums ${touch ? "gap-2" : "gap-1.5"}`}
    >
      {tags.map((tag, index) => (
        <Fragment key={tag.key}>
          {index > 0 && !touch && SEPARATOR}
          <HeaderTag
            label={tag.label}
            count={tag.count}
            active={filter === tag.key}
            onClick={() => onSelectFilter(tag.key)}
            tone={tag.tone}
            dot={tag.dot}
            title={tag.title}
            className={touch ? "!h-8 !px-3 !text-[12.5px]" : ""}
          />
        </Fragment>
      ))}
    </div>
  );
}
