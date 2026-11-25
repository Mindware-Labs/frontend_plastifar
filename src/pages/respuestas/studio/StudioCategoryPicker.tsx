import { Plus, Tag } from "lucide-react";
import type { CategoriaResponseItem } from "../../../types/api";
import { getCategoryBadgeClasses } from "../cannedHelpers";

interface StudioCategoryPickerProps {
  categories: CategoriaResponseItem[];
  selectedCategoryId: number | null;
  categoryName: string;
  onSelectGeneral: () => void;
  onSelectCategory: (category: CategoriaResponseItem) => void;
  onCreateCategory: () => void;
}

export function StudioCategoryPicker({
  categories,
  selectedCategoryId,
  categoryName,
  onSelectGeneral,
  onSelectCategory,
  onCreateCategory,
}: StudioCategoryPickerProps) {
  return (
    <div className="border-b border-line px-6 py-3.5 max-sm:px-4">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 font-heading text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink">
          <span
            aria-hidden
            className="flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red"
          >
            <Tag className="size-3" strokeWidth={2.25} />
          </span>
          <span>Categoría temática</span>
        </label>

        <button
          type="button"
          onClick={onCreateCategory}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-red hover:underline cursor-pointer max-sm:-mr-2 max-sm:min-h-9 max-sm:px-2 max-sm:text-[12.5px]"
        >
          <Plus className="h-3 w-3" />
          <span>Nueva categoría</span>
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onSelectGeneral}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-all cursor-pointer max-sm:py-2 max-sm:text-[13px] ${
            selectedCategoryId === null && categoryName === "General"
              ? "border-zinc-300 bg-zinc-100 text-zinc-800 ring-1.5 ring-brand-red/30 shadow-2xs font-semibold"
              : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
          }`}
        >
          <span className="size-1.5 rounded-full bg-zinc-400" />
          General
        </button>

        {categories.map((cat) => {
          const isSelected =
            selectedCategoryId === cat.id || categoryName.toLowerCase() === cat.name.toLowerCase();
          const style = getCategoryBadgeClasses(cat.name, cat.color);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-all cursor-pointer max-sm:py-2 max-sm:text-[13px] ${
                isSelected
                  ? `${style.badge} ring-1.5 ring-brand-red/30 shadow-2xs font-semibold`
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
              }`}
            >
              <span className={`size-1.5 rounded-full ${style.dot}`} />
              {cat.name}
            </button>
          );
        })}
      </div>

      {categories.length === 0 && (
        <p className="mt-2 text-[11.5px] leading-relaxed text-zinc-500">
          Todavía no hay categorías en el catálogo. Usa «Nueva categoría» o créalas en la pestaña
          Categorías.
        </p>
      )}
    </div>
  );
}
