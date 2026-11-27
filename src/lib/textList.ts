export type ListKind = "bullet" | "number" | "check";

export interface TextEdit {
  text: string;
  start: number;
  end: number;
}

const PREFIX = /^(• |☐ |\d+\. )/;

const prefixFor = (kind: ListKind, index: number) => (kind === "bullet" ? "• " : kind === "check" ? "☐ " : `${index + 1}. `);

const isKind = (line: string, kind: ListKind) =>
  kind === "bullet" ? line.startsWith("• ") : kind === "check" ? line.startsWith("☐ ") : /^\d+\. /.test(line);

/** Pone la lista en las líneas tocadas por la selección; si ya la tenían todas, la quita. */
export function toggleList(text: string, start: number, end: number, kind: ListKind): TextEdit {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = text.indexOf("\n", end);
  const to = lineEnd === -1 ? text.length : lineEnd;
  const lines = text.slice(from, to).split("\n");
  const remove = lines.every((line) => isKind(line, kind));
  const block = lines
    .map((line, index) => {
      const bare = line.replace(PREFIX, "");
      return remove ? bare : prefixFor(kind, index) + bare;
    })
    .join("\n");
  const next = text.slice(0, from) + block + text.slice(to);
  // Con el cursor suelto queda al final de la línea; con selección, queda seleccionado el bloque.
  const caret = from + block.length;
  return { text: next, start: start === end ? caret : from, end: caret };
}

/** Al pulsar Enter dentro de una lista sigue con la siguiente marca; una línea vacía la termina. Nulo: Enter normal. */
export function continueList(text: string, caret: number): TextEdit | null {
  const from = text.lastIndexOf("\n", caret - 1) + 1;
  const prefix = PREFIX.exec(text.slice(from, caret))?.[0];
  if (!prefix) return null;
  const lineEnd = text.indexOf("\n", caret);
  const line = text.slice(from, lineEnd === -1 ? text.length : lineEnd);
  if (line.trim() === prefix.trim()) {
    return { text: text.slice(0, from) + text.slice(from + line.length), start: from, end: from };
  }
  const number = /^(\d+)\. /.exec(prefix);
  const insert = `\n${number ? `${Number(number[1]) + 1}. ` : prefix}`;
  const position = caret + insert.length;
  return { text: text.slice(0, caret) + insert + text.slice(caret), start: position, end: position };
}
