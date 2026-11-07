import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useEmailCounts } from "../../context/useEmailCounts";
import {
  playChime,
  readPrefs,
  showArrival,
  showAssignment,
  showStoredNotification,
  showTicketAssignment,
  showTicketSlaAlert,
} from "../../lib/notifications";

/** Escucha eventos en vivo de correos, tickets y tareas para notificaciones. */
export function InboxAlerts() {
  const { onInboxReceived, onInboxAssigned, onTicketAssigned, onTicketSlaAlert, onNotification } =
    useEmailCounts();
  const navigate = useNavigate();

  // Sin evento propio en vivo: suenan la asignación de tareas y el escalamiento que recibe el responsable.
  useEffect(
    () =>
      onNotification((notice) => {
        if (notice.kind !== "TaskAssigned" && notice.kind !== "TicketEscalated") return;

        const prefs = readPrefs();
        if (prefs.sound) playChime();

        const away = document.visibilityState !== "visible" || !document.hasFocus();
        if (prefs.desktop && away) {
          showStoredNotification(notice, () => {
            window.focus();
            navigate(notice.link);
          });
        }
      }),
    [onNotification, navigate],
  );

  useEffect(
    () =>
      onInboxReceived((arrival) => {
        // Lo que cae en la papelera no merece un aviso.
        if (arrival.folder === "Trash") return;

        const prefs = readPrefs();
        if (prefs.sound) playChime();

        // Con la pestana a la vista el aviso del sistema estorba: la bandeja ya se refresca sola.
        const away = document.visibilityState !== "visible" || !document.hasFocus();
        if (prefs.desktop && away) {
          showArrival(arrival, () => {
            window.focus();
            navigate(`/bandeja?correo=${arrival.emailId}`);
          });
        }
      }),
    [onInboxReceived, navigate],
  );

  useEffect(
    () =>
      onInboxAssigned((assignment) => {
        const prefs = readPrefs();
        if (prefs.sound) playChime();

        const away = document.visibilityState !== "visible" || !document.hasFocus();
        if (prefs.desktop && away) {
          showAssignment(assignment, () => {
            window.focus();
            navigate(`/bandeja?correo=${assignment.emailId}`);
          });
        }
      }),
    [onInboxAssigned, navigate],
  );

  useEffect(
    () =>
      onTicketAssigned((notice) => {
        const prefs = readPrefs();
        if (prefs.sound) playChime();

        const away = document.visibilityState !== "visible" || !document.hasFocus();
        if (prefs.desktop && away) {
          showTicketAssignment(notice, () => {
            window.focus();
            navigate(`/tickets/${notice.ticketId}`);
          });
        }
      }),
    [onTicketAssigned, navigate],
  );

  useEffect(
    () =>
      onTicketSlaAlert((notice) => {
        // A todo el departamento llega solo el identificador; el aviso con detalle es para quien tiene el ticket.
        if (!notice.noticeType && !notice.subject) return;

        const prefs = readPrefs();
        if (prefs.sound) playChime();

        const away = document.visibilityState !== "visible" || !document.hasFocus();
        if (prefs.desktop && away) {
          showTicketSlaAlert(notice, () => {
            window.focus();
            navigate(`/tickets/${notice.ticketId}`);
          });
        }
      }),
    [onTicketSlaAlert, navigate],
  );

  return null;
}
