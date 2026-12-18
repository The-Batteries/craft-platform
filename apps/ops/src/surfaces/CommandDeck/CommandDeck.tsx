import React from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Bell,
  Pause,
  FileText,
  Users,
  Boxes,
  Handshake,
  Landmark,
  GitBranch,
  Sparkles,
  MessageSquare,
  BarChart3,
  Plug,
  Code2,
  Cpu,
  Terminal,
  Layers,
  ChevronRight,
  Activity,
  BarChart2,
  CheckCircle2,
  Play,
  RotateCcw,
  Rocket,
  PackageCheck,
  TrendingUp,
  Target,
  Clock,
  Zap,
  Database,
} from 'lucide-react';
import {
  type DashboardSnapshotResponse,
  type AiAgentDto,
  type HealthSubsystemDto,
  type WorkflowDto,
  type DecisionAuditDto,
  type NavSectionId,
  type AgentProviderId,
  type CoreLayerId,
} from '@craft/contract';
import { RadialGauge } from '@craft/ui';
import {
  rankPriorities,
  summarizeMissions,
  summarizeAgentFleet,
  summarizeResources,
  type PriorityItem,
  type MissionItem,
  type AgentFleetSummary,
  type ResourceSummary,
  MAX_DECK_PRIORITIES,
} from './priorityRanking';

interface CommandDeckProps {
  snapshot: DashboardSnapshotResponse;
  activeNav: NavSectionId;
  onSelectModule: (id: NavSectionId) => void;
  onMascotClick: () => void;
  onAdvanceWorkflow: (id: string) => void;
  onInspectSubsystem: (sub: HealthSubsystemDto) => void;
  onToggleProvider: (id: AgentProviderId) => void;
  highlightedLayer: CoreLayerId | null;
  onHighlightLayer: (layer: CoreLayerId | null) => void;
}

const PRIORITY_KIND_ICONS: Record<PriorityItem['kind'], React.FC<{ className?: string }>> = {
  'blocked-workflow': AlertTriangle,
  'health-attention': AlertCircle,
  'unread-notification': Bell,
  'paused-agent': Pause,
  'review-decision': FileText,
};

// Token-backed color styles using CSS custom properties from design tokens
const PRIORITY_SEVERITY_STYLE: Record<PriorityItem['severity'], string> = {
  critical: 'text-signal-attention bg-signal-attention/10 border-signal-attention/30',
  warning: 'text-signal-warning bg-signal-warning/10 border-signal-warning/30',
  info: 'text-signal-info bg-signal-info/10 border-signal-info/30',
};

const MISSION_STATUS_STYLE: Record<string, string> = {
  Pending: 'bg-signal-warning/10 text-signal-warning border-signal-warning/30',
  'In Progress': 'bg-signal-primary/10 text-signal-primary border-signal-primary/30',
  Blocked: 'bg-signal-attention/10 text-signal-attention border-signal-attention/30',
  Completed: 'bg-signal-positive/10 text-signal-positive border-signal-positive/30',
  Onboarding: 'bg-signal-info/10 text-signal-info border-signal-info/30',
};

function getWorkflowIcon(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes('release')) return Rocket;
  if (lower.includes('procurement')) return PackageCheck;
  return FileText;
}

function PriorityItemComponent({ item, onNavigate }: { item: PriorityItem; onNavigate: (nav: NavSectionId) => void }) {
  const Icon = PRIORITY_KIND_ICONS[item.kind];
  const severityStyle = PRIORITY_SEVERITY_STYLE[item.severity];

  const handleClick = () => {
    switch (item.kind) {
      case 'blocked-workflow':
        onNavigate('workflow');
        break;
      case 'health-attention':
        onNavigate('observability');
        break;
      case 'unread-notification':
        onNavigate('communication');
        break;
      case 'paused-agent':
        onNavigate('intelligence');
        break;
      case 'review-decision':
        onNavigate('audit');
        break;
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`group w-full flex items-start gap-3 p-3 rounded-lg border transition-all ${severityStyle} hover:bg-opacity-20 hover:scale-[1.01]`}
    >
      <div className="w-8 h-8 flex items-center justify-center rounded border shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm text-white truncate">{item.title}</div>
        <div className="text-xs text-slate-400 mt-0.5 truncate">{item.detail}</div>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-colors shrink-0" />
    </button>
  );
}

