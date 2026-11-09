import { useEffect, useMemo, useState } from "react";
import { cannedCategoriesApi } from "../../../api/canned";
import type { CategoriaResponseItem } from "../../../types/api";
import { getCategoryBadgeClasses } from "../cannedHelpers";

/** Catálogo de categorías, la selección actual y el estilo de su distintivo. */
export function useStudioCategories(initialCategoryId: number | null, initialCategory: string) {
  const [dbCategories, setDbCategories] = useState<CategoriaResponseItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(initialCategoryId);
  const [categoryName, setCategoryName] = useState(initialCategory || "General");

  // Cargar categorías del catálogo de base de datos
  function loadCategories() {
    cannedCategoriesApi
      .listAll()
      .then((data) => {
        setDbCategories(data);
        if (selectedCategoryId) {
          const match = data.find((c) => c.id === selectedCategoryId);
          if (match) setCategoryName(match.name);
        } else if (initialCategory && initialCategory !== "General") {
          const match = data.find((c) => c.name.toLowerCase() === initialCategory.toLowerCase());
          if (match) {
            setSelectedCategoryId(match.id);
            setCategoryName(match.name);
          }
        }
      })
      .catch(() => {});
  }

  useEffect(loadCategories, []);

  // Estilo del distintivo
  const currentCategoryColor = useMemo(() => {
    return dbCategories.find((c) => c.id === selectedCategoryId)?.color;
  }, [dbCategories, selectedCategoryId]);

  const badgeStyle = getCategoryBadgeClasses(categoryName, currentCategoryColor);

  return {
    dbCategories,
    selectedCategoryId,
    setSelectedCategoryId,
    categoryName,
    setCategoryName,
    badgeStyle,
    loadCategories,
  };
}
