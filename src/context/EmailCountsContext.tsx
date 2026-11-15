import { setUnreadBadge } from "../lib/documentTitle";
import { HubConnectionBuilder, HubConnectionState, LogLevel, type HubConnection } from "@microsoft/signalr";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { refreshSession } from "../api/client";
import { emailsApi } from "../api/emails";
import { tokenStore } from "../api/tokenStore";
import { API_URL } from "../lib/env";
import { decodeAccessToken } from "../lib/jwt";
import { getViewRegion } from "../lib/regionView";
import type {
  AppNotification,
  ComposingPresence,
  EmailAssignment,
  EmailFolderCounts,
  InboxArrival,
  TicketAssignmentNotice,
  TicketNewMessageNotice,
  TicketSlaNotice,
  TicketStatusChangeNotice,
} from "../types/api";
import {
  EmailCountsContext,
  type ArrivalListener,
  type AssignmentListener,
  type ComposingListener,
  type Listener,
  type NotificationListener,
  type TicketAssignmentListener,
  type TicketNewMessageListener,
  type TicketSlaListener,
  type TicketStatusChangeListener,
} from "./useEmailCounts";
import { useCurrentRegion } from "../hooks/useCurrentRegion";
import { useViewRegion } from "../hooks/useViewRegion";


/** Un token a punto de vencer no sirve para negociar: se rota antes de entregarlo al hub. */
const TOKEN_MARGIN_MS = 30_000;

/** Reintentos del arranque cuando el hub no responde: 2 s que se duplican hasta 30 s. */
const RETRY_MIN_MS = 2_000;
const RETRY_MAX_MS = 30_000;
const REGION_REFRESH_MS = 60_000;

async function freshAccessToken(): Promise<string> {
  const current = tokenStore.getAccessToken();
  const exp = current ? decodeAccessToken(current)?.exp : undefined;
  const expiresSoon = exp === undefined || exp * 1000 - Date.now() < TOKEN_MARGIN_MS;

  if (expiresSoon) await refreshSession();
  return tokenStore.getAccessToken() ?? "";
}