function MissionItemComponent({ mission, onNavigate }: { mission: MissionItem; onNavigate: (nav: NavSectionId) => void }) {
  const statusStyle = MISSION_STATUS_STYLE[mission.status] ?? 'bg-slate-500/10 text-slate-300 border-slate-500/30';
  const Icon = getWorkflowIcon(mission.title);

  const handleClick = () => onNavigate('workflow');

  return (
    <button
      type="button"
      onClick={handleClick}
      className="group w-full flex items-center gap-3 p-2.5 rounded-lg border border-slate-700/80 bg-slate-900/50 hover:border-slate-600/80 hover:bg-slate-900 transition-colors text-left"
    >
      <div className="w-7 h-7 flex items-center justify-center rounded border shrink-0">
        <Icon className="w-3.5 h-3.5 text-slate-300" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm text-white truncate">{mission.title}</div>
        <div className="text-xs text-slate-400 mt-0.5">{mission.department} · {mission.steps}</div>
        <div className="w-full h-1.5 rounded-full bg-slate-800 mt-1.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${mission.status === 'Completed' ? 'bg-signal-positive' : 'bg-gradient-to-r from-signal-primary to-signal-info'}`}
            style={{ width: `${Math.max(mission.progress, mission.status === 'Pending' ? 4 : 8)}%` }}
          />
        </div>
      </div>
      <div className={`px-2 py-0.5 rounded text-xs font-semibold border ${statusStyle} shrink-0`}>
        {mission.status}
      </div>
    </button>
  );
}

function AgentFleetSummaryComponent({ summary }: { summary: AgentFleetSummary }) {
  return (
    <div className="rounded-lg border border-slate-700/80 bg-slate-900/50 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-signal-primary" />
          <span className="font-semibold text-sm text-white">Agent Fleet</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded bg-slate-800/80 p-2">
          <div className="font-bold text-xl text-signal-positive tabular-nums">{summary.active}</div>
          <div className="text-[10px] text-slate-400">Active</div>
        </div>
        <div className="rounded bg-slate-800/80 p-2">
          <div className="font-bold text-xl text-signal-warning tabular-nums">{summary.paused}</div>
          <div className="text-[10px] text-slate-400">Paused</div>
        </div>
        <div className="rounded bg-slate-800/80 p-2">
          <div className="font-bold text-xl text-slate-400 tabular-nums">{summary.idle}</div>
          <div className="text-[10px] text-slate-400">Idle</div>
        </div>
      </div>
      <div className="text-xs text-slate-500 text-center pt-1 border-t border-slate-700/50">
        {summary.total} agents total
      </div>
    </div>
  );
}

function ResourceSummaryComponent({ resources }: { resources: ResourceSummary }) {
  return (
    <div className="rounded-lg border border-slate-700/80 bg-slate-900/50 p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-signal-primary" />
          <span className="font-semibold text-sm text-white">Resources</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded bg-slate-800/80 p-2.5">
          <div className="text-[10px] text-slate-400">Utilization</div>
          <div className="font-bold text-lg text-signal-info tabular-nums">{resources.utilization}%</div>
        </div>
        <div className="rounded bg-slate-800/80 p-2.5">
          <div className="text-[10px] text-slate-400">Customers</div>
          <div className="font-bold text-lg text-signal-positive tabular-nums">{resources.customers}</div>
        </div>
        <div className="rounded bg-slate-800/80 p-2.5">
          <div className="text-[10px] text-slate-400">Settling Invoices</div>
          <div className="font-bold text-lg text-signal-warning tabular-nums">{resources.settlingInvoices}</div>
        </div>
        <div className="rounded bg-slate-800/80 p-2.5">
          <div className="text-[10px] text-slate-400">Treasury</div>
          <div className="font-bold text-lg text-white tabular-nums">{resources.treasury >= 0 ? '+' : ''}{resources.treasury}</div>
        </div>
      </div>
    </div>
  );
}

