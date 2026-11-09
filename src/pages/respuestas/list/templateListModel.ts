import type { FilterOption } from "../../../components/ui/FilterDropdown";
import type { CannedResponseResponse, CategoriaResponseItem } from "../../../types/api";
import { parseCanned } from "../cannedHelpers";

export type ParsedTemplateRow = CannedResponseResponse & { parsed: ReturnType<typeof parseCanned> };

/** Añade a cada plantilla su título, cuerpo, categoría y asunto ya separados. */
export function parseTemplateRows(items: CannedResponseResponse[]): ParsedTemplateRow[] {
  return items.map((item) => {
    const parsed = parseCanned(item.title, item.body, item.categoryName);
    return { ...item, parsed };
  });
}

/** Opciones del filtro de categoría con sus contadores. */
export function buildCategoryOptions(
  categories: CategoriaResponseItem[] | null,
  total: number | undefined,
): FilterOption[] {
  const options: FilterOption[] = [
    { value: "all", label: "Todas las categorías", hint: total !== undefined ? `${total}` : undefined },
  ];
  for (const cat of categories ?? []) {
    options.push({
      value: String(cat.id),
      label: cat.name,
      hint: cat.responseCount > 0 ? `${cat.responseCount}` : undefined,
    });
  }
  return options;
}
