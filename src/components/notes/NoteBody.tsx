import { ExternalLink } from "lucide-react";
import { Fragment, useMemo } from "react";
import { splitNoteLinks, type NoteLink } from "../../lib/noteLinks";
import { LinkServiceIcon } from "./LinkServiceIcon";

function NoteLinkChip({ link }: { link: NoteLink }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      title={link.href}
      className="group/link my-0.5 inline-flex min-h-7 max-w-full items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-200 bg-white py-1 pl-1.5 pr-2.5 align-middle text-[11.5px] font-medium leading-none text-zinc-700 shadow-2xs outline-none transition-colors duration-200 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-brand-red/25 motion-reduce:transition-none"
    >
      <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-zinc-500">
        <LinkServiceIcon service={link.service} className="size-3.5" />
      </span>
      <span className="min-w-0 max-w-[220px] shrink-0 truncate">{link.label}</span>
      {link.detail && <span className="min-w-0 max-w-[180px] truncate text-[10.5px] font-normal text-zinc-400">{link.detail}</span>}
      <ExternalLink aria-hidden className="size-3 shrink-0 text-zinc-400 group-hover/link:text-brand-red" />
    </a>
  );
}

/** Cuerpo de una nota: texto plano tal cual, con los links como chips. */
export function NoteBody({ text, className = "" }: { text: string; className?: string }) {
  const segments = useMemo(() => splitNoteLinks(text), [text]);

  return (
    <p className={`whitespace-pre-wrap break-words ${className}`}>
      {segments.map((segment, index) => (
        <Fragment key={index}>
          {segment.type === "link" ? <NoteLinkChip link={segment.link} /> : segment.text}
        </Fragment>
      ))}
    </p>
  );
}