export const CommandDeck: React.FC<CommandDeckProps> = ({
  snapshot,
  activeNav,
  onSelectModule,
  onMascotClick,
  onAdvanceWorkflow,
  onInspectSubsystem,
  onToggleProvider,
  highlightedLayer,
  onHighlightLayer,
}) => {
  const priorities = rankPriorities(snapshot, MAX_DECK_PRIORITIES);
  const missions = summarizeMissions(snapshot.workflows, 4);
  const fleet = summarizeAgentFleet(snapshot.agents);
  const resources = summarizeResources(snapshot.liveKpis);

  return (
    <>
      {/* 1. Priority Stack - Maximum 5 items */}
      <section aria-label="Priority Stack" className="space-y-2">
        <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-signal-primary" />
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">Priority Stack</h2>
          </div>
          <span className="font-mono text-[10px] text-slate-400 tabular-nums">
            {priorities.length}/{MAX_DECK_PRIORITIES}
          </span>
        </div>

        {priorities.length > 0 ? (
          <div className="space-y-2" role="list" aria-label="Ranked priorities">
            {priorities.map((item, index) => (
              <div key={item.id} role="listitem" className="relative">
                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-signal-primary to-signal-info rounded-r opacity-60" />
                <PriorityItemComponent item={item} onNavigate={onSelectModule} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-slate-700/80 bg-slate-900/50 p-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-signal-positive mx-auto mb-2" />
            <div className="font-medium text-sm text-slate-200">All nominal</div>
            <div className="text-xs text-slate-500 mt-0.5">No items requiring attention</div>
          </div>
        )}
      </section>

      {/* 2. Three-column grid: Missions, Fleet, Resources */}
      <section aria-label="Command Deck Operations" className="grid grid-cols-1 lg:grid-cols-3 gap-3 mt-3">
        {/* Current Missions */}
        <div className="rounded-lg border border-slate-800/95 bg-surface-panel p-3.5 flex flex-col shadow-lg lg:col-span-2">
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800/90">
            <div className="flex items-center gap-2 min-w-0">
              <GitBranch className="w-4 h-4 text-signal-primary shrink-0" />
              <h3 className="font-[var(--font-display)] font-bold text-sm text-white truncate">Current Missions</h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectModule('workflow')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-signal-primary transition-colors whitespace-nowrap shrink-0"
            >
              <span>View All</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2 flex-1 overflow-y-auto pr-1">
            {missions.length > 0 ? (
              missions.map((mission) => (
                <MissionItemComponent key={mission.id} mission={mission} onNavigate={onSelectModule} />
              ))
            ) : (
              <div className="text-center py-6 text-slate-500 text-sm">
                No active missions
              </div>
            )}
          </div>
        </div>

        {/* Agent Fleet + Resources */}
        <div className="space-y-3 flex flex-col">
          <AgentFleetSummaryComponent summary={fleet} />
          <ResourceSummaryComponent resources={resources} />
        </div>
      </section>

      {/* 3. Company Health + Quick Actions */}
      <section aria-label="Health & Quick Actions" className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
        {/* Company Health */}
        <div className="rounded-lg border border-slate-800/95 bg-surface-panel p-3.5 flex flex-col shadow-lg">
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800/90">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-signal-primary shrink-0" />
              <h3 className="font-[var(--font-display)] font-bold text-sm text-white">Company Health</h3>
            </div>
            <span className="font-mono text-[10px] text-slate-400 tabular-nums">
              {snapshot.healthSubsystems.filter(s => s.status === 'attention').length === 0
                ? 'All nominal'
                : `${snapshot.healthSubsystems.filter(s => s.status === 'attention').length} attention`}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 flex-1">
            <RadialGauge
              score={Math.max(0, 100 - snapshot.healthSubsystems.filter(s => s.status === 'attention').length * 15)}
              label="Health"
              testId="company-health-score"
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              {snapshot.healthSubsystems.map((sub) => {
                const isAttention = sub.status === 'attention';
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onInspectSubsystem(sub)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs text-left transition-colors ${
                      isAttention
                        ? 'text-signal-warning bg-signal-warning/10 hover:bg-signal-warning/20 border border-signal-warning/35 font-semibold'
                        : 'text-slate-200 hover:bg-slate-800/70'
                    }`}
                  >
                    {isAttention ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-signal-warning shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-signal-positive shrink-0" />
                    )}
                    <span className="truncate">{sub.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quick Actions / Deep Links */}
        <div className="rounded-lg border border-slate-800/95 bg-surface-panel p-3.5 flex flex-col shadow-lg">
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800/90">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-signal-primary shrink-0" />
              <h3 className="font-[var(--font-display)] font-bold text-sm text-white">Quick Actions</h3>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 flex-1">
            {[
              { id: 'organization', icon: Users, label: 'People', color: 'text-signal-info' },
              { id: 'resources', icon: Boxes, label: 'Assets', color: 'text-signal-positive' },
              { id: 'relationships', icon: Handshake, label: 'Customers', color: 'text-signal-info' },
              { id: 'finance', icon: Landmark, label: 'Ledger', color: 'text-signal-warning' },
              { id: 'workflow', icon: GitBranch, label: 'Processes', color: 'text-signal-primary' },
              { id: 'intelligence', icon: Sparkles, label: 'Agents', color: 'text-signal-attention' },
              { id: 'communication', icon: MessageSquare, label: 'Inbox', color: 'text-signal-info' },
              { id: 'observability', icon: BarChart3, label: 'Health', color: 'text-signal-attention' },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => onSelectModule(action.id as NavSectionId)}
                  className={`group rounded bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 hover:border-slate-600/80 p-2.5 flex flex-col items-center gap-1.5 transition-colors ${activeNav === action.id ? 'border-signal-primary/60 bg-signal-primary/10' : ''}`}
                >
                  <Icon className={`w-5 h-5 ${action.color} group-hover:scale-110 transition-transform`} />
                  <span className="text-[10px] font-medium text-slate-200 group-hover:text-white transition-colors">{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Recent Activity / Decisions Footer */}
      <section aria-label="Recent Activity" className="mt-3">
        <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-signal-primary" />
            <h3 className="font-[var(--font-display)] font-bold text-sm text-white">Recent Decisions</h3>
          </div>
          <button
            type="button"
            onClick={() => onSelectModule('audit')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-signal-primary transition-colors whitespace-nowrap"
          >
            <span>View All</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        <div className="rounded-lg border border-slate-700/80 bg-slate-900/50 p-3 space-y-2">
          {snapshot.recentDecisions.slice(0, 3).map((decision) => (
            <button
              key={decision.id}
              type="button"
              onClick={() => onSelectModule('audit')}
              className="w-full flex items-center justify-between gap-2 p-2 rounded border border-slate-700/80 bg-slate-800/80 hover:border-slate-600/80 hover:bg-slate-800 transition-colors text-left"
            >
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-white truncate">{decision.actionTitle}</div>
                <div className="text-xs text-slate-400 mt-0.5 truncate">
                  {decision.actor} · {decision.verdict} · Grade {decision.grade}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">{decision.matrixScore}</span>
                <FileText className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </button>
          ))}
          {snapshot.recentDecisions.length === 0 && (
            <div className="text-center py-4 text-slate-500 text-sm">No recent decisions</div>
          )}
        </div>
      </section>
    </>
  );
};

export default CommandDeck;