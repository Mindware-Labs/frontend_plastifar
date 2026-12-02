export type LinkService =
  | "drive"
  | "docs"
  | "sheets"
  | "slides"
  | "forms"
  | "meet"
  | "youtube"
  | "loom"
  | "onedrive"
  | "sharepoint"
  | "teams"
  | "dropbox"
  | "wetransfer"
  | "whatsapp"
  | "web";

export interface NoteLink {
  href: string;
  service: LinkService;
  label: string;
  detail: string;
}

export type NoteSegment = { type: "text"; text: string } | { type: "link"; link: NoteLink };

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi;

/** Quita la puntuación de la frase que quedó pegada al final del link. */
function trimUrl(raw: string): string {
  let url = raw;
  const count = (char: string) => url.split(char).length - 1;
  while (url) {
    const last = url[url.length - 1];
    const unbalanced =
      (last === ")" && count(")") > count("(")) || (last === "]" && count("]") > count("["));
    if (!unbalanced && !".,;:!?'*}”’»".includes(last)) break;
    url = url.slice(0, -1);
  }
  return url;
}

const isHost = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

function identify(host: string, path: string): [LinkService, string] | null {
  if (host === "drive.google.com") {
    if (path.includes("/folders/")) return ["drive", "Carpeta de Drive"];
    return ["drive", path.includes("/file/") ? "Archivo de Drive" : "Google Drive"];
  }
  if (host === "docs.google.com") {
    if (path.startsWith("/spreadsheets/")) return ["sheets", "Hoja de Google"];
    if (path.startsWith("/presentation/")) return ["slides", "Presentación de Google"];
    if (path.startsWith("/forms/")) return ["forms", "Formulario de Google"];
    return ["docs", "Documento de Google"];
  }
  if (host === "forms.gle") return ["forms", "Formulario de Google"];
  if (host === "meet.google.com") return ["meet", "Reunión de Meet"];
  if (isHost(host, "youtube.com") || host === "youtu.be") return ["youtube", "Video de YouTube"];
  if (isHost(host, "loom.com")) return ["loom", "Video de Loom"];
  if (host === "1drv.ms" || host === "onedrive.live.com") return ["onedrive", "OneDrive"];
  if (isHost(host, "sharepoint.com")) {
    return host.endsWith("-my.sharepoint.com") ? ["onedrive", "OneDrive"] : ["sharepoint", "SharePoint"];
  }
  if (host === "teams.microsoft.com" || host === "teams.live.com") return ["teams", "Microsoft Teams"];
  if (isHost(host, "dropbox.com")) return ["dropbox", "Dropbox"];
  if (isHost(host, "wetransfer.com") || host === "we.tl") return ["wetransfer", "WeTransfer"];
  if (host === "wa.me" || isHost(host, "whatsapp.com")) return ["whatsapp", "WhatsApp"];
  return null;
}

export function describeLink(raw: string): NoteLink | null {
  let url: URL;
  try {
    url = new URL(/^www\./i.test(raw) ? `https://${raw}` : raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase();
  const domain = host.replace(/^www\./, "");
  const known = identify(domain, url.pathname);
  if (known) return { href: url.href, service: known[0], label: known[1], detail: domain };

  // En un sitio desconocido manda el dominio real y la ruta ayuda a distinguirlo.
  const path = `${url.pathname}${url.search}`;
  return { href: url.href, service: "web", label: domain, detail: path === "/" ? "" : path };
}

export function splitNoteLinks(text: string): NoteSegment[] {
  const segments: NoteSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const raw = trimUrl(match[0]);
    const link = describeLink(raw);
    if (!link) continue;
    if (match.index > cursor) segments.push({ type: "text", text: text.slice(cursor, match.index) });
    segments.push({ type: "link", link });
    cursor = match.index + raw.length;
  }
  if (cursor < text.length) segments.push({ type: "text", text: text.slice(cursor) });
  return segments;
}

/** Texto de una línea para vistas previas: cada link queda como su nombre legible. */
export function noteLinksPreview(text: string): string {
  return splitNoteLinks(text)
    .map((segment) => (segment.type === "link" ? `🔗 ${segment.link.label}` : segment.text))
    .join("");
}