/** Contadores del menu y canal en vivo: viven arriba porque los comparten la barra y la bandeja. */
export function EmailCountsProvider({ children }: { children: ReactNode }) {
  // Los contadores guardan la región con que se pidieron: viendo otra, no se muestran los de la anterior.
  const [stored, setStored] = useState<{ view: string | null; counts: EmailFolderCounts } | null>(null);
  const setCounts = useCallback((next: EmailFolderCounts) => setStored({ view: getViewRegion(), counts: next }), []);
  const listeners = useRef(new Set<Listener>());
  const arrivalListeners = useRef(new Set<ArrivalListener>());
  const assignmentListeners = useRef(new Set<AssignmentListener>());
  const composingListeners = useRef(new Set<ComposingListener>());
  // Un supervisor recibe los avisos de todas las regiones: solo suenan los de la que está viendo (fase 4).
  const { region } = useCurrentRegion();
  const viewRegion = useViewRegion();
  const counts = stored?.view === viewRegion ? stored.counts : null;
  const regionIdRef = useRef<number | null>(null);
  const regionCodeRef = useRef<string | null>(null);
  useEffect(() => {
    regionIdRef.current = region?.id ?? null;
    regionCodeRef.current = region?.code ?? null;
  }, [region?.id, region?.code]);
  const ticketChangeListeners = useRef(new Set<Listener>());
  const ticketAssignListeners = useRef(new Set<TicketAssignmentListener>());
  const ticketStatusListeners = useRef(new Set<TicketStatusChangeListener>());
  const ticketMessageListeners = useRef(new Set<TicketNewMessageListener>());
  const ticketSlaListeners = useRef(new Set<TicketSlaListener>());
  const notificationListeners = useRef(new Set<NotificationListener>());
  const notificationChangeListeners = useRef(new Set<Listener>());
  const connectionRef = useRef<HubConnection | null>(null);

  // Solo cuenta la última petición: una que salió antes de cambiar de región no pisa los contadores nuevos.
  const requestRef = useRef(0);
  const refresh = useCallback(() => {
    const request = ++requestRef.current;
    const view = getViewRegion();
    emailsApi
      .counts()
      .then((next) => {
        if (request === requestRef.current) setStored({ view, counts: next });
      })
      .catch(() => undefined);
  }, []);

  const onInboxChanged = useCallback((listener: Listener) => {
    listeners.current.add(listener);
    return () => listeners.current.delete(listener) as unknown as void;
  }, []);

  const onInboxReceived = useCallback((listener: ArrivalListener) => {
    arrivalListeners.current.add(listener);
    return () => arrivalListeners.current.delete(listener) as unknown as void;
  }, []);

  const onInboxAssigned = useCallback((listener: AssignmentListener) => {
    assignmentListeners.current.add(listener);
    return () => assignmentListeners.current.delete(listener) as unknown as void;
  }, []);

  const onComposing = useCallback((listener: ComposingListener) => {
    composingListeners.current.add(listener);
    return () => composingListeners.current.delete(listener) as unknown as void;
  }, []);

  const onTicketsChanged = useCallback((listener: Listener) => {
    ticketChangeListeners.current.add(listener);
    return () => ticketChangeListeners.current.delete(listener) as unknown as void;
  }, []);

  const onTicketAssigned = useCallback((listener: TicketAssignmentListener) => {
    ticketAssignListeners.current.add(listener);
    return () => ticketAssignListeners.current.delete(listener) as unknown as void;
  }, []);

  const onTicketStatusChanged = useCallback((listener: TicketStatusChangeListener) => {
    ticketStatusListeners.current.add(listener);
    return () => ticketStatusListeners.current.delete(listener) as unknown as void;
  }, []);

  const onTicketNewMessage = useCallback((listener: TicketNewMessageListener) => {
    ticketMessageListeners.current.add(listener);
    return () => ticketMessageListeners.current.delete(listener) as unknown as void;
  }, []);

  const onTicketSlaAlert = useCallback((listener: TicketSlaListener) => {
    ticketSlaListeners.current.add(listener);
    return () => ticketSlaListeners.current.delete(listener) as unknown as void;
  }, []);

  const onNotification = useCallback((listener: NotificationListener) => {
    notificationListeners.current.add(listener);
    return () => notificationListeners.current.delete(listener) as unknown as void;
  }, []);

  const onNotificationsChanged = useCallback((listener: Listener) => {
    notificationChangeListeners.current.add(listener);
    return () => notificationChangeListeners.current.delete(listener) as unknown as void;
  }, []);

  // Si el canal esta caido el aviso se pierde: es una cortesia, no un dato.
  const setComposing = useCallback((emailId: number, active: boolean) => {
    const connection = connectionRef.current;
    if (connection?.state !== HubConnectionState.Connected) return;
    connection.invoke("SetComposing", emailId, active).catch(() => undefined);
  }, []);

  const whoIsComposing = useCallback(async (emailId: number) => {
    const connection = connectionRef.current;
    if (connection?.state !== HubConnectionState.Connected) return [];
    try {
      return (await connection.invoke<ComposingPresence[]>("WhoIsComposing", emailId)) ?? [];
    } catch {
      return [];
    }
  }, []);

  // Otra región, otros contadores: se piden de nuevo (cuarta auditoría).
  useEffect(() => {
    refresh();
  }, [viewRegion, refresh]);

  // El titulo de la pestana cuenta lo que hay sin leer: se ve desde cualquier otra ventana.
  useEffect(() => {
    setUnreadBadge(counts?.inbox.unread ?? 0);

    return () => setUnreadBadge(0);
  }, [counts]);

  useEffect(() => {
    function announce() {
      refresh();
      listeners.current.forEach((listener) => listener());
    }

    // Suena solo lo de la región que se ve: la propia sale del token; la vista, de su región ya cargada (mientras carga, nada).
    function expectedRegionId(): number | null {
      const view = getViewRegion();
      if (view) return regionCodeRef.current === view ? regionIdRef.current : null;
      const own = Number(decodeAccessToken(tokenStore.getAccessToken() ?? "")?.region);
      return Number.isFinite(own) && own > 0 ? own : regionIdRef.current;
    }

    function received(arrival: InboxArrival) {
      if (arrival.regionId && arrival.regionId !== expectedRegionId()) return;
      arrivalListeners.current.forEach((listener) => listener(arrival));
    }

    function assigned(assignment: EmailAssignment) {
      assignmentListeners.current.forEach((listener) => listener(assignment));
    }

    function composing(presence: ComposingPresence) {
      composingListeners.current.forEach((listener) => listener(presence));
    }

    function ticketChanged() {
      ticketChangeListeners.current.forEach((listener) => listener());
    }

    function ticketAssigned(notice: TicketAssignmentNotice) {
      ticketAssignListeners.current.forEach((listener) => listener(notice));
    }

    function ticketStatusChanged(notice: TicketStatusChangeNotice) {
      ticketStatusListeners.current.forEach((listener) => listener(notice));
    }

    function ticketNewMessage(notice: TicketNewMessageNotice) {
      ticketMessageListeners.current.forEach((listener) => listener(notice));
    }

    function ticketSlaAlert(notice: TicketSlaNotice) {
      ticketSlaListeners.current.forEach((listener) => listener(notice));
    }

    function notificationArrived(notification: AppNotification) {
      notificationListeners.current.forEach((listener) => listener(notification));
    }

    function notificationsChanged() {
      notificationChangeListeners.current.forEach((listener) => listener());
    }

    // Sin fijar transporte: si el WebSocket no pasa por el proxy, SignalR baja a SSE o long polling solo.
    const connection = new HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/inbox`, { accessTokenFactory: freshAccessToken })
      .withAutomaticReconnect([0, 2000, 10000, 30000, 60000])
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on("inbox:changed", announce);
    connection.on("inbox:received", received);
    connection.on("inbox:assigned", assigned);
    connection.on("inbox:composing", composing);
    connection.on("tickets:changed", ticketChanged);
    connection.on("tickets:assigned", ticketAssigned);
    connection.on("tickets:status_changed", ticketStatusChanged);
    connection.on("tickets:new_message", ticketNewMessage);
    connection.on("tickets:sla_alert", ticketSlaAlert);
    connection.on("notifications:new", notificationArrived);
    connection.on("notifications:changed", notificationsChanged);

    // Mientras estuvo caido pudo entrar correo o haber cambios en tickets: al volver se recarga sin esperar el proximo aviso.
    connection.onreconnected(() => {
      announce();
      ticketChanged();
      notificationsChanged();
    });

    let mounted = true;
    let retryDelay = RETRY_MIN_MS;
    let retryTimer: number | null = null;

    // El arranque y cada caida definitiva (agotados los reintentos automaticos) vuelven a intentar con espera creciente.
    function scheduleStart() {
      if (!mounted || retryTimer !== null) return;
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        void start();
      }, retryDelay);
      retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS);
    }

    async function start() {
      if (!mounted || connection.state !== HubConnectionState.Disconnected) return;
      try {
        await connection.start();
        retryDelay = RETRY_MIN_MS;
        announce();
        ticketChanged();
        notificationsChanged();
      } catch {
        scheduleStart();
      }
    }

    connection.onclose(() => {
      if (mounted) scheduleStart();
    });

    // Cada minuto el servidor recalcula los grupos de región: quien deja de supervisar no sigue recibiendo avisos de la otra región.
    const regionsTimer = window.setInterval(() => {
      if (connection.state === HubConnectionState.Connected) void connection.invoke("RefreshRegions").catch(() => undefined);
    }, REGION_REFRESH_MS);

    connectionRef.current = connection;
    void start();

    return () => {
      mounted = false;
      window.clearInterval(regionsTimer);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      connection.off("inbox:changed", announce);
      connection.off("inbox:received", received);
      connection.off("inbox:assigned", assigned);
      connection.off("inbox:composing", composing);
      connection.off("tickets:changed", ticketChanged);
      connection.off("tickets:assigned", ticketAssigned);
      connection.off("tickets:status_changed", ticketStatusChanged);
      connection.off("tickets:new_message", ticketNewMessage);
      connection.off("tickets:sla_alert", ticketSlaAlert);
      connection.off("notifications:new", notificationArrived);
      connection.off("notifications:changed", notificationsChanged);
      connectionRef.current = null;
      void connection.stop();
    };
  }, [refresh]);

  return (
    <EmailCountsContext.Provider
      value={{
        counts,
        setFolderCounts: setCounts,
        refresh,
        onInboxChanged,
        onInboxReceived,
        onInboxAssigned,
        onComposing,
        setComposing,
        whoIsComposing,
        onTicketsChanged,
        onTicketAssigned,
        onTicketStatusChanged,
        onTicketNewMessage,
        onTicketSlaAlert,
        onNotification,
        onNotificationsChanged,
      }}
    >
      {children}
    </EmailCountsContext.Provider>
  );
}
