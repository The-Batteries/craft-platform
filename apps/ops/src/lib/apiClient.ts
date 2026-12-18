import type {
  AgentApplyActionInput,
  AgentExecutionResultDto,
  AiAgentDto,
  ApiEnvelope,
  AuthSessionDto,
  AuthStatusDto,
  BootstrapMetadataResponse,
  CorpusEntryDto,
  DashboardSnapshotResponse,
  DecisionAuditDto,
  DivineCorpusOverviewResponse,
  DomainId,
  EngineeringProviderDto,
  EnterpriseGovernanceOverview,
  FieldAuditLogDto,
  GateRunReport,
  GetViewsResponse,
  IrCronDto,
  IrModelAccessDto,
  IrModelSummaryDto,
  IrModuleDto,
  IrRuleDto,
  IrSequenceDto,
  MailActivityDto,
  MailMessageDto,
  NotificationDto,
  OnchangeResponse,
  One2manyCommand,
  ReadGroupRequest,
  ReadGroupResponse,
  RecordDetailResponse,
  ResGroupDto,
  ResUserDto,
  StreamEventDto,
  WebSaveRequest,
  WebSearchReadRequest,
  WebSearchReadResponse,
  WorkItemScoreInput,
  WorkItemScoreResult,
  WorkspaceDto,
} from '@craft/contract';

const API_BASE = '/api/v1';

// Strictly in-memory session state (never persisted in localStorage/sessionStorage)
let sessionToken: string | null = null;
let activeCompanyId = 'rocksoul-dx';
let onUnauthorizedHandler: (() => void) | null = null;

function buildHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (sessionToken) {
    headers.set('Authorization', `Bearer ${sessionToken}`);
  }
  if (activeCompanyId) {
    headers.set('X-Craft-Company-Id', activeCompanyId);
  }
  return headers;
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: buildHeaders(init?.headers),
  });

  if (res.status === 401 && !path.startsWith('/auth/')) {
    onUnauthorizedHandler?.();
  }

  const body = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !body.ok) {
    const msg =
      !body.ok && body.error?.message
        ? body.error.message
        : `Request failed with status ${res.status}`;
    throw new Error(msg);
  }
  return body.data;
}

