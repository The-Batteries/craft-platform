import type {
  AiAgentDto,
  DashboardSnapshotResponse,
  DecisionAuditDto,
  HealthSubsystemDto,
  WorkflowDto,
} from '@craft/contract';

export type PriorityKind =
  | 'blocked-workflow'
  | 'health-attention'
  | 'unread-notification'
  | 'paused-agent'
  | 'review-decision';

export type PrioritySeverity = 'critical' | 'warning' | 'info';

export interface PriorityItem {
  id: string;
  kind: PriorityKind;
  severity: PrioritySeverity;
  title: string;
  detail: string;
  entityId: string;
}

export interface MissionItem {
  id: string;
  title: string;
  department: string;
  status: string;
  progress: number;
  steps: string;
}

export interface AgentFleetSummary {
  total: number;
  active: number;
  paused: number;
  idle: number;
}

export interface ResourceSummary {
  utilization: number;
  customers: number;
  settlingInvoices: number;
  treasury: number;
}

export const MAX_DECK_PRIORITIES = 5;

const SEVERITY_RANK: Record<PrioritySeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const KIND_ORDER: PriorityKind[] = [
  'blocked-workflow',
  'health-attention',
  'unread-notification',
  'paused-agent',
  'review-decision',
];

const AGENT_ACTIVE_STATUSES = new Set(['working', 'running', 'busy']);

function isBlockedWorkflow(workflow: WorkflowDto): boolean {
  const status = workflow.status.toLowerCase();
  return status.includes('blocked') || status.includes('failed');
}

function priorityFromWorkflow(workflow: WorkflowDto): PriorityItem {
  return {
    id: `workflow-${workflow.id}`,
    kind: 'blocked-workflow',
    severity: 'critical',
    title: workflow.title,
    detail: `${workflow.department} · ${workflow.status} · ${workflow.stepsCompleted}/${workflow.stepsTotal} steps`,
    entityId: workflow.id,
  };
}

function priorityFromHealth(subsystem: HealthSubsystemDto): PriorityItem {
  return {
    id: `health-${subsystem.id}`,
    kind: 'health-attention',
    severity: 'warning',
    title: subsystem.name,
    detail: subsystem.detail,
    entityId: subsystem.id,
  };
}

function priorityFromNotification(
  notification: DashboardSnapshotResponse['notifications'][number],
): PriorityItem {
  return {
    id: `notification-${notification.id}`,
    kind: 'unread-notification',
    severity: notification.severity === 'warning' ? 'warning' : 'info',
    title: notification.title,
    detail: notification.detail,
    entityId: notification.id,
  };
}

function priorityFromAgent(agent: AiAgentDto): PriorityItem {
  return {
    id: `agent-${agent.id}`,
    kind: 'paused-agent',
    severity: 'warning',
    title: `${agent.name} is paused`,
    detail: agent.currentTask || agent.role,
    entityId: agent.id,
  };
}

function priorityFromDecision(decision: DecisionAuditDto): PriorityItem {
  return {
    id: `decision-${decision.id}`,
    kind: 'review-decision',
    severity: 'info',
    title: decision.actionTitle,
    detail: `${decision.actor} · ${decision.verdict} · Grade ${decision.grade}`,
    entityId: decision.id,
  };
}

/**
 * Builds the Deck's ranked priority list from observable dashboard state.
 * Ranking is deterministic: severity first, then kind, then a stable
 * insertion order, so the same snapshot always yields the same list.
 */
export function rankPriorities(
  snapshot: Pick<
    DashboardSnapshotResponse,
    'workflows' | 'healthSubsystems' | 'agents' | 'notifications' | 'recentDecisions'
  >,
  limit: number = MAX_DECK_PRIORITIES,
): PriorityItem[] {
  const candidates: PriorityItem[] = [
    ...snapshot.workflows.filter(isBlockedWorkflow).map(priorityFromWorkflow),
    ...snapshot.healthSubsystems
      .filter((subsystem) => subsystem.status === 'attention')
      .map(priorityFromHealth),
    ...snapshot.notifications
      .filter((notification) => !notification.read)
      .map(priorityFromNotification),
    ...snapshot.agents
      .filter((agent) => agent.status.toLowerCase() === 'paused')
      .map(priorityFromAgent),
    ...snapshot.recentDecisions
      .filter((decision) => decision.verdict === 'REVIEW_REQUIRED')
      .map(priorityFromDecision),
  ];

  return candidates
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const severity = SEVERITY_RANK[a.item.severity] - SEVERITY_RANK[b.item.severity];
      if (severity !== 0) return severity;
      const kind = KIND_ORDER.indexOf(a.item.kind) - KIND_ORDER.indexOf(b.item.kind);
      if (kind !== 0) return kind;
      return a.index - b.index;
    })
    .map(({ item }) => item)
    .slice(0, Math.max(0, limit));
}

export function summarizeMissions(workflows: WorkflowDto[], limit = 4): MissionItem[] {
  return workflows.slice(0, limit).map((workflow) => ({
    id: workflow.id,
    title: workflow.title,
    department: workflow.department,
    status: workflow.status,
    progress: workflow.progress,
    steps: `${workflow.stepsCompleted}/${workflow.stepsTotal}`,
  }));
}

export function summarizeAgentFleet(agents: AiAgentDto[]): AgentFleetSummary {
  let active = 0;
  let paused = 0;
  for (const agent of agents) {
    const status = agent.status.toLowerCase();
    if (status === 'paused') {
      paused += 1;
    } else if (AGENT_ACTIVE_STATUSES.has(status)) {
      active += 1;
    }
  }
  return {
    total: agents.length,
    active,
    paused,
    idle: agents.length - active - paused,
  };
}

export function summarizeResources(
  liveKpis: DashboardSnapshotResponse['liveKpis'],
): ResourceSummary {
  const settlingInvoices = Math.max(
    0,
    liveKpis.totalInvoiceCount - liveKpis.paidInvoiceCount,
  );
  return {
    utilization: liveKpis.avgResourceUtilization,
    customers: liveKpis.activeCustomersCount,
    settlingInvoices,
    treasury: liveKpis.netTreasury,
  };
}

