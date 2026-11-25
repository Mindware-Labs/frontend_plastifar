/** «clave:dirección» del menú de orden de un listado; null si no es válido. */
export function parseSortParam<K extends string>(value: string): { key: K; dir: "asc" | "desc" } | null {
  const [key, dir] = value.split(":");
  if (key && (dir === "asc" || dir === "desc")) return { key: key as K, dir };
  return null;
}
