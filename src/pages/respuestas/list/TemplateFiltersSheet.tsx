import { Tag } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { FilterDropdown, type FilterOption } from "../../../components/ui/FilterDropdown";

interface TemplateFiltersSheetProps {
  categoryOptions: FilterOption[];
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  /** Plantillas que dejará ver el filtro, para el botón de cierre. */
  total: number | undefined;
  onClose: () => void;
}

/** Panel de filtros de las plantillas para teléfono: categoría y plantillas por página. */
export function TemplateFiltersSheet({
  categoryOptions,
  selectedCategory,
  onCategoryChange,
  pageSize,
  onPageSizeChange,
  total,
  onClose,
}: TemplateFiltersSheetProps) {
  return (
    <PhoneFilterSheet
      eyebrow="Plantillas de correo"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "plantilla" : "plantillas"}`}
      canClear={selectedCategory !== "all"}
      onClear={() => onCategoryChange("all")}
      onClose={onClose}
    >
      <SheetField label="Categoría">
        <FilterDropdown
          block
          title="Seleccionar categoría"
          aria-label="Filtrar por categoría"
          value={selectedCategory}
          onChange={onCategoryChange}
          defaultIcon={<Tag className="h-4 w-4 text-zinc-500" />}
          options={categoryOptions}
        />
      </SheetField>

      <SheetSortFields pageSize={pageSize} onPageSizeChange={onPageSizeChange} noun="plantillas" />
    </PhoneFilterSheet>
  );
}
