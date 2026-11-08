import type { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import { settingsApi } from "../../../api/settings";
import type { HcaFormValues } from "./hcaSchema";

/** Al elegir producto, propone su línea y su planta si todavía no se eligieron. */
export function useProductLineProposal(getValues: UseFormGetValues<HcaFormValues>, setValue: UseFormSetValue<HcaFormValues>) {
  return async (productId: string) => {
    if (productId === "" || getValues("productLineId") !== "") return;
    try {
      const product = await settingsApi.products.get(Number(productId));
      if (product.productLineId !== null) {
        setValue("productLineId", String(product.productLineId), { shouldValidate: true });
      }
      if (product.plantId !== null && getValues("plantId") === "") setValue("plantId", String(product.plantId));
    } catch {
      // Sin propuesta: la persona elige la línea si hace falta.
    }
  };
}
