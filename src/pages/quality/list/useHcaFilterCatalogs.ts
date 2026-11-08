import { useEffect, useMemo, useState } from "react";
import { fetchAllPages } from "../../../api/paging";
import { productLinesApi } from "../../../api/productLines";
import { settingsApi } from "../../../api/settings";
import type { Plant, ProductLine } from "../../../types/settings";

/** Plantas y líneas de producto para los filtros; si no cargan, el filtro queda solo con «todas». */
export function useHcaFilterCatalogs() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [productLines, setProductLines] = useState<ProductLine[]>([]);

  useEffect(() => {
    fetchAllPages<Plant>((page, size) => settingsApi.plants.list({ page, pageSize: size }))
      .then(setPlants)
      .catch(() => setPlants([]));

    fetchAllPages<ProductLine>((page, size) => productLinesApi.list({ page, pageSize: size }))
      .then(setProductLines)
      .catch(() => setProductLines([]));
  }, []);

  const plantOptions = useMemo(
    () => [{ value: "todas", label: "Todas las plantas" }, ...plants.map((p) => ({ value: String(p.id), label: p.name }))],
    [plants],
  );

  const productLineOptions = useMemo(
    () => [
      { value: "todas", label: "Todas las líneas de producto" },
      ...productLines.map((pl) => ({ value: String(pl.id), label: pl.name })),
    ],
    [productLines],
  );

  return { plantOptions, productLineOptions };
}
