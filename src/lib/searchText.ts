/** Minúsculas y sin tildes: "jose" encuentra "José" y "NUÑEZ" encuentra "Núñez". */
export function foldSearchText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Cada palabra buscada debe aparecer en alguno de los textos, sin importar el orden: "betancourt juan" encuentra "Juan Betancourt". */
export function matchesSearch(query: string, ...texts: (string | undefined | null)[]): boolean {
  const words = foldSearchText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = foldSearchText(texts.filter(Boolean).join(" "));
  return words.every((word) => haystack.includes(word));
}
