import { CircleSlash, Factory, Globe, ShieldCheck, ShoppingBag, Warehouse } from "lucide-react";
import { CLAIM_CURRENCIES, CLAIM_DEFECT_MOMENTS, CLAIM_LEGACY_SALES_AREA, type CustomerClaim } from "../../../types/claims.ts";
import { PLANT_COUNTRIES, type Plant } from "../../../types/settings.ts";

const AREA_OPTIONS = [
  { value: "Calidad", label: "Calidad", icon: ShieldCheck, description: "Especificaciones y producto" },
  { value: "Almacén", label: "Almacén", icon: Warehouse, description: "Inventario y despacho" },
  { value: "Ventas locales", label: "Ventas locales", icon: ShoppingBag, description: "Pedido y atención en el país" },
  { value: "Ventas internacionales", label: "Ventas internacionales", icon: Globe, description: "Pedido y atención de exportación" },
];

const LEGACY_SALES_OPTION = { value: CLAIM_LEGACY_SALES_AREA, label: "Ventas", icon: ShoppingBag, description: "Registro anterior a la división" };

/** «Ventas» sin dividir solo se ofrece si la reclamación guardada ya la tiene. */
export function claimAreaOptions(savedAreas: CustomerClaim["affectedAreas"] | undefined) {
  return savedAreas?.includes(CLAIM_LEGACY_SALES_AREA) ? [...AREA_OPTIONS, LEGACY_SALES_OPTION] : AREA_OPTIONS;
}

const QUALITY_INTENT_OPTIONS = [
  {
    value: "fill" as const,
    label: "Completar Calidad ahora",
    icon: ShieldCheck,
    description: "Sección IV · respuesta, acción correctiva y cierre",
  },
  {
    value: "waive" as const,
    label: "No se requiere ahora",
    icon: CircleSlash,
    description: "Queda registrada la decisión; Calidad puede completar después",
  },
];

/** Sin permiso de tratar reclamaciones solo se puede dejar Calidad para después. */
export function qualityIntentOptions(canTreat: boolean) {
  return QUALITY_INTENT_OPTIONS.filter((option) => option.value !== "fill" || canTreat);
}

export const CLAIM_YES_NO_OPTIONS = [
  { value: "", label: "Sin responder" },
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
];

export const DEFECT_MOMENT_OPTIONS = CLAIM_DEFECT_MOMENTS.map((value) => ({ value, label: value }));

export const CURRENCY_OPTIONS = CLAIM_CURRENCIES.map((value) => ({ value, label: value }));

const plantCountryLabel = (code: Plant["country"]) => PLANT_COUNTRIES.find((c) => c.value === code)?.label ?? code;

/** Plantas activas y, en edición, también las ya ligadas aunque se hayan desactivado. */
export function plantTileOptions(plants: Plant[] | null, savedPlants: CustomerClaim["plants"] | undefined) {
  return (plants ?? [])
    .filter((plant) => plant.isActive || (savedPlants?.some((p) => p.id === plant.id) ?? false))
    .map((plant) => ({ value: String(plant.id), label: plant.name, icon: Factory, meta: plantCountryLabel(plant.country) }));
}
