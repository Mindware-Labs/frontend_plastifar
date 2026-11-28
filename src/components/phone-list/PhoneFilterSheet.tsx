import { LayoutGrid, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../ui/Button";
import { Drawer } from "../ui/Drawer";
import { FilterDropdown, type FilterOption } from "../ui/FilterDropdown";

/** Un criterio del panel: rótulo en versalitas y el control a todo el ancho. */
export function SheetField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint">{label}</span>
      {children}
    </div>
  );
}

interface PhoneFilterSheetProps {
  /** Defaults to «Filtros y orden»; screens without ordering name their own criteria. */
  title?: string;
  eyebrow: string;
  /** Texto del botón de cierre, p. ej. «Ver 23 tareas». */
  doneLabel: string;
  canClear: boolean;
  onClear: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** Panel de filtros y orden para teléfonos: cada criterio ocupa una fila entera, sin menús pegados a la barra. */
export function PhoneFilterSheet({
  title = "Filtros y orden",
  eyebrow,
  doneLabel,
  canClear,
  onClear,
  onClose,
  children,
}: PhoneFilterSheetProps) {
  return (
    <Drawer
      title={title}
      eyebrow={eyebrow}
      size="md"
      onClose={onClose}
      footer={({ requestClose }) => (
        <>
          {/* Phones: 44 px buttons that share the row, wrapping only when a long count does not fit. */}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!canClear}
            onClick={onClear}
            className="max-sm:h-11 max-sm:flex-auto"
          >
            Limpiar filtros
          </Button>
          <Button type="button" size="sm" onClick={requestClose} className="max-sm:h-11 max-sm:flex-auto">
            {doneLabel}
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-4">{children}</div>
    </Drawer>
  );
}

const DEFAULT_PAGE_SIZES = [10, 25, 50];

interface SheetSortFieldsProps {
  /** Sin orden (sortOptions ausente) solo se muestra el tamaño de página. */
  sortValue?: string;
  sortOptions?: FilterOption[];
  onSortChange?: (value: string) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  /** Lo que se cuenta por página, en plural: «tareas», «reclamaciones»… */
  noun: string;
  pageSizes?: number[];
}

/** Orden y tamaño de página al pie del panel de filtros. */
export function SheetSortFields({
  sortValue,
  sortOptions,
  onSortChange,
  pageSize,
  onPageSizeChange,
  noun,
  pageSizes = DEFAULT_PAGE_SIZES,
}: SheetSortFieldsProps) {
  const sizeOptions: FilterOption[] = (pageSizes.includes(pageSize) ? pageSizes : [...pageSizes, pageSize].sort((a, b) => a - b)).map(
    (size) => ({ value: String(size), label: `${size} ${noun}` }),
  );

  const sorted = sortOptions !== undefined && sortValue !== undefined && onSortChange !== undefined;

  const pageSizeField = (
    <SheetField label={`${noun.charAt(0).toUpperCase()}${noun.slice(1)} por página`}>
      <FilterDropdown
        block
        title={`${noun} por página`}
        aria-label={`${noun} por página`}
        value={String(pageSize)}
        onChange={(next) => onPageSizeChange(Number(next))}
        defaultIcon={<LayoutGrid className="h-4 w-4 text-zinc-500" />}
        options={sizeOptions}
      />
    </SheetField>
  );

  return (
    <>
      {sorted ? (
        <>
          <div className="border-t border-line pt-4">
            <SheetField label="Ordenar por">
              <FilterDropdown
                block
                title="Ordenar"
                aria-label="Ordenar"
                value={sortValue}
                onChange={onSortChange}
                defaultIcon={<SlidersHorizontal className="h-4 w-4 text-zinc-500" />}
                options={sortOptions}
              />
            </SheetField>
          </div>
          {pageSizeField}
        </>
      ) : (
        <div className="border-t border-line pt-4">{pageSizeField}</div>
      )}
    </>
  );
}
