import React from 'react';
import {
  Bot,
  Plus,
  Crown,
  ArrowRight,
  Activity,
  Briefcase,
  Coins,
  Cog,
  TrendingUp,
  Code2,
  GitBranch,
  UserPlus,
  Server,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  ActivityCategory,
  ActivityEventDto,
  AiAgentDto,
} from '@craft/contract';
import { Sparkline } from '@craft/ui';
import { filterActivities } from '../lib/dashboardLogic';

interface RightRailProps {
  agents: AiAgentDto[];
  onSelectAgent: (agent: AiAgentDto) => void;
  onOpenDeployAgent: () => void;
  onManageAgents: () => void;
  activities: ActivityEventDto[];
  activityFilter: 'all' | ActivityCategory;
  onChangeActivityFilter: (cat: 'all' | ActivityCategory) => void;
  onViewAllActivity: () => void;
}

const AGENT_COLORS: Record<
  AiAgentDto['accent'],
  { badge: string; spark: string; dot: string }
> = {
  blue: { badge: 'bg-blue-500/20 border-blue-400/60 text-blue-300', spark: '#38BDF8', dot: 'bg-emerald-400' },
  amber: { badge: 'bg-amber-500/20 border-amber-400/60 text-amber-300', spark: '#22D3EE', dot: 'bg-amber-400' },
  emerald: { badge: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300', spark: '#34D399', dot: 'bg-emerald-400' },
  orange: { badge: 'bg-orange-500/20 border-orange-400/60 text-orange-300', spark: '#FBBF24', dot: 'bg-amber-400' },
  cyan: { badge: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300', spark: '#22D3EE', dot: 'bg-cyan-400' },
  magenta: { badge: 'bg-pink-500/20 border-pink-400/60 text-pink-300', spark: '#F472B6', dot: 'bg-pink-400' },
};

const ACTIVITY_ACCENTS: Record<
  ActivityEventDto['accent'],
  { box: string; dot: string }
> = {
  amber: { box: 'bg-amber-500/18 border-amber-400/60 text-amber-300', dot: 'bg-emerald-400' },
  cyan: { box: 'bg-cyan-500/18 border-cyan-400/60 text-cyan-300', dot: 'bg-cyan-400' },
  magenta: { box: 'bg-pink-500/18 border-pink-400/60 text-pink-300', dot: 'bg-pink-400' },
  lime: { box: 'bg-[#D4FF00]/15 border-[#D4FF00]/60 text-[#D4FF00]', dot: 'bg-[#D4FF00]' },
  blue: { box: 'bg-blue-500/18 border-blue-400/60 text-blue-300', dot: 'bg-blue-400' },
};

function getAgentIcon(department: string) {
  const lower = department.toLowerCase();
  if (lower.includes('executive')) return Briefcase;
  if (lower.includes('finance')) return Coins;
  if (lower.includes('operations')) return Cog;
  if (lower.includes('sales')) return TrendingUp;
  if (lower.includes('engineering')) return Code2;
  return Bot;
}

function getActivityIcon(type: ActivityEventDto['iconType']) {
  switch (type) {
    case 'workflow':
      return GitBranch;
    case 'agent':
      return Code2;
    case 'customer':
      return UserPlus;
    case 'resource':
      return Server;
    case 'finance':
      return FileText;
    default:
      return Sparkles;
  }
}

export const RightRail: React.FC<RightRailProps> = ({
  agents,
  onSelectAgent,
  onOpenDeployAgent,
  onManageAgents,
  activities,
  activityFilter,
  onChangeActivityFilter,
  onViewAllActivity,
}) => {
  const filteredActivities = filterActivities(activities, activityFilter);

  return (
    <aside className="w-full xl:w-[292px] 2xl:w-[308px] shrink-0 flex flex-col gap-3">
      {/* AI Agents */}
      <section
        aria-label="AI Agents"
        className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 shadow-lg"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-800/90">
          <div className="flex items-center gap-2 min-w-0">
            <Bot className="w-4 h-4 text-[#D4FF00] shrink-0" />
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white truncate">
              AI Agents{' '}
              <span className="font-sans font-normal text-xs text-slate-400">
                (Company)
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenDeployAgent}
            aria-label="Deploy new AI agent"
            className="w-6 h-6 rounded hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-[#D4FF00] transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5" data-testid="ai-agents-list">
          {agents.map((agent) => {
            const AgentIcon = getAgentIcon(agent.department);
            const colors = AGENT_COLORS[agent.accent] ?? AGENT_COLORS.cyan;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => onSelectAgent(agent)}
                className="w-full flex items-center justify-between gap-2 p-1.5 rounded hover:bg-slate-800/70 transition-colors text-left group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded border flex items-center justify-center shrink-0 ${colors.badge}`}
                  >
                    <AgentIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 group-hover:text-[#D4FF00] transition-colors truncate">
                      {agent.name}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          agent.status === 'Paused' ? 'bg-slate-500' : colors.dot
                        }`}
                      />
                      <span className="truncate">
                        {agent.status} · {agent.department}
                      </span>
                    </div>
                  </div>
                </div>

                {agent.isLead ? (
                  <span
                    title="Executive Lead Agent"
                    className="w-6 h-6 rounded-full bg-amber-500/15 border border-amber-400/60 flex items-center justify-center shrink-0"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-300" />
                  </span>
                ) : (
                  <Sparkline data={agent.sparkline} color={colors.spark} />
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-2.5 mt-2 border-t border-slate-800/80 flex justify-end">
          <button
            type="button"
            onClick={onManageAgents}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-[#D4FF00] transition-colors"
          >
            <span>Manage Agents</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Activity Stream */}
      <section
        aria-label="Activity Stream"
        className="relative rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 shadow-lg flex-1 flex flex-col overflow-hidden"
      >
        <div className="flex items-center gap-2 pb-2.5 mb-2.5 border-b border-slate-800/90">
          <Activity className="w-4 h-4 text-[#D4FF00] shrink-0" />
          <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
            Activity Stream
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter activity stream"
          className="grid grid-cols-4 gap-1 mb-3"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'business', label: 'Business' },
              { id: 'agent', label: 'Agent' },
              { id: 'system', label: 'System' },
            ] as const
          ).map((tab) => {
            const active = activityFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeActivityFilter(tab.id)}
                className={`py-1 rounded text-[11px] font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#D4FF00] text-[#080A10] shadow-[0_0_12px_rgba(212,255,0,0.3)]'
                    : 'bg-[#151A28] text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          className="relative space-y-2.5 flex-1 overflow-y-auto pr-0.5"
          data-testid="activity-stream-list"
        >
          <div
            aria-hidden="true"
            className="absolute left-[5px] top-3 bottom-3 w-px bg-slate-800"
          />
          {filteredActivities.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              No events in this category yet.
            </div>
          ) : (
            filteredActivities.slice(0, 7).map((item) => {
              const Icon = getActivityIcon(item.iconType);
              const style = ACTIVITY_ACCENTS[item.accent] ?? ACTIVITY_ACCENTS.amber;
              return (
                <div
                  key={item.id}
                  className="relative pl-4 flex items-start gap-2.5"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute left-[2px] top-3 w-2 h-2 rounded-full ring-2 ring-[#0D1019] ${style.dot}`}
                  />
                  <div
                    className={`w-7 h-7 rounded border flex items-center justify-center shrink-0 mt-0.5 ${style.box}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-100 leading-tight truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                      {item.detail}{' '}
                      <span className="font-mono text-[10px] text-slate-500">
                        · {item.timestamp}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-2.5 mt-3 border-t border-slate-800/80 flex items-center justify-between">
          <div
            aria-hidden="true"
            className="w-16 h-1.5 hazard-stripes-magenta rounded-xs opacity-85"
          />
          <button
            type="button"
            onClick={onViewAllActivity}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-[#D4FF00] transition-colors"
          >
            <span>View All Activity</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      <div
        aria-hidden="true"
        className="hidden xl:block h-4 rounded-sm border border-slate-800/90 overflow-hidden relative bg-[#0B0D14]"
      >
        <div className="absolute right-0 top-0 bottom-0 w-28 hazard-stripes-amber opacity-80" />
      </div>
    </aside>
  );
};
