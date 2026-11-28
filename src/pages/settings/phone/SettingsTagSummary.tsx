import { Fragment } from "react";
import { HeaderTag, type HeaderTagTone } from "../../../components/ui/HeaderTag";

export interface SettingsTag {
  key: string;
  label: string;
  count: number;
  /** Each tag says whether it is on: a side filter (e.g. "sin administrador") can be on next to a status. */
  active: boolean;
  onClick: () => void;
  tone: HeaderTagTone;
  dot?: boolean;
  title: string;
}

interface SettingsTagSummaryProps {
  /** null while the counts have not arrived. */
  tags: SettingsTag[] | null;
  loadingLabel: string;
  /** Finger-sized tags that wrap and go without separators (phones). */
  touch?: boolean;
}

/** Header totals of a Configuración catalog; each tag filters the list. */
export function SettingsTagSummary({ tags, loadingLabel, touch = false }: SettingsTagSummaryProps) {
  if (!tags) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-faint">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
        {loadingLabel}
      </span>
    );
  }

  return (
    <div className={`flex flex-wrap items-center tabular-nums ${touch ? "gap-2" : "gap-1.5"}`}>
      {tags.map(({ key, ...tag }, index) => (
        <Fragment key={key}>
          {index > 0 && !touch && (
            <span aria-hidden className="text-zinc-300">
              ·
            </span>
          )}
          <HeaderTag {...tag} className={touch ? "!h-8 !px-3 !text-[12.5px]" : ""} />
        </Fragment>
      ))}
    </div>
  );
}
