import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DashboardSnapshotResponse } from '@craft/contract';
import {
  MAX_DECK_PRIORITIES,
  rankPriorities,
  summarizeAgentFleet,
  summarizeMissions,
  summarizeResources,
} from './priorityRanking';

const base = {
  workflows: [
    { id: 'wf-1', title: 'Release', department: 'Engineering', progress: 40, status: 'In Progress', owner: 'Eng', stepsCompleted: 2, stepsTotal: 5, lastUpdated: 'now' },
    { id: 'wf-2', title: 'Procurement', department: 'Ops', progress: 10, status: 'Blocked', owner: 'Ops', stepsCompleted: 1, stepsTotal: 4, lastUpdated: 'now' },
  ],
  healthSubsystems: [
    { id: 'sub-1', name: 'Platform', status: 'healthy' as const, detail: 'ok', latencyMs: 10, uptime: '99.9%', weight: 20 },
    { id: 'sub-2', name: 'Server Pool', status: 'attention' as const, detail: '84% memory', latencyMs: 120, uptime: '98%', weight: 10 },
  ],
  agents: [
    { id: 'ag-1', name: 'Finance Agent', status: 'Working', department: 'Finance', role: 'Ledger', accent: 'amber' as const, isLead: false, sparkline: [], tasksCompleted: 3, currentTask: 'Reconcile' },
    { id: 'ag-2', name: 'Ops Agent', status: 'Paused', department: 'Ops', role: 'Capacity', accent: 'emerald' as const, isLead: false, sparkline: [], tasksCompleted: 1, currentTask: 'Idle' },
  ],
  notifications: [
    { id: 'n-1', title: 'Capacity', detail: 'pool at 84%', time: '1m', read: false, severity: 'warning' as const },
    { id: 'n-2', title: 'Old', detail: 'already read', time: '1h', read: true, severity: 'info' as const },
  ],
  recentDecisions: [
    { id: 'd-1', timestamp: 'now', actor: 'Agent', sourceType: 'agent' as const, domainId: 'architecture', actionTitle: 'Deploy', corpusCitations: [], ontologyNodes: [], matrixScore: 90, grade: 'A' as const, verdict: 'REVIEW_REQUIRED' as const, rationale: 'needs review' },
  ],
};

test('ranks blocked work and attention items above informational ones', () => {
  const ranked = rankPriorities(base);
  assert.equal(ranked.length, 5);
  assert.equal(ranked[0].kind, 'blocked-workflow');
  assert.equal(ranked[0].severity, 'critical');
  assert.equal(ranked[1].kind, 'health-attention');
  assert.ok(ranked.some((item) => item.kind === 'paused-agent'));
  assert.ok(ranked.some((item) => item.kind === 'review-decision'));
});

test('read notifications are excluded and the limit is enforced', () => {
  const ranked = rankPriorities(base, 2);
  assert.equal(ranked.length, 2);
  assert.ok(!ranked.some((item) => item.id === 'notification-n-2'));
  assert.ok(MAX_DECK_PRIORITIES >= 5);
});

test('ranking is deterministic for the same snapshot', () => {
  assert.deepEqual(rankPriorities(base), rankPriorities(base));
});

test('a calm snapshot yields an empty list', () => {
  const calm = {
    ...base,
    workflows: [],
    healthSubsystems: [base.healthSubsystems[0]],
    agents: [],
    notifications: [],
    recentDecisions: [],
  };
  assert.deepEqual(rankPriorities(calm), []);
});

test('summaries expose missions, agent fleet and resources', () => {
  const missions = summarizeMissions(base.workflows);
  assert.equal(missions.length, 2);
  assert.equal(missions[1].steps, '1/4');

  const fleet = summarizeAgentFleet(base.agents);
  assert.deepEqual(fleet, { total: 2, active: 1, paused: 1, idle: 0 });

  const resources = summarizeResources({
    settledRevenue: 100,
    approvedRevenue: 50,
    pendingReceivables: 25,
    operatingExpenses: 10,
    netTreasury: 140,
    paidInvoiceCount: 2,
    totalInvoiceCount: 5,
    activeCustomersCount: 7,
    avgResourceUtilization: 62,
    workflowThroughput: 80,
    ledgerDerived: true,
  } as DashboardSnapshotResponse['liveKpis']);
  assert.deepEqual(resources, { utilization: 62, customers: 7, settlingInvoices: 3, treasury: 140 });
});

