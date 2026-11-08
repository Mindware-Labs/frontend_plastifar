import { FormLineTabStrip, formLineTabIndexAttr } from "../../../components/ui/FormLineTabStrip";
import type { RegisteredFormItem } from "./formTypes";

interface RegisteredFormTabsProps {
  forms: RegisteredFormItem[];
  activeKey: string | undefined;
  activeIndex: number;
  onSelect: (key: string) => void;
}

/** Sub-pestañas entre formularios registrados; solo se muestran con dos o más. */
export function RegisteredFormTabs({ forms, activeKey, activeIndex, onSelect }: RegisteredFormTabsProps) {
  return (
    <div className="min-w-0 max-w-full pb-1">
      <FormLineTabStrip activeIndex={activeIndex} tabCount={forms.length}>
        {forms.map((item, idx) => {
          const isSelected = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              {...formLineTabIndexAttr(idx)}
              onClick={() => onSelect(item.key)}
              className={`inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                isSelected
                  ? "bg-brand-red/10 border border-brand-red/30 text-brand-red shadow-2xs font-semibold"
                  : "bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 border border-zinc-200"
              }`}
            >
              <span className={`font-mono text-[10px] font-bold uppercase ${isSelected ? "text-brand-red" : "text-zinc-400"}`}>
                {item.code}
              </span>
              <span>{item.title}</span>
              <span
                className={`rounded px-1.5 py-0.2 text-[10px] ${
                  isSelected ? "bg-brand-red/15 text-brand-red font-semibold" : "bg-zinc-100 text-zinc-600"
                }`}
              >
                {item.badgeText}
              </span>
            </button>
          );
        })}
      </FormLineTabStrip>
    </div>
  );
}
