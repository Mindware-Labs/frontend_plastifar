import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../../api/client";
import { permissionsApi } from "../../../api/permissions";
import type { PermissionMatrixResponse } from "../../../types/permissions";

/** Catálogo completo de permisos en caché para el drawer. */
export function useRolePermissionsCatalog() {
  const [matrix, setMatrix] = useState<PermissionMatrixResponse | null>(null);
  const [matrixError, setMatrixError] = useState<string | null>(null);

  // Antes el fallo se tragaba en silencio y el drawer giraba para siempre.
  const loadMatrix = useCallback(() => {
    setMatrixError(null);
    permissionsApi
      .matrix()
      .then(setMatrix)
      .catch((err: unknown) =>
        setMatrixError(
          err instanceof ApiError ? err.message : "No se pudo cargar el catálogo de permisos",
        ),
      );
  }, []);

  useEffect(() => {
    loadMatrix();
  }, [loadMatrix]);

  return { matrix, setMatrix, matrixError, loadMatrix };
}
