import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { assignmentsApi } from "../api/assignments";
import { useEmailCounts } from "../context/useEmailCounts";

/** Asignaciones pendientes sin abrir, para el contador del menú. */
export function useAssignmentUnread() {
  const [unread, setUnread] = useState(0);
  const { onNotification, onNotificationsChanged } = useEmailCounts();
  const { pathname } = useLocation();

  const refresh = useCallback(() => {
    assignmentsApi
      .unread()
      .then((result) => setUnread(result.total))
      .catch(() => undefined);
  }, []);

  // Al cambiar de pantalla se corrige lo que se cerró o reasignó sin generar aviso.
  useEffect(refresh, [refresh, pathname]);
  useEffect(() => onNotification(refresh), [onNotification, refresh]);
  useEffect(() => onNotificationsChanged(refresh), [onNotificationsChanged, refresh]);

  return unread;
}
