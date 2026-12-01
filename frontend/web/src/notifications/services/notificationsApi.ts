export interface Notification {
  id: string;
  usuario_id: string;
  tipo: string;
  titulo: string;
  mensaje: string;
  canal: string;
  estado: string;
  referencia_tipo: string | null;
  referencia_id: string | null;
  enviado_en: string | null;
  leido_en: string | null;
  creado_en: string;
}

export interface CorrelationEventDetail {
  event_id: string;
  service: string;
  usuario_id: number | null;
  tipo_evento: string;
  entidad: string;
  entidad_id: number | string | null;
  timestamp: string;
  resultado: "EXITOSO" | "FALLIDO";
  ip?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface AnalysisDetail {
  analysis_id: string;
  generated_at: string;
  interval: { from: string; to: string };
  usuario_id: number | null;
  event_ids: string[];
  correlation: {
    features: Record<string, number>;
    rules: Record<string, {
      description: string;
      fired: boolean;
      value: number;
    }>;
    sequences?: Record<string, unknown>;
    relations?: Record<string, unknown>;
  };
  classification: {
    clasificacion: "NORMAL" | "ANOMALO";
    nivel_riesgo: string;
    probabilidad?: number;
    probability_semantics: string;
    model_version: string;
    factores: string[];
    camino_arbol: string[];
    recorrido_arbol?: {
      pasos: Array<{
        numero: number;
        variable: string;
        valor: number;
        umbral: number;
        condicion: string;
        condicion_satisfecha: boolean;
        rama: "izquierda" | "derecha";
      }>;
      hoja: {
        nodo: number;
        clasificacion: "NORMAL" | "ANOMALO";
        muestras_entrenamiento: number;
      };
    };
  };
}

const API_BASE_URL = "/api/notifications";

function getAccessToken(): string | null {
  return localStorage.getItem("sposabella_access_token");
}

async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAccessToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error ||
        data?.message ||
        "No se pudo completar la operación.",
    );
  }

  return data as T;
}

export async function getNotifications(): Promise<Notification[]> {
  const data = await request<unknown>(API_BASE_URL);

  if (Array.isArray(data)) {
    return data as Notification[];
  }

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    if (Array.isArray(record.data)) {
      return record.data as Notification[];
    }

    if (Array.isArray(record.value)) {
      return record.value as Notification[];
    }
  }

  return [];
}

export async function markNotificationAsRead(
  id: string,
): Promise<Notification> {
  return request<Notification>(
    `${API_BASE_URL}/${encodeURIComponent(id)}/read`,
    { method: "PATCH" },
  );
}

async function requestAnalysis<T>(url: string): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.error ||
      data?.message ||
      "No se pudo consultar el detalle del análisis.",
    );
  }
  return data as T;
}

export async function getAnalysisDetail(
  analysisId: string,
): Promise<{
  analysis: AnalysisDetail;
  events: CorrelationEventDetail[];
}> {
  const tracePayload = await requestAnalysis<{ analyses: AnalysisDetail[] }>(
    "/api/correlation/analyses",
  );
  const analysis = tracePayload.analyses.find(
    (item) => item.analysis_id === analysisId,
  );
  if (!analysis) {
    throw new Error("No se encontró el análisis asociado a esta notificación.");
  }

  const params = new URLSearchParams();
  params.set("limit", "500");
  if (analysis.usuario_id !== null) {
    params.set("usuario_id", String(analysis.usuario_id));
  }
  params.set("from", analysis.interval.from);
  params.set("to", analysis.interval.to);

  const eventPayload = await requestAnalysis<{
    count: number;
    events: CorrelationEventDetail[];
  }>(`/api/correlation/events?${params.toString()}`);
  const eventIds = new Set(analysis.event_ids);
  const events = eventPayload.events
    .filter((event) => eventIds.has(event.event_id))
    .sort((left, right) =>
      left.timestamp.localeCompare(right.timestamp) ||
      left.event_id.localeCompare(right.event_id),
    );

  return { analysis, events };
}