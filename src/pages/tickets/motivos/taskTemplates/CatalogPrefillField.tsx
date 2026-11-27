import { useEffect, useState } from "react";
import { taskTemplatesApi } from "../../../../api/tasks";
import { SelectField } from "../../../../components/ui/Field";
import type { TaskTemplate } from "../../../../types/tasks";

/** Copia título e instrucciones de una plantilla del catálogo; se oculta si no hay ninguna. */
export function CatalogPrefillField({ onPick }: { onPick: (template: TaskTemplate) => void }) {
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    let active = true;
    taskTemplatesApi
      .list()
      .then((rows) => active && setTemplates(rows))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (templates.length === 0) return null;

  return (
    <SelectField
      size="sm"
      label="Partir de una plantilla del catálogo"
      searchable
      wrapValue
      placeholder="Opcional"
      value={selected}
      onChange={(value) => {
        setSelected(value);
        const found = templates.find((t) => String(t.id) === value);
        if (found) onPick(found);
      }}
      options={templates.map((t) => ({ value: String(t.id), label: t.title }))}
    />
  );
}
