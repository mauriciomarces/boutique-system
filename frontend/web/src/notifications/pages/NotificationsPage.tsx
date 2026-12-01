import { useCallback, useEffect, useMemo, useState } from "react";

import AdministrationLayout from "../../administration/components/AdministrationLayout";
import LogoutButton from "../../auth/components/LogoutButton";
import PaginationControls from "../../components/PaginationControls";
import usePagination from "../../hooks/usePagination";
import {
  getNotifications,
  getAnalysisDetail,
  markNotificationAsRead,
} from "../services/notificationsApi";
import type {
  AnalysisDetail,
  CorrelationEventDetail,
  Notification,
} from "../services/notificationsApi";
import { matchesLocalDateRange } from "../../utils/dateFilters";
import PageHeader from "../../components/PageHeader";
import useDialogAccessibility from "../../hooks/useDialogAccessibility";

function formatDate(value: string | null): string {
  if (!value) return "Sin fecha";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("es-BO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function readableMessage(notification: Notification): string {
  const message = notification.mensaje;
  if (notification.tipo !== "ANOMALIA_DETECTADA") return message;

  const withoutReference = message
    .replace(/\s*Referencia del análisis:\s*[^\s.]+\./i, "")
    .trim();

  if (/\bClasificación CART:\s*ANOMALO\b/i.test(message)) {
    return [
      "Se observó una actividad poco habitual que conviene revisar.",
      "El sistema relacionó varias acciones y encontró una combinación que merece confirmación.",
      "La alerta no demuestra fraude ni una conducta indebida.",
    ].join(" ");
  }

  if (/comportamiento clasificado como anómalo|Se detectó un comportamiento clasificado como ANOMALO/i.test(message)) {
    return [
      "Se observó una actividad poco habitual que conviene revisar.",
      "Varias operaciones coinciden con una señal automática de revisión.",
      "Es necesario confirmar si las acciones fueron esperadas.",
      "Esta alerta no demuestra fraude.",
    ].join(" ");
  }

  if (!message.includes("Clasificación CART:")) return withoutReference;

  const risk = message.match(/Nivel de riesgo:\s*([A-ZÁÉÍÓÚ]+)/i)?.[1];
  const eventCount = message.match(
    /Evidencia de eventos:\s*(\d+)\s+eventos relacionados/i,
  )?.[1];
  const signalLabels: Record<string, string> = {
    R1: "varios intentos fallidos de inicio de sesión",
    R2: "varias ventas anuladas",
    R3: "un movimiento de inventario relacionado con una venta",
    R5: "varias acciones administrativas",
  };
  const signals = Object.entries(signalLabels)
    .filter(([id]) => new RegExp(`(?:^|[;\\s])${id}: activada\\b`, "i").test(message))
    .map(([, label]) => label);
  const riskLabels: Record<string, string> = {
    ALTO: "alta",
    HIGH: "alta",
    MEDIO: "media",
    MEDIUM: "media",
    BAJO: "baja",
    LOW: "baja",
  };
  const riskLabel = risk ? riskLabels[risk.toUpperCase()] : undefined;

  return [
    "Se observó una actividad poco habitual que conviene revisar.",
    signals.length ? `Entre las señales observadas están: ${signals.join(", ")}.` : "",
    eventCount ? `Se revisaron ${eventCount} eventos relacionados.` : "",
    riskLabel ? `Prioridad de revisión: ${riskLabel}.` : "",
    "Esta alerta no demuestra fraude. Verifica si las acciones fueron esperadas.",
  ].filter(Boolean).join(" ");
}

function explainCorrelationRule(
  id: string,
  description: string,
  value: number,
): string {
  const labels: Record<string, string> = {
    R1: `Se registraron ${value} intentos fallidos de inicio de sesión en una ventana corta.`,
    R2: `Se registraron ${value} ventas anuladas en una ventana de treinta minutos.`,
    R3: value > 0
      ? `${value === 1 ? "Una salida" : `${value} salidas`} de inventario coincidió con una venta relacionada.`
      : "No se encontró una salida de inventario relacionada con una venta.",
    R4: "Hubo cambios de precio cercanos a operaciones de venta; este dato es contextual.",
    R5: `Se observaron ${value} acciones administrativas concentradas.`,
    R6: `${value} señales principales coincidieron al mismo tiempo.`,
  };
  return labels[id] ?? description;
}

function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [readFilter, setReadFilter] = useState<"TODAS" | "NUEVAS" | "LEIDAS">("TODAS");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);
  const [detail, setDetail] = useState<AnalysisDetail | null>(null);
  const [detailEvents, setDetailEvents] = useState<CorrelationEventDetail[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const closeDetail = useCallback(() => {
    setSelectedNotification(null);
    setDetail(null);
    setDetailEvents([]);
    setDetailError("");
  }, []);

  const notificationDialogRef =
    useDialogAccessibility(Boolean(selectedNotification), closeDetail);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las notificaciones.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.leido_en).length,
    [notifications],
  );
  const visibleNotifications = useMemo(
    () => {
      const term = search.trim().toLocaleLowerCase("es");
      return notifications.filter((item) => {
        const searchable = `${item.titulo} ${item.mensaje} ${item.tipo}`
          .toLocaleLowerCase("es");
        return (
          (readFilter === "TODAS" ||
            (readFilter === "NUEVAS" ? !item.leido_en : Boolean(item.leido_en))) &&
          (!typeFilter || item.tipo === typeFilter) &&
          (!term || searchable.includes(term)) &&
          matchesLocalDateRange(item.creado_en, from, to)
        );
      });
    },
    [notifications, readFilter, search, typeFilter, from, to],
  );
  const notificationPagination = usePagination(visibleNotifications);

  const handleMarkAsRead = async (id: string) => {
    setMarkingId(id);
    setError("");
    setNotice("");

    try {
      const updated = await markNotificationAsRead(id);

      setNotifications((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      );

      setNotice("Notificación marcada como leída.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la notificación.",
      );
    } finally {
      setMarkingId(null);
    }
  };

  const openDetail = async (notification: Notification) => {
    setSelectedNotification(notification);
    setDetail(null);
    setDetailEvents([]);
    setDetailError("");

    if (notification.tipo !== "ANOMALIA_DETECTADA") {
      setDetailError(
        "Esta notificación no está asociada a un análisis CART.",
      );
      return;
    }

    const referenceMatch = notification.mensaje.match(
      /Referencia del análisis:\s*([^\s.]+)/i,
    );
    const analysisId =
      referenceMatch?.[1] ??
      (notification.referencia_tipo === "ANALISIS_CART"
        ? notification.referencia_id
        : null);

    if (!analysisId) {
      setDetailError(
        "Esta notificación no contiene una referencia verificable al análisis.",
      );
      return;
    }

    setDetailLoading(true);
    try {
      const result = await getAnalysisDetail(analysisId);
      setDetail(result.analysis);
      setDetailEvents(result.events);
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "No se pudo consultar el detalle del análisis.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <AdministrationLayout
      sidebarOpen={sidebarOpen}
      onClose={() => setSidebarOpen(false)}
    >
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
        <main id="contenido-principal" className="min-w-0 flex-1">
          <PageHeader
            eyebrow="Administración"
            title="Notificaciones"
            description="Consulta los avisos asociados a tu cuenta."
            onOpenMenu={() => setSidebarOpen(true)}
            menuOpen={sidebarOpen}
            actions={
              <>
              <div className="rounded-2xl border theme-border px-5 py-3">
                <p className="text-sm theme-text-muted">Pendientes de lectura</p>
                <p className="mt-1 text-2xl font-semibold theme-text">
                  {unreadCount}
                </p>
              </div>
              <LogoutButton />
              </>
            }
          />

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              {notice}
            </div>
          )}

          <section className="rounded-2xl border theme-border bg-[var(--bg)] p-4 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold theme-text">
                Historial personal
              </h2>

              <button
                type="button"
                onClick={() => void loadNotifications()}
                disabled={loading}
                className="rounded-xl border theme-border px-4 py-2 text-sm theme-text transition hover:bg-[var(--bg-secondary)] disabled:opacity-50"
              >
                {loading ? "Actualizando..." : "Actualizar"}
              </button>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {([
                ["TODAS", "Todas"],
                ["NUEVAS", "No leídas"],
                ["LEIDAS", "Leídas"],
              ] as const).map(([value, label]) => {
                const count = value === "TODAS"
                  ? notifications.length
                  : value === "NUEVAS"
                    ? unreadCount
                    : notifications.length - unreadCount;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setReadFilter(value);
                      notificationPagination.setPage(1);
                    }}
                    aria-pressed={readFilter === value}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                      readFilter === value
                        ? "border-[var(--accent)] bg-[var(--bg-secondary)] theme-text"
                        : "theme-border theme-text-soft"
                    }`}
                  >
                    {label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  notificationPagination.setPage(1);
                }}
                placeholder="Buscar en título y mensaje"
                aria-label="Buscar notificaciones"
                className="w-full rounded-xl border theme-border bg-[var(--bg)] px-3 py-2 text-sm theme-text"
              />
              <select
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value);
                  notificationPagination.setPage(1);
                }}
                aria-label="Filtrar notificaciones por tipo"
                className="rounded-xl border theme-border bg-[var(--bg)] px-3 py-2 text-sm theme-text"
              >
                <option value="">Todos los tipos</option>
                {[...new Set(notifications.map((item) => item.tipo))]
                  .sort()
                  .map((type) => (
                    <option key={type} value={type}>{type.replaceAll("_", " ")}</option>
                  ))}
              </select>
              <label className="text-sm theme-text">
                Desde
                <input
                  type="date"
                  value={from}
                  onChange={(event) => {
                    setFrom(event.target.value);
                    notificationPagination.setPage(1);
                  }}
                  className="mt-1 w-full rounded-xl border theme-border bg-[var(--bg)] px-3 py-2"
                />
              </label>
              <label className="text-sm theme-text">
                Hasta
                <input
                  type="date"
                  value={to}
                  onChange={(event) => {
                    setTo(event.target.value);
                    notificationPagination.setPage(1);
                  }}
                  className="mt-1 w-full rounded-xl border theme-border bg-[var(--bg)] px-3 py-2"
                />
              </label>
            </div>

            <p className="mb-3 text-sm theme-text-muted">
              {visibleNotifications.length} de {notifications.length} notificaciones
            </p>
            {(search || typeFilter || from || to || readFilter !== "TODAS") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setTypeFilter("");
                  setFrom("");
                  setTo("");
                  setReadFilter("TODAS");
                  notificationPagination.setPage(1);
                }}
                className="mb-4 rounded-xl border theme-border px-4 py-2 text-sm theme-text"
              >
                Limpiar filtros
              </button>
            )}

            {loading ? (
              <p className="py-10 text-center theme-text-soft">
                Cargando notificaciones...
              </p>
            ) : notifications.length === 0 ? (
              <div className="py-12 text-center">
                <h3 className="font-medium theme-text">
                  No tienes notificaciones
                </h3>
                <p className="mt-2 text-sm theme-text-soft">
                  Los avisos asociados a tu cuenta aparecerán aquí.
                </p>
              </div>
            ) : visibleNotifications.length === 0 ? (
              <p className="py-10 text-center text-sm theme-text-soft">
                No hay notificaciones en esta vista.
              </p>
            ) : (
              <>
              <div className="space-y-3">
                {notificationPagination.pageItems.map((item) => (
                  <article
                    key={item.id}
                    className={`rounded-xl border p-4 transition ${
                      item.leido_en
                        ? "theme-border"
                        : "border-[var(--accent)] bg-[var(--bg-secondary)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold theme-text">
                            {item.titulo}
                          </h3>

                          {item.leido_en ? (
                            <span className="rounded-full border theme-border px-2 py-1 text-xs theme-text-muted">
                              Leída
                            </span>
                          ) : (
                            <span className="rounded-full bg-[var(--accent)] px-2 py-1 text-xs text-white">
                              Nueva
                            </span>
                          )}
                        </div>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 theme-text-soft">
                          {readableMessage(item)}
                        </p>

                        {item.tipo === "ANOMALIA_DETECTADA" && (
                          <p className="mt-3 text-xs font-medium text-amber-700">
                            Señal automatizada para revisión; no es una prueba de fraude.
                          </p>
                        )}

                        <p className="mt-3 text-xs theme-text-muted">
                          {formatDate(item.creado_en)}
                          {" · "}
                          {item.tipo.replaceAll("_", " ")}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        {item.tipo === "ANOMALIA_DETECTADA" && (
                          <button
                            type="button"
                            onClick={() => void openDetail(item)}
                            className="rounded-xl theme-button-dark px-3 py-2 text-sm font-semibold"
                          >
                            Ver detalles
                          </button>
                        )}
                        {!item.leido_en && (
                          <button
                            type="button"
                            onClick={() => void handleMarkAsRead(item.id)}
                            disabled={markingId !== null}
                            className="rounded-xl border theme-border px-3 py-2 text-sm theme-text transition hover:bg-[var(--bg-secondary)] disabled:opacity-50"
                          >
                            {markingId === item.id
                              ? "Guardando..."
                              : "Marcar como leída"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <PaginationControls
                page={notificationPagination.page}
                pageCount={notificationPagination.pageCount}
                pageSize={notificationPagination.pageSize}
                total={notificationPagination.total}
                onPageChange={notificationPagination.setPage}
                onPageSizeChange={notificationPagination.setPageSize}
              />
              </>
            )}
          </section>
          {selectedNotification && (
            <div
              className="fixed inset-0 z-[70] flex justify-end bg-black/40"
              role="presentation"
            >
              <section
                ref={notificationDialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-labelledby="notification-detail-title"
                className="h-full w-full max-w-3xl overflow-y-auto border-l theme-border bg-[var(--bg)] p-5 shadow-2xl sm:p-7"
              >
                <div className="sticky top-0 z-10 -mx-5 -mt-5 mb-5 flex items-start justify-between border-b theme-border bg-[var(--bg)] px-5 py-4 sm:-mx-7 sm:-mt-7 sm:px-7">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] theme-text-muted">
                      Trazabilidad del análisis
                    </p>
                    <h2
                      id="notification-detail-title"
                      className="mt-1 text-xl font-semibold theme-text"
                    >
                      {selectedNotification.titulo}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={closeDetail}
                    aria-label="Cerrar detalles"
                    className="min-h-10 rounded-xl border theme-border px-3 py-2 text-sm theme-text"
                  >
                    Cerrar
                  </button>
                </div>

                {detailLoading && (
                  <p role="status" className="py-10 text-center theme-text-soft">
                    Consultando la evidencia registrada...
                  </p>
                )}
                {detailError && (
                  <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
                    {detailError}
                  </div>
                )}

                {detail && (
                  <div className="space-y-5">
                    <section className="rounded-2xl border theme-border p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
                            Qué pasó
                          </p>
                          <h3 className="mt-2 text-lg font-semibold theme-text">
                            Esta actividad merece una revisión humana
                          </h3>
                        </div>
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          detail.classification.clasificacion === "ANOMALO"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}>
                          {detail.classification.clasificacion === "ANOMALO"
                            ? "Actividad poco habitual"
                            : "Actividad normal"}
                        </span>
                      </div>
                      <p className="mt-4 text-sm leading-6 theme-text-soft">
                        El sistema encontró una combinación de acciones que conviene confirmar.
                        Esto no demuestra fraude ni una conducta incorrecta.
                      </p>
                      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-xl border theme-border p-3">
                          <dt className="text-xs theme-text-muted">Analizado el</dt>
                          <dd className="mt-1 text-sm font-medium theme-text">{formatDate(detail.generated_at)}</dd>
                        </div>
                        <div className="rounded-xl border theme-border p-3">
                          <dt className="text-xs theme-text-muted">Acciones relacionadas</dt>
                          <dd className="mt-1 text-sm font-medium theme-text">{detailEvents.length || detail.event_ids.length}</dd>
                        </div>
                        <div className="rounded-xl border theme-border p-3">
                          <dt className="text-xs theme-text-muted">Estado</dt>
                          <dd className="mt-1 text-sm font-medium theme-text">{selectedNotification.leido_en ? "Revisada" : "Pendiente de revisión"}</dd>
                        </div>
                      </dl>
                    </section>

                    <section className="rounded-2xl border theme-border p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
                        Qué puedes verificar
                      </p>
                      <h3 className="mt-2 font-semibold theme-text">Origen y contexto</h3>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border theme-border p-3">
                          <p className="text-xs theme-text-muted">Usuario relacionado</p>
                          <p className="mt-1 text-sm font-medium theme-text">
                            {detail.usuario_id ?? "No identificado"}
                          </p>
                        </div>
                        <div className="rounded-xl border theme-border p-3">
                          <p className="text-xs theme-text-muted">Dispositivo</p>
                          <p className="mt-1 text-sm font-medium theme-text">No registrado</p>
                        </div>
                        <div className="rounded-xl border theme-border p-3">
                          <p className="text-xs theme-text-muted">IP registrada</p>
                          <p className="mt-1 text-sm font-medium theme-text">
                            {detailEvents.find((event) => event.ip)?.ip ?? "No registrada"}
                          </p>
                        </div>
                        <div className="rounded-xl border theme-border p-3">
                          <p className="text-xs theme-text-muted">Área del sistema</p>
                          <p className="mt-1 text-sm font-medium theme-text">
                            {[...new Set(detailEvents.map((event) => event.service))]
                              .join(", ") || "No disponible"}
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className="rounded-2xl border theme-border p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
                        En qué orden ocurrió
                      </p>
                      <h3 className="mt-2 font-semibold theme-text">Cronología de acciones</h3>
                      {detailEvents.length === 0 ? (
                        <p className="mt-3 text-sm theme-text-soft">No hay eventos asociados disponibles en el registro consultado.</p>
                      ) : (
                        <ol className="mt-4 space-y-3">
                          {detailEvents.map((event) => (
                            <li key={event.event_id} className="rounded-xl border theme-border p-4">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <p className="font-medium theme-text">{event.tipo_evento.replaceAll("_", " ")}</p>
                                <span className="text-xs theme-text-muted">{formatDate(event.timestamp)}</span>
                              </div>
                              <p className="mt-2 text-sm theme-text-soft">
                                Servicio: {event.service} · Resultado: {event.resultado}
                              </p>
                              <p className="mt-1 text-xs theme-text-muted">
                                Entidad: {event.entidad}
                                {event.entidad_id !== null ? ` #${event.entidad_id}` : ""}
                                {" · "}Usuario: {event.usuario_id ?? "No disponible"}
                              </p>
                              <p className="mt-2 break-all text-xs theme-text-muted">Evento: {event.event_id}</p>
                            </li>
                          ))}
                        </ol>
                      )}
                    </section>

                    <section className="rounded-2xl border theme-border p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand)]">
                        Por qué aparece esta alerta
                      </p>
                      <h3 className="mt-2 font-semibold theme-text">Señales encontradas</h3>
                      <p className="mt-3 text-sm leading-6 theme-text-soft">
                        El sistema relacionó acciones similares o repetidas y detectó una combinación
                        que necesita revisión. Cada señal se muestra con su condición real.
                      </p>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {Object.entries(detail.correlation.rules).map(([id, rule]) => (
                          <div key={id} className="rounded-xl border theme-border p-3">
                            <p className="text-sm font-semibold theme-text">{id}</p>
                            <p className="mt-1 text-xs theme-text-soft">
                              {explainCorrelationRule(id, rule.description, rule.value)}
                            </p>
                            <p className="mt-2 text-xs theme-text-muted">
                              {rule.fired ? "Se cumplió esta condición" : "No se cumplió esta condición"}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>

                    {detail.classification.recorrido_arbol?.pasos?.length ? (
                      <section className="rounded-2xl border theme-border p-5">
                        <details>
                          <summary className="cursor-pointer font-semibold theme-text">
                            Detalle técnico de la clasificación
                          </summary>
                          <p className="mt-3 text-sm theme-text-soft">
                            Esta sección conserva el recorrido exacto obtenido del modelo.
                            No reemplaza la explicación de revisión humana anterior.
                          </p>
                          <ol className="mt-4 space-y-3">
                            {detail.classification.recorrido_arbol.pasos.map((step) => (
                              <li key={step.numero} className="rounded-xl border theme-border p-4">
                                <p className="text-sm font-medium theme-text">
                                  Variable técnica: {step.variable}
                                </p>
                                <p className="mt-1 text-xs theme-text-muted">
                                  Valor observado: {step.valor} · Resultado: {step.condicion_satisfecha ? "sí" : "no"}
                                </p>
                              </li>
                            ))}
                          </ol>
                        </details>
                      </section>
                    ) : (
                      <section className="rounded-2xl border theme-border p-5">
                        <h3 className="font-semibold theme-text">Detalle técnico</h3>
                        <p className="mt-3 text-sm theme-text-soft">
                          El recorrido exacto del modelo no está disponible en esta notificación.
                        </p>
                      </section>
                    )}

                    <details className="rounded-2xl border theme-border p-5">
                      <summary className="cursor-pointer font-semibold theme-text">
                        Variables técnicas utilizadas por CART
                      </summary>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {Object.entries(detail.correlation.features).map(([name, value]) => (
                          <div key={name} className="rounded-xl border theme-border p-3">
                            <p className="break-all text-xs font-semibold theme-text">{name}</p>
                            <p className="mt-1 text-sm theme-text-soft">Valor observado: {value}</p>
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </AdministrationLayout>
  );
}

export default NotificationsPage;