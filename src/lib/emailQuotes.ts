/**
 * Pliega el historial citado de un correo para que el mensaje nuevo se lea primero.
 * Nada se borra: el texto citado queda detrás de un «Mostrar texto citado».
 */

const ATTRIBUTION_END = /(escribió|escribio|wrote|a écrit|schrieb)\s*:?\s*$/i;
const ATTRIBUTION_START = /^(el|on|le|am)\s/i;
const OUTLOOK_FROM = /^(de|from)\s*:\s*\S/i;
const OUTLOOK_NEXT = /^(enviado|sent|fecha|date|para|to)\s*:/i;
const ORIGINAL_MESSAGE = /^-{2,}\s*(original message|mensaje original)\s*-{2,}$/i;
const FORWARD_MARKER = /^\s*-{3,}\s*(forwarded message|mensaje reenviado)/i;

export interface TextQuoteSplit {
  body: string;
  quoted: string | null;
}

function isAttribution(line: string, next: string | undefined): boolean {
  if (!ATTRIBUTION_START.test(line) || line.length > 300) return false;
  // Gmail parte la atribución en dos líneas: «El lun, 3 nov…, Ana <ana@x.com>» / «escribió:».
  return ATTRIBUTION_END.test(line) || (next !== undefined && /^(escribió|escribio|wrote|a écrit)\s*:?$/i.test(next));
}

/** Separa el texto propio del historial citado. Sin texto propio antes de la cita, no pliega nada. */
export function splitTextQuote(text: string): TextQuoteSplit {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let cut = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const next = lines[i + 1]?.trim();
    if (
      line.startsWith(">") ||
      ORIGINAL_MESSAGE.test(line) ||
      isAttribution(line, next) ||
      (OUTLOOK_FROM.test(line) && lines.slice(i + 1, i + 4).some((l) => OUTLOOK_NEXT.test(l.trim())))
    ) {
      cut = i;
      break;
    }
  }

  if (cut <= 0) return { body: text, quoted: null };

  const body = lines.slice(0, cut).join("\n").trimEnd();
  if (!body.trim()) return { body: text, quoted: null };
  return { body, quoted: lines.slice(cut).join("\n").trim() };
}

function compact(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, "");
}

/** Los nodos que forman la cita, en orden: el contenedor de Gmail/Yahoo, el bloque de Outlook o el primer blockquote. */
function quoteNodes(body: HTMLElement): Node[] {
  const container = body.querySelector(".gmail_quote, .gmail_quote_container, .yahoo_quoted");
  if (container) return [container];

  // Outlook no envuelve la cita: es el encabezado «De/Enviado» y todo lo que le sigue.
  const outlook = body.querySelector("#divRplyFwdMsg");
  if (outlook) {
    const previous = outlook.previousElementSibling;
    const start: Node = previous?.tagName === "HR" ? previous : outlook;
    const nodes: Node[] = [];
    for (let node: Node | null = start; node; node = node.nextSibling) nodes.push(node);
    return nodes;
  }

  const quote = Array.from(body.querySelectorAll("blockquote")).find(
    (candidate) => !candidate.parentElement?.closest("blockquote"),
  );
  if (!quote) return [];

  // La atribución («El …, Ana escribió:») va con la cita, como hace nuestro propio QuoteBlock.
  const previous = quote.previousElementSibling;
  const attribution = previous?.textContent?.trim() ?? "";
  return previous && attribution.length < 400 && ATTRIBUTION_END.test(attribution) ? [previous, quote] : [quote];
}

/** Envuelve la cita en un <details> cerrado. El HTML debe llegar ya saneado. */
export function foldHtmlQuotes(html: string): string {
  if (typeof DOMParser === "undefined" || !html) return html;

  const doc = new DOMParser().parseFromString(html, "text/html");
  const nodes = quoteNodes(doc.body);
  if (nodes.length === 0) return html;

  const quoted = nodes.map((node) => node.textContent ?? "").join("\n");
  // Un reenvío es el contenido principal, y una cita sin texto propio delante tampoco se pliega.
  if (FORWARD_MARKER.test(quoted)) return html;
  if (compact(doc.body.textContent).length <= compact(quoted).length) return html;

  const details = doc.createElement("details");
  details.className = "plf-quote";
  const summary = doc.createElement("summary");
  const show = doc.createElement("span");
  show.className = "plf-show";
  show.textContent = "Mostrar texto citado";
  const hide = doc.createElement("span");
  hide.className = "plf-hide";
  hide.textContent = "Ocultar texto citado";
  summary.append(show, hide);
  details.append(summary);

  nodes[0].parentNode?.insertBefore(details, nodes[0]);
  for (const node of nodes) details.append(node);
  return doc.body.innerHTML;
}
