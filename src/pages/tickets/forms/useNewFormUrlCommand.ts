import { useEffect, useEffectEvent } from "react";
import { useSearchParams } from "react-router-dom";
import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";
import { pickerKeyFromOpenFormParam } from "./formRoutes";

/** Consume `?openForm=<formato>` (p. ej. desde el listado de reclamaciones) y abre ese formulario en blanco. */
export function useNewFormUrlCommand(onOpenNew: (pickerKey: EnterpriseFormPickerKey) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const openNew = useEffectEvent(onOpenNew);

  useEffect(() => {
    const formToOpen = searchParams.get("openForm");
    if (!formToOpen) return;
    const pickerKey = pickerKeyFromOpenFormParam(formToOpen);
    // `openForm=1` abre uno ya registrado y lo consume la selección de `?form=`.
    if (!pickerKey) return;
    const next = new URLSearchParams(searchParams);
    next.delete("openForm");
    setSearchParams(next, { replace: true });
    openNew(pickerKey);
  }, [searchParams, setSearchParams]);
}
