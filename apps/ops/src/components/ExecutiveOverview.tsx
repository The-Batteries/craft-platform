import React from 'react';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileCheck2,
  GitBranch,
  Landmark,
  Play,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type {
  AiAgentDto,
  DecisionAuditDto,
  HealthSubsystemDto,
  LiveFinancialKpiDto,
  NavSectionId,
  OrganizationDto,
  WorkflowDto,
} from '@craft/contract';
import { calculateCompanyHealth } from '../lib/dashboardLogic';
import { GRADE_STYLE } from './corpus/corpusStyles';

interface ExecutiveOverviewProps {
  organization: OrganizationDto;
  liveKpis: LiveFinancialKpiDto;
  workflows: WorkflowDto[];
  agents: AiAgentDto[];
  healthSubsystems: HealthSubsystemDto[];
  recentDecisions: DecisionAuditDto[];
  onNavigate: (nav: NavSectionId) => void;
  onAdvanceWorkflow: (id: string) => void;
  onInspectAgent: (agent: AiAgentDto) => void;
}

function fmtUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

export const ExecutiveOverview: React.FC<ExecutiveOverviewProps> = ({
  organization,
  liveKpis,
  workflows,
  agents,
  healthSubsystems,
  recentDecisions,
  onNavigate,
  onAdvanceWorkflow,
  onInspectAgent,
}) => {
  const health = calculateCompanyHealth(healthSubsystems);
  const recognizedRevenue = liveKpis.settledRevenue + liveKpis.approvedRevenue;

  return (
    <section
      aria-label="CRAFT Executive Briefing View"
      className="space-y-4"
    >
      {/* Clean Executive Header */}
      <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Executive Operations Briefing · {organization.name}
          </div>
          <h1 className="font-[var(--font-display)] font-bold text-2xl text-white">
            Live Financial Ledger, Corpus Governance &amp; AI Fleet
          </h1>
          <p className="text-xs text-slate-400">
            Every KPI below is computed live from MikroORM SQLite records and enforced by the 4-Kitab Divine Corpus Matrix.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#141A29] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-white transition-colors"
          >
            <Landmark className="w-3.5 h-3.5 text-amber-300" />
            <span>Financial Ledger</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('corpus')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#141A29] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-200 transition-colors"
          >
            <Scale className="w-3.5 h-3.5 text-cyan-300" />
            <span>Corpus Matrix</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="inline-flex items-center gap-1.5 px-3 py-2 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] text-[#07090E] text-xs font-bold transition-colors"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Audit Trail &amp; Export</span>
          </button>
        </div>
      </div>

      {/* Live Financial OS Ledger KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Recognized Revenue</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div
            data-testid="exec-recognized-revenue"
            className="font-[var(--font-display)] font-bold text-2xl text-white tabular-nums"
          >
            {fmtUsd(recognizedRevenue)}
          </div>
          <div className="font-mono text-[11px] text-slate-400 tabular-nums">
            Settled {fmtUsd(liveKpis.settledRevenue)} · Approved {fmtUsd(liveKpis.approvedRevenue)}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Net Treasury</span>
            <Landmark className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <div className="font-[var(--font-display)] font-bold text-2xl text-[#D4FF00] tabular-nums">
            {fmtUsd(liveKpis.netTreasury)}
          </div>
          <div className="font-mono text-[11px] text-slate-400 tabular-nums">
            Expenses {fmtUsd(liveKpis.operatingExpenses)} · Pending {fmtUsd(liveKpis.pendingReceivables)}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Company Health</span>
            <Activity className="w-3.5 h-3.5 text-cyan-300" />
          </div>
          <div className="font-[var(--font-display)] font-bold text-2xl text-white tabular-nums">
            {health.score}%{' '}
            <span className="text-xs font-mono text-emerald-400">{health.label}</span>
          </div>
          <div className="font-mono text-[11px] text-slate-400 tabular-nums">
            Resource Load {liveKpis.avgResourceUtilization}% · Accounts {liveKpis.activeCustomersCount}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Workflow Throughput</span>
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4FF00]" />
          </div>
          <div className="font-[var(--font-display)] font-bold text-2xl text-white tabular-nums">
            {liveKpis.workflowThroughput}%
          </div>
          <div className="font-mono text-[11px] text-slate-400 tabular-nums">
            {liveKpis.paidInvoiceCount}/{liveKpis.totalInvoiceCount} Ledger Entries Settled
          </div>
        </div>
      </div>

      {/* Main 2-Column Executive Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Live AI Agent Fleet Quick Execution */}
        <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-cyan-300" />
              <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
                Corpus-Grounded AI Agents
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('intelligence')}
              className="text-xs text-slate-400 hover:text-[#D4FF00] inline-flex items-center gap-1"
            >
              <span>Manage Fleet</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {agent.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {agent.department} · {agent.currentTask}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onInspectAgent(agent)}
                  className="px-2.5 py-1 rounded bg-[#151C2C] hover:bg-[#D4FF00] text-cyan-200 hover:text-[#07090E] border border-slate-700 text-[11px] font-semibold shrink-0 transition-colors"
                >
                  Run AI Brief
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Active Workflows */}
        <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[#D4FF00]" />
              <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
                Corpus-Gated Workflows
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('workflow')}
              className="text-xs text-slate-400 hover:text-[#D4FF00] inline-flex items-center gap-1"
            >
              <span>All Pipelines</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {workflows.map((wf) => (
              <div
                key={wf.id}
                className="p-3 rounded bg-[#111726] border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {wf.title}
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-400">
                    {wf.department} · {wf.owner} · {wf.progress}%
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#D4FF00]"
                      style={{ width: `${Math.max(wf.progress, 6)}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onAdvanceWorkflow(wf.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4FF00]/50 bg-[#D4FF00]/10 hover:bg-[#D4FF00]/20 text-[#D4FF00] text-[11px] font-semibold shrink-0"
                >
                  <Play className="w-3 h-3" />
                  <span>{wf.status}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Audited Decisions */}
      <div className="rounded-lg border border-slate-800 bg-[#0D111A] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              Recent Corpus-Gated Decisions
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="text-xs text-cyan-300 hover:text-[#D4FF00] inline-flex items-center gap-1 font-medium"
          >
            <span>Open Full Audit Trail &amp; Export</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="divide-y divide-slate-800/80">
          {recentDecisions.slice(0, 5).map((dec) => (
            <div
              key={dec.id}
              className="py-2.5 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-100 truncate">
                  {dec.actionTitle}
                </div>
                <div className="font-mono text-[10.5px] text-slate-400">
                  {dec.actor} · {dec.corpusCitations.slice(0, 3).join(', ')}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-[10px] uppercase text-slate-300">
                  {dec.verdict}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold tabular-nums ${GRADE_STYLE[dec.grade]}`}
                >
                  {dec.matrixScore.toFixed(1)} · {dec.grade}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