async function downloadAuthenticatedFile(path: string, filename: string): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: buildHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const apiClient = {
  setSessionToken(token: string | null) {
    sessionToken = token;
  },
  getSessionToken(): string | null {
    return sessionToken;
  },
  setActiveCompanyId(companyId: string) {
    activeCompanyId = companyId;
  },
  getActiveCompanyId(): string {
    return activeCompanyId;
  },
  setOnUnauthorized(handler: (() => void) | null) {
    onUnauthorizedHandler = handler;
  },

  // -------------------- Authentication --------------------
  getAuthStatus: () => requestJson<AuthStatusDto>('/auth/status'),

  claimInitialAdmin: async (payload: {
    login: string;
    name: string;
    password: string;
    companyId?: string;
  }) => {
    const session = await requestJson<AuthSessionDto>('/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    sessionToken = session.token;
    activeCompanyId = session.env.companyId;
    return session;
  },

  login: async (payload: {
    login: string;
    password: string;
    companyId?: string;
  }) => {
    const session = await requestJson<AuthSessionDto>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    sessionToken = session.token;
    activeCompanyId = session.env.companyId;
    return session;
  },

  demoLogin: async (payload?: { login?: string; companyId?: string }) => {
    const session = await requestJson<AuthSessionDto>('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
    sessionToken = session.token;
    activeCompanyId = session.env.companyId;
    return session;
  },

  logout: async () => {
    try {
      await requestJson<{ signedOut: boolean }>('/auth/logout', { method: 'POST' });
    } finally {
      sessionToken = null;
    }
  },

  // -------------------- Metadata & Odoo Web RPC --------------------
  getBootstrap: () => requestJson<BootstrapMetadataResponse>('/meta/bootstrap'),

  getDashboard: () => requestJson<DashboardSnapshotResponse>('/dashboard'),

  getViews: (model: string) =>
    requestJson<GetViewsResponse>(`/orm/${encodeURIComponent(model)}/get_views`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  webSearchRead: (model: string, req: WebSearchReadRequest = {}) =>
    requestJson<WebSearchReadResponse>(
      `/orm/${encodeURIComponent(model)}/web_search_read`,
      {
        method: 'POST',
        body: JSON.stringify(req),
      },
    ),

  readRecord: (model: string, id: string) =>
    requestJson<RecordDetailResponse>(
      `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(id)}`,
    ),

  webSave: (model: string, payload: WebSaveRequest) =>
    requestJson<{
      record?: Record<string, unknown>;
      one2many?: Record<string, Record<string, unknown>[]>;
    }>(`/orm/${encodeURIComponent(model)}/web_save`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  onchange: (
    model: string,
    payload: {
      id?: string | null;
      values: Record<string, unknown>;
      one2many?: Record<string, One2manyCommand[]>;
      changedField?: string;
    },
  ) =>
    requestJson<OnchangeResponse>(`/orm/${encodeURIComponent(model)}/onchange`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  readGroup: (model: string, req: ReadGroupRequest) =>
    requestJson<ReadGroupResponse>(`/orm/${encodeURIComponent(model)}/read_group`, {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  unlinkOrArchive: (
    model: string,
    ids: string[],
    mode: 'archive' | 'unlink' = 'archive',
  ) =>
    requestJson<{ processedIds: string[] }>(
      `/orm/${encodeURIComponent(model)}/unlink`,
      {
        method: 'POST',
        body: JSON.stringify({ ids, mode }),
      },
    ),

  postChatterMessage: (model: string, id: string, body: string) =>
    requestJson<MailMessageDto>(
      `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(id)}/chatter`,
      {
        method: 'POST',
        body: JSON.stringify({ body, messageType: 'comment' }),
      },
    ),

  scheduleActivity: (
    model: string,
    id: string,
    input: {
      activityType: string;
      summary: string;
      dueDate: string;
      note?: string;
      assignedUserName?: string;
    },
  ) =>
    requestJson<MailActivityDto>(
      `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(id)}/activities`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    ),

  listRecords: (model: string) =>
    requestJson<Record<string, unknown>[]>(
      `/models/${encodeURIComponent(model)}/records`,
    ),

  createRecord: (model: string, payload: Record<string, unknown>) =>
    requestJson<Record<string, unknown>>(
      `/models/${encodeURIComponent(model)}/records`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  executeAction: (
    model: string,
    recordId: string,
    actionName: string,
    payload: Record<string, unknown> = {},
  ) =>
    requestJson<Record<string, unknown>>(
      `/models/${encodeURIComponent(model)}/records/${encodeURIComponent(recordId)}/actions/${encodeURIComponent(actionName)}`,
      {
        method: 'POST',
        body: JSON.stringify({ payload }),
      },
    ),

  // -------------------- Administration --------------------
  listUsers: () => requestJson<ResUserDto[]>('/admin/users'),
  listGroups: () => requestJson<ResGroupDto[]>('/admin/groups'),
  createUser: (payload: {
    login: string;
    name: string;
    email: string;
    password?: string;
    companyId: string;
    allowedCompanyIds: string[];
    groupXmlIds: string[];
  }) =>
    requestJson<ResUserDto>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    id: string,
    payload: {
      name?: string;
      companyId?: string;
      allowedCompanyIds?: string[];
      groupXmlIds?: string[];
      active?: boolean;
      password?: string;
    },
  ) =>
    requestJson<ResUserDto>(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listAccessControls: () => requestJson<IrModelAccessDto[]>('/admin/access'),
  updateAccessControl: (
    id: string,
    payload: {
      permRead: boolean;
      permWrite: boolean;
      permCreate: boolean;
      permUnlink: boolean;
    },
  ) =>
    requestJson<IrModelAccessDto>(`/admin/access/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listRules: () => requestJson<IrRuleDto[]>('/admin/rules'),
  listSequences: () => requestJson<IrSequenceDto[]>('/admin/sequences'),
  updateSequence: (
    id: string,
    payload: { prefix?: string; padding?: number; numberNext?: number; active?: boolean },
  ) =>
    requestJson<IrSequenceDto>(`/admin/sequences/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listCrons: () => requestJson<IrCronDto[]>('/admin/crons'),
  runCronJob: (id: string) =>
    requestJson<IrCronDto>(`/admin/crons/${encodeURIComponent(id)}/run`, {
      method: 'POST',
    }),
  listModules: () => requestJson<IrModuleDto[]>('/admin/modules'),
  listIrModels: () => requestJson<IrModelSummaryDto[]>('/admin/ir-models'),

  // -------------------- Workspaces, Governance, Corpus & Audit --------------------
  createWorkspace: (name: string, icon: WorkspaceDto['icon']) =>
    requestJson<WorkspaceDto>('/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name, icon }),
    }),

  toggleProvider: (id: string) =>
    requestJson<EngineeringProviderDto[]>(
      `/engineering/providers/${encodeURIComponent(id)}/toggle`,
      { method: 'POST' },
    ),

  markAllNotificationsRead: () =>
    requestJson<NotificationDto[]>('/notifications/read-all', {
      method: 'POST',
    }),

  resetDemoData: () =>
    requestJson<DashboardSnapshotResponse>('/system/reset', {
      method: 'POST',
    }),

  getGovernanceOverview: () =>
    requestJson<EnterpriseGovernanceOverview>('/governance/overview'),

  runGovernanceGate: (scope: 'local' | 'ci' = 'local') =>
    requestJson<GateRunReport>('/governance/gates/run', {
      method: 'POST',
      body: JSON.stringify({ scope }),
    }),

  getCorpusOverview: () =>
    requestJson<DivineCorpusOverviewResponse>('/corpus/overview'),

  searchCorpus: (params: {
    q?: string;
    scripture?: string;
    domain?: string;
    ontology?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.scripture && params.scripture !== 'all') sp.set('scripture', params.scripture);
    if (params.domain && params.domain !== 'all') sp.set('domain', params.domain);
    if (params.ontology && params.ontology !== 'all') sp.set('ontology', params.ontology);
    const qs = sp.toString();
    return requestJson<CorpusEntryDto[]>(`/corpus/search${qs ? `?${qs}` : ''}`);
  },

  evaluateCorpusWorkItem: (payload: WorkItemScoreInput) =>
    requestJson<WorkItemScoreResult>('/corpus/evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  executeLiveAgent: (
    agentId: string,
    objective: string,
    domainId?: DomainId,
  ) =>
    requestJson<AgentExecutionResultDto>(
      `/agents/${encodeURIComponent(agentId)}/execute`,
      {
        method: 'POST',
        body: JSON.stringify({ objective, ...(domainId ? { domainId } : {}) }),
      },
    ),

  applyAgentAction: (agentId: string, payload: AgentApplyActionInput) =>
    requestJson<{
      agent: AiAgentDto;
      auditRecord: DecisionAuditDto;
      model: string;
      recordId?: string;
      result: Record<string, unknown> | null;
    }>(`/agents/${encodeURIComponent(agentId)}/apply-action`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  subscribeEventStream: (
    onEvent: (event: StreamEventDto) => void,
    onError?: (err: Error) => void,
  ): (() => void) => {
    let closed = false;
    let controller: AbortController | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = async () => {
      if (closed || !sessionToken) return;
      controller = new AbortController();
      try {
        const res = await fetch(`${API_BASE}/events/stream`, {
          method: 'GET',
          headers: buildHeaders({ Accept: 'text/event-stream' }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          throw new Error(`Stream connection failed (${res.status})`);
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!closed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';
          for (const frame of frames) {
            const dataLines = frame
              .split('\n')
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trim());
            if (dataLines.length === 0) continue;
            try {
              const parsed = JSON.parse(dataLines.join('\n')) as StreamEventDto;
              onEvent(parsed);
            } catch {
              // Ignore malformed SSE frame
            }
          }
        }
      } catch (err) {
        if (!closed && !(err instanceof DOMException && err.name === 'AbortError')) {
          onError?.(err instanceof Error ? err : new Error('Event stream disconnected'));
        }
      }
      if (!closed) {
        reconnectTimer = setTimeout(() => {
          void connect();
        }, 3000);
      }
    };

    void connect();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      controller?.abort();
    };
  },

  listDecisionAudits: (params?: {
    q?: string;
    source?: string;
    verdict?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.source && params.source !== 'all') sp.set('source', params.source);
    if (params?.verdict && params.verdict !== 'all') sp.set('verdict', params.verdict);
    const qs = sp.toString();
    return requestJson<DecisionAuditDto[]>(`/audit/decisions${qs ? `?${qs}` : ''}`);
  },

  downloadDecisionAuditExport: (
    format: 'json' | 'csv',
    params?: { q?: string; source?: string; verdict?: string },
  ) => {
    const sp = new URLSearchParams({ format });
    if (params?.q) sp.set('q', params.q);
    if (params?.source && params.source !== 'all') sp.set('source', params.source);
    if (params?.verdict && params.verdict !== 'all') sp.set('verdict', params.verdict);
    const stamp = new Date().toISOString().slice(0, 10);
    return downloadAuthenticatedFile(
      `/audit/decisions/export?${sp.toString()}`,
      `craft-decision-audit-${stamp}.${format}`,
    );
  },

  listFieldAudits: (params?: { q?: string; model?: string; method?: string }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set('q', params.q);
    if (params?.model && params.model !== 'all') sp.set('model', params.model);
    if (params?.method && params.method !== 'all') sp.set('method', params.method);
    const qs = sp.toString();
    return requestJson<FieldAuditLogDto[]>(`/audit/fields${qs ? `?${qs}` : ''}`);
  },

  downloadFieldAuditExport: (
    format: 'json' | 'csv',
    params?: { q?: string; model?: string; method?: string },
  ) => {
    const sp = new URLSearchParams({ format });
    if (params?.q) sp.set('q', params.q);
    if (params?.model && params.model !== 'all') sp.set('model', params.model);
    if (params?.method && params.method !== 'all') sp.set('method', params.method);
    const stamp = new Date().toISOString().slice(0, 10);
    return downloadAuthenticatedFile(
      `/audit/fields/export?${sp.toString()}`,
      `craft-field-audit-${stamp}.${format}`,
    );
  },
};
