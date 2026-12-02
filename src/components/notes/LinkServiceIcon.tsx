import { Link2 } from "lucide-react";
import type { ReactNode } from "react";
import type { LinkService } from "../../lib/noteLinks";

/** Hoja con la esquina doblada, base de los documentos de Google. */
function sheet(color: string, glyph: string): ReactNode {
  return (
    <>
      <path fill={color} d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
      <path fill="#fff" fillOpacity=".45" d="m14 2 6 6h-6Z" />
      <path fill="none" stroke="#fff" strokeWidth="1.6" d={glyph} />
    </>
  );
}

/** Cuadro de color con un símbolo blanco. */
function tile(color: string, glyph: ReactNode): ReactNode {
  return (
    <>
      <rect width="22" height="22" x="1" y="1" rx="5" fill={color} />
      {glyph}
    </>
  );
}

const cloud = (color: string) => (
  <path fill={color} d="M7 19a5 5 0 0 1-.7-9.95A6.5 6.5 0 0 1 18.4 9.6 4.75 4.75 0 0 1 17.5 19Z" />
);

// Marcas dibujadas aquí para no pedir favicons a terceros.
const MARKS: Record<Exclude<LinkService, "web">, ReactNode> = {
  drive: (
    <>
      <path fill="#0f9d58" d="M8.2 3 1.5 14.6 4.9 20.5 11.6 8.9Z" />
      <path fill="#ffcd40" d="M8.2 3h6.8l6.7 11.6h-6.8Z" />
      <path fill="#4285f4" d="M8.3 14.6h13.4l-3.4 5.9H4.9Z" />
    </>
  ),
  docs: sheet("#4285f4", "M8 12h8M8 15h8M8 18h5"),
  sheets: sheet("#0f9d58", "M8 12h8v6H8ZM8 15h8M11 12v6"),
  slides: sheet("#f4b400", "M8 12.5h8v5H8Z"),
  forms: sheet("#7248b9", "M8 12h1.5M11 12h5M8 15h1.5M11 15h5M8 18h1.5M11 18h5"),
  meet: tile("#00897b", <path fill="#fff" d="M5 8h9v8H5Zm10 3 4-3v8l-4-3Z" />),
  youtube: (
    <>
      <rect width="22" height="16" x="1" y="4" rx="4.5" fill="#f00" />
      <path fill="#fff" d="m10 8.5 6 3.5-6 3.5Z" />
    </>
  ),
  loom: tile(
    "#625df5",
    <>
      <path stroke="#fff" strokeWidth="1.8" d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7" />
      <circle cx="12" cy="12" r="3" fill="#625df5" stroke="#fff" strokeWidth="1.6" />
    </>,
  ),
  onedrive: cloud("#0078d4"),
  sharepoint: tile("#038387", <path fill="none" stroke="#fff" strokeWidth="2" d="M15.5 8.5c-1-1.8-7-2-7 1 0 3.2 7 1.8 7 5 0 3.2-6 3-7 1" />),
  teams: tile("#6264a7", <path fill="#fff" d="M7 7h10v2.4h-3.7V17h-2.6V9.4H7Z" />),
  dropbox: (
    <path fill="#0061ff" d="m7 3 5 3.2-5 3.2-5-3.2Zm10 0 5 3.2-5 3.2-5-3.2ZM7 9.4l5 3.2-5 3.2-5-3.2Zm10 0 5 3.2-5 3.2-5-3.2ZM12 14l5 3.2-5 3.2-5-3.2Z" />
  ),
  wetransfer: tile("#17181a", <path fill="none" stroke="#fff" strokeWidth="2" d="m5 9 3 7 4-7 4 7 3-7" />),
  whatsapp: tile(
    "#25d366",
    <path fill="#fff" d="M12 5a7 7 0 0 0-6 10.6L5 19l3.5-1A7 7 0 1 0 12 5Zm3.6 9.6c-.3.7-1.4 1.2-2 1.1-1.8-.3-4.6-2.9-5-4.7-.1-.8.5-2.1 1.2-2.1h.7l1 2.2-.7.9c.6 1.2 1.6 2.1 2.9 2.7l.8-1 2 1Z" />,
  ),
};

export function LinkServiceIcon({ service, className }: { service: LinkService; className?: string }) {
  if (service === "web") return <Link2 aria-hidden className={className} strokeWidth={2.25} />;
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      {MARKS[service]}
    </svg>
  );
}
