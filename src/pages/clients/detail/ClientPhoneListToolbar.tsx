import type { ReactNode } from "react";
import { SearchInput } from "../../../components/ui/SearchInput";

interface ClientPhoneListToolbarProps {
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  /** The touch-sized segmented filter that goes under the search. */
  filters: ReactNode;
}

/** Phone criteria of the client-file lists: full-width search on top, segmented filter below, both finger-sized. */
export function ClientPhoneListToolbar({ search, onSearch, placeholder, filters }: ClientPhoneListToolbarProps) {
  return (
    <div className="mb-3 flex min-w-0 flex-col gap-2">
      <SearchInput
        value={search}
        onChange={onSearch}
        placeholder={placeholder}
        className="w-full min-w-0"
        inputClassName="max-sm:h-10 max-sm:text-base"
      />
      {filters}
    </div>
  );
}
