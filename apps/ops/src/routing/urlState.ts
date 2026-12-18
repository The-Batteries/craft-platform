import { NAV_SECTION_IDS, type NavSectionId } from '@craft/contract';

export const OPS_VIEW_MODES = ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'] as const;
export type OpsViewMode = (typeof OPS_VIEW_MODES)[number];

export interface OpsUrlState {
  navId: NavSectionId;
  recordId: string | null;
  workspaceId: string;
  view: OpsViewMode | null;
  search: string;
  dock: 'open' | 'closed';
}

export const DEFAULT_WORKSPACE_ID = 'company';

export const DEFAULT_OPS_URL_STATE: OpsUrlState = {
  navId: 'command-center',
  recordId: null,
  workspaceId: DEFAULT_WORKSPACE_ID,
  view: null,
  search: '',
  dock: 'open',
};

const WORKSPACE_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;
const MAX_SEARCH_LENGTH = 200;

export function parseOpsUrl(href: string): OpsUrlState {
  const parsed = new URL(href, 'http://craft.local');
  const segments = parsed.pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });

  const navCandidate = segments[0] ?? '';
  const navId = (NAV_SECTION_IDS as readonly string[]).includes(navCandidate)
    ? (navCandidate as NavSectionId)
    : DEFAULT_OPS_URL_STATE.navId;
  const recordId = segments[1] ? segments[1].slice(0, 80) : null;

  const ws = parsed.searchParams.get('ws');
  const view = parsed.searchParams.get('view');
  const search = (parsed.searchParams.get('q') ?? '').slice(0, MAX_SEARCH_LENGTH);

  return {
    navId,
    recordId,
    workspaceId: ws && WORKSPACE_ID_PATTERN.test(ws) ? ws : DEFAULT_WORKSPACE_ID,
    view: (OPS_VIEW_MODES as readonly string[]).includes(view ?? '')
      ? (view as OpsViewMode)
      : null,
    search,
    dock: parsed.searchParams.get('dock') === 'closed' ? 'closed' : 'open',
  };
}

export function serializeOpsUrl(state: OpsUrlState): string {
  const params = new URLSearchParams();
  params.set('ws', state.workspaceId);
  if (state.view) params.set('view', state.view);
  if (state.search) params.set('q', state.search);
  if (state.dock === 'closed') params.set('dock', 'closed');
  const record = state.recordId ? `/${encodeURIComponent(state.recordId)}` : '';
  return `/${state.navId}${record}?${params.toString()}`;
}

export function mergeOpsUrlState(
  current: OpsUrlState,
  patch: Partial<OpsUrlState>,
): OpsUrlState {
  return { ...current, ...patch };
}

export function opsUrlEquals(a: OpsUrlState, b: OpsUrlState): boolean {
  return serializeOpsUrl(a) === serializeOpsUrl(b);
}

