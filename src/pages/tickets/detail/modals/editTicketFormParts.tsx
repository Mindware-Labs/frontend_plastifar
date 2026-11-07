import type { ComponentType } from "react";

export function EditTicketFormDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 border-t border-zinc-100 pt-4 first:border-0 first:pt-0">
      <span className="select-none font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-400">
        {title}
      </span>
      <div className="h-px flex-1 bg-zinc-100" />
    </div>
  );
}

interface EditTicketSectionHeadingProps {
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
}

export function EditTicketSectionHeading({ icon: Icon, title }: EditTicketSectionHeadingProps) {
  return (
    <div className="flex h-5 items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red"
        >
          <Icon className="size-3" strokeWidth={2.25} />
        </span>
        <span className="font-heading text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink">{title}</span>
      </div>
    </div>
  );
}
