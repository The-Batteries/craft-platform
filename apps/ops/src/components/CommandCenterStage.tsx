import React from 'react';
import {
  Users,
  Boxes,
  GitBranch,
  Sparkles,
  Handshake,
  Landmark,
  MessageSquare,
  BarChart3,
  Plug,
  Zap,
  Database,
  Code2,
  ChevronRight,
  Cpu,
  Terminal,
  Layers,
  ArrowRight,
  Activity,
  BarChart2,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  FileText,
  PackageCheck,
  Rocket,
} from 'lucide-react';
import {
  AgentProviderId,
  CoreLayerId,
  EngineeringProviderDto,
  HealthSubsystemDto,
  LiveFinancialKpiDto,
  MetricsTimeframe,
  ModelMetadata,
  NavSectionId,
  OrganizationDto,
  WorkflowDto,
} from '@craft/contract';
import { CraftHexLogo, RadialGauge } from '@craft/ui';
import {
  aggregateEngineeringStats,
  calculateCompanyHealth,
  ENGINEERING_PIPELINE_STEPS,
  formatLiveMetrics,
  OPS_ASSETS,
} from '../lib/dashboardLogic';

interface CommandCenterStageProps {
  models: ModelMetadata[];
  highlightedLayer: CoreLayerId | null;
  onHighlightLayer: (layer: CoreLayerId | null) => void;
  onSelectModule: (id: NavSectionId) => void;
  onMascotClick: () => void;
  providers: EngineeringProviderDto[];
  onToggleProvider: (id: AgentProviderId) => void;
  workflows: WorkflowDto[];
  onAdvanceWorkflow: (id: string) => void;
  healthSubsystems: HealthSubsystemDto[];
  onInspectSubsystem: (sub: HealthSubsystemDto) => void;
  organization: OrganizationDto;
  liveKpis: LiveFinancialKpiDto;
  timeframe: MetricsTimeframe;
  onChangeTimeframe: (tf: MetricsTimeframe) => void;
}

const MODULE_ICONS: Record<string, React.FC<{ className?: string }>> = {
  organization: Users,
  resources: Boxes,
  workflow: GitBranch,
  intelligence: Sparkles,
  relationships: Handshake,
  finance: Landmark,
  communication: MessageSquare,
  observability: BarChart3,
  integrations: Plug,
};

const ACCENT_SHELLS: Record<
  ModelMetadata['accent'],
  { shell: string; icon: string; hoverGlow: string }
> = {
  amber: {
    shell: 'bg-gradient-to-br from-amber-300/75 via-amber-500/45 to-amber-300/65',
    icon: 'text-amber-300',
    hoverGlow: 'hover:drop-shadow-[0_0_12px_rgba(251,191,36,0.45)]',
  },
  lime: {
    shell: 'bg-gradient-to-br from-[#D4FF00]/80 via-[#D4FF00]/40 to-lime-300/70',
    icon: 'text-[#D4FF00]',
    hoverGlow: 'hover:drop-shadow-[0_0_12px_rgba(212,255,0,0.45)]',
  },
  cyan: {
    shell: 'bg-gradient-to-br from-cyan-300/80 via-cyan-500/40 to-sky-300/70',
    icon: 'text-cyan-300',
    hoverGlow: 'hover:drop-shadow-[0_0_12px_rgba(34,211,238,0.45)]',
  },
  magenta: {
    shell: 'bg-gradient-to-br from-[#FF3CA6]/80 via-pink-500/40 to-fuchsia-400/70',
    icon: 'text-pink-400',
    hoverGlow: 'hover:drop-shadow-[0_0_12px_rgba(255,31,142,0.48)]',
  },
};

const PROVIDER_META: Record<
  AgentProviderId,
  { Icon: React.FC<{ className?: string }>; activeStyle: string; iconColor: string }
> = {
  claude: {
    Icon: Sparkles,
    activeStyle: 'border-orange-400/70 bg-orange-500/15 text-orange-100',
    iconColor: 'text-orange-400',
  },
  codex: {
    Icon: Cpu,
    activeStyle: 'border-slate-300/65 bg-slate-200/12 text-white',
    iconColor: 'text-slate-100',
  },
  opencode: {
    Icon: Terminal,
    activeStyle: 'border-sky-400/70 bg-sky-500/15 text-sky-100',
    iconColor: 'text-sky-400',
  },
  acp: {
    Icon: Layers,
    activeStyle: 'border-fuchsia-400/70 bg-fuchsia-500/15 text-fuchsia-100',
    iconColor: 'text-fuchsia-400',
  },
};

const SHORT_SUBTITLES: Record<string, string> = {
  organization: 'People · Teams · Roles',
  resources: 'Assets · Capacity',
  workflow: 'Tasks · Processes',
  intelligence: 'Agents · Knowledge',
  relationships: 'Customers · Partners',
  finance: 'Ledger · Billing',
  communication: 'Inbox · Messaging',
  observability: 'Events · Health',
  integrations: 'API · Connectors',
};

function getWorkflowIcon(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes('release')) return Rocket;
  if (lower.includes('procurement')) return PackageCheck;
  return FileText;
}

export const CommandCenterStage: React.FC<CommandCenterStageProps> = ({
  models,
  highlightedLayer,
  onHighlightLayer,
  onSelectModule,
  onMascotClick,
  providers,
  onToggleProvider,
  workflows,
  onAdvanceWorkflow,
  healthSubsystems,
  onInspectSubsystem,
  liveKpis,
  timeframe,
  onChangeTimeframe,
}) => {
  const byNav: Record<string, ModelMetadata> = {};
  for (const m of models) {
    if (m.model === 'finance.invoice.line') continue;
    if (!byNav[m.navId]) byNav[m.navId] = m;
  }
  const leftModules = ['organization', 'resources', 'workflow', 'intelligence']
    .map((id) => byNav[id])
    .filter(Boolean);
  const rightModules = ['relationships', 'finance', 'communication', 'observability']
    .map((id) => byNav[id])
    .filter(Boolean);
  const integrationModule = byNav.integrations;

  const engStats = aggregateEngineeringStats(providers);
  const health = calculateCompanyHealth(healthSubsystems);
  const metrics = formatLiveMetrics(liveKpis, timeframe);

  const renderModuleCard = (mod: ModelMetadata, compact = false) => {
    const Icon = MODULE_ICONS[mod.navId] ?? Layers;
    const accent = ACCENT_SHELLS[mod.accent];
    const dimmed = highlightedLayer !== null && highlightedLayer !== mod.layer;
    const emphasized = highlightedLayer !== null && highlightedLayer === mod.layer;

    return (
      <button
        key={mod.model}
        type="button"
        onClick={() => onSelectModule(mod.navId)}
        className={`group relative w-full text-center chamfer-card p-[1px] transition-all duration-200 ${
          accent.shell
        } ${accent.hoverGlow} ${
          dimmed
            ? 'opacity-45 scale-[0.98]'
            : emphasized
            ? 'scale-[1.03]'
            : 'hover:-translate-y-0.5'
        }`}
      >
        <div
          className={`w-full h-full chamfer-card px-2 ${
            compact ? 'py-2' : 'py-2.5'
          } ${
            emphasized ? 'bg-[#12182A]/95' : 'bg-[#0B0E17]/92'
          } backdrop-blur-md transition-colors group-hover:bg-[#111625]/95`}
        >
          <div className="flex justify-center mb-1">
            <Icon className={`w-4 h-4 ${accent.icon}`} />
          </div>
          <div className="font-[var(--font-display)] font-bold text-[11.5px] leading-tight text-white group-hover:text-[#D4FF00] transition-colors whitespace-nowrap">
            {mod.title}
          </div>
          <div className="text-[10px] text-slate-300/90 mt-0.5 whitespace-nowrap">
            {SHORT_SUBTITLES[mod.navId] ?? mod.subtitle}
          </div>
        </div>
      </button>
    );
  };

  return (
    <>
      {/* 1. Hero Architecture Core */}
      <section
        aria-label="CRAFT Company OS Architecture Core"
        className="relative w-full rounded-lg overflow-hidden border border-slate-800/95 bg-[#080A12] shadow-2xl"
      >
        <img
          src={OPS_ASSETS.heroBackdrop}
          alt="Futuristic CRAFT Company OS stargate command core hall"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80 select-none pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#07090F]/88 via-[#07090F]/35 to-[#07090F]/88 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#07090F]/72 via-transparent to-[#07090F]/92 pointer-events-none"
        />

        <div className="relative z-10 px-4 pt-3.5 pb-4 lg:px-5 lg:pt-4 lg:pb-4">
          {/* Dead-center floating glowing CRAFT emblem */}
          <div
            aria-hidden="true"
            className="hidden md:flex absolute left-1/2 -translate-x-1/2 top-5 z-10 pointer-events-none"
          >
            <div className="p-2 rounded-full bg-[#090B12]/50 backdrop-blur-xs border border-[#D4FF00]/40 shadow-[0_0_28px_rgba(212,255,0,0.42)]">
              <CraftHexLogo size={42} glow />
            </div>
          </div>

          {/* Top Row */}
          <div className="flex items-start justify-between gap-4 mb-3 lg:mb-2">
            <div className="max-w-[270px]">
              <div className="font-[var(--font-display)] text-[11px] font-semibold tracking-[0.22em] text-slate-200">
                WELCOME TO
              </div>
              <h1 className="font-[var(--font-display)] font-bold text-3xl sm:text-4xl leading-[0.95] tracking-[0.06em] text-white mt-0.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                CRAFT
              </h1>
              <div className="inline-block mt-1.5 px-2.5 py-0.5 bg-[#D4FF00] text-[#07090E] font-[var(--font-display)] font-bold text-xs tracking-[0.24em] shadow-[0_0_16px_rgba(212,255,0,0.45)]">
                COMPANY OS
              </div>
              <p className="text-xs text-slate-200/95 mt-1.5 leading-snug drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
                An Operating System for Running a Company.
              </p>
            </div>

            <div className="hidden sm:flex flex-col items-end text-right font-[var(--font-display)] text-[11px] font-semibold tracking-[0.16em] space-y-0.5">
              {(
                [
                  { label: 'PLAN /', layer: 'intelligence' as CoreLayerId },
                  { label: 'EXECUTE /', layer: 'execution' as CoreLayerId },
                  { label: 'OPERATE /', layer: 'record' as CoreLayerId },
                  { label: 'GROW /', layer: null },
                ] as const
              ).map((pillar) => {
                const isSelected =
                  pillar.layer !== null && highlightedLayer === pillar.layer;
                return (
                  <button
                    key={pillar.label}
                    type="button"
                    onClick={() =>
                      onHighlightLayer(
                        highlightedLayer === pillar.layer ? null : pillar.layer,
                      )
                    }
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      isSelected
                        ? 'text-[#D4FF00] bg-[#D4FF00]/15'
                        : 'text-slate-200/90 hover:text-[#D4FF00]'
                    }`}
                  >
                    {pillar.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Zone OS Topology */}
          <div className="grid grid-cols-1 xl:grid-cols-[1.12fr_1fr_1.12fr] gap-3 items-center mt-1">
            <div className="grid grid-cols-2 gap-2">
              {leftModules.map((mod) => renderModuleCard(mod))}
            </div>

            {/* 3-Tier Holographic Pedestal */}
            <div className="flex flex-col items-center">
              <div className="w-[74%] chamfer-top-cap bg-gradient-to-b from-[#172136]/95 to-[#0D1322]/95 border-t-2 border-x border-cyan-400/75 px-3 py-1.5 text-center shadow-[0_0_24px_rgba(34,211,238,0.28)]">
                <div className="flex items-center justify-center gap-1.5">
                  <CraftHexLogo size={14} />
                  <span className="font-[var(--font-display)] font-bold text-xs tracking-[0.12em] text-white">
                    CRAFT
                  </span>
                </div>
                <div className="font-[var(--font-display)] text-[9px] tracking-[0.2em] text-cyan-200">
                  COMPANY OS
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onHighlightLayer(
                    highlightedLayer === 'intelligence' ? null : 'intelligence',
                  )
                }
                aria-pressed={highlightedLayer === 'intelligence'}
                className={`w-[92%] -mt-0.5 px-3 py-2 text-left flex items-center gap-2.5 rounded-sm border transition-all bg-gradient-to-r from-[#3D0B2B]/92 via-[#6D1048]/90 to-[#3D0B2B]/92 ${
                  highlightedLayer === 'intelligence'
                    ? 'border-[#FF66B3] shadow-[0_0_26px_rgba(255,31,142,0.65)] scale-[1.02]'
                    : 'border-[#FF1F8E]/80 hover:border-pink-300 shadow-[0_0_18px_rgba(255,31,142,0.38)]'
                }`}
              >
                <Sparkles className="w-4 h-4 text-pink-300 shrink-0" />
                <div className="min-w-0">
                  <div className="font-[var(--font-display)] font-bold text-[11px] tracking-[0.08em] text-white truncate">
                    SYSTEM OF INTELLIGENCE
                  </div>
                  <div className="text-[10px] text-pink-100/85 truncate">
                    AI Agents · Knowledge · Decision
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onHighlightLayer(
                    highlightedLayer === 'execution' ? null : 'execution',
                  )
                }
                aria-pressed={highlightedLayer === 'execution'}
                className={`w-[96%] mt-1 px-3 py-2 text-left flex items-center gap-2.5 rounded-sm border transition-all bg-gradient-to-r from-[#082E42]/92 via-[#0C4E6E]/90 to-[#082E42]/92 ${
                  highlightedLayer === 'execution'
                    ? 'border-cyan-200 shadow-[0_0_26px_rgba(0,229,255,0.65)] scale-[1.02]'
                    : 'border-cyan-400/80 hover:border-cyan-200 shadow-[0_0_18px_rgba(0,229,255,0.35)]'
                }`}
              >
                <Zap className="w-4 h-4 text-cyan-300 shrink-0" />
                <div className="min-w-0">
                  <div className="font-[var(--font-display)] font-bold text-[11px] tracking-[0.08em] text-white truncate">
                    SYSTEM OF EXECUTION
                  </div>
                  <div className="text-[10px] text-cyan-100/85 truncate">
                    Workflows · Processes · Automation
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  onHighlightLayer(highlightedLayer === 'record' ? null : 'record')
                }
                aria-pressed={highlightedLayer === 'record'}
                className={`w-full mt-1 px-3 py-2 text-left flex items-center gap-2.5 rounded-sm border transition-all bg-gradient-to-r from-[#3D2506]/92 via-[#6B3E07]/90 to-[#3D2506]/92 ${
                  highlightedLayer === 'record'
                    ? 'border-amber-200 shadow-[0_0_26px_rgba(245,158,11,0.65)] scale-[1.02]'
                    : 'border-amber-400/85 hover:border-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                }`}
              >
                <Database className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="font-[var(--font-display)] font-bold text-[11px] tracking-[0.08em] text-white truncate">
                    SYSTEM OF RECORD
                  </div>
                  <div className="text-[10px] text-amber-100/85 truncate">
                    People · Data · Resources · Finance
                  </div>
                </div>
              </button>

              <div
                aria-hidden="true"
                className="w-[86%] h-1.5 mt-1 rounded-full bg-gradient-to-r from-transparent via-amber-400/80 to-transparent blur-[1px]"
              />
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {rightModules.map((mod) => renderModuleCard(mod))}
              </div>
              <div className="flex items-center gap-2.5">
                {integrationModule && (
                  <div className="flex-1">
                    {renderModuleCard(integrationModule, true)}
                  </div>
                )}
                <button
                  type="button"
                  onClick={onMascotClick}
                  aria-label="Open CRAFT Helper Bot quick actions"
                  title="CRAFT Helper Bot — Click for system summary"
                  className="w-16 h-16 shrink-0 rounded-lg overflow-hidden border border-amber-400/60 hover:border-[#D4FF00] bg-[#07090F] shadow-[0_0_18px_rgba(251,191,36,0.3)] hover:scale-105 transition-transform"
                >
                  <img
                    src={OPS_ASSETS.mascotBot}
                    alt="CRAFT retro helper robot mascot"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Engineering OS Strip */}
      <section
        aria-label="Engineering OS delivery bar"
        className="relative rounded-md border border-slate-700/90 bg-gradient-to-r from-[#10131E] via-[#131726] to-[#10131E] overflow-hidden shadow-lg"
      >
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 bottom-0 w-1.5 hazard-stripes-lime opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute left-1.5 bottom-0 w-24 h-1 hazard-stripes-magenta opacity-90"
        />

        <div className="pl-3.5 pr-2.5 py-2 flex flex-col lg:flex-row lg:items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSelectModule('engineering')}
            className="flex items-center gap-2 text-left pr-2.5 lg:border-r border-slate-700/80 shrink-0 group"
          >
            <div className="w-8 h-8 chamfer-sm bg-[#D4FF00]/12 border border-[#D4FF00]/60 flex items-center justify-center group-hover:bg-[#D4FF00]/20 transition-colors">
              <Code2 className="w-4 h-4 text-[#D4FF00]" />
            </div>
            <div>
              <div className="font-[var(--font-display)] font-bold text-[13px] text-white group-hover:text-[#D4FF00] transition-colors leading-tight whitespace-nowrap">
                Engineering OS
              </div>
              <div className="text-[10px] text-slate-400 whitespace-nowrap">
                AI Development &amp; Delivery
              </div>
            </div>
          </button>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap xl:flex-nowrap items-center gap-1">
                <span className="text-[10.5px] font-medium text-slate-400 mr-0.5 whitespace-nowrap">
                  Agent Providers
                </span>
                {providers.map((provider) => {
                  const { Icon, activeStyle, iconColor } =
                    PROVIDER_META[provider.id];
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      onClick={() => onToggleProvider(provider.id)}
                      aria-pressed={provider.active}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold border transition-all whitespace-nowrap shrink-0 ${
                        provider.active
                          ? activeStyle
                          : 'border-slate-700/80 bg-[#0B0E17] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon
                        className={`w-3 h-3 ${
                          provider.active ? iconColor : 'text-slate-500'
                        }`}
                      />
                      <span>{provider.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-1 font-mono text-[10.5px] tabular-nums">
                  <span className="px-1.5 py-0.5 rounded bg-[#0A0D16] border border-slate-700/80 text-slate-300 whitespace-nowrap">
                    Worktrees{' '}
                    <strong className="text-emerald-400">{engStats.worktrees}</strong>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#0A0D16] border border-slate-700/80 text-slate-300 whitespace-nowrap">
                    Threads{' '}
                    <strong className="text-fuchsia-400">{engStats.threads}</strong>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#0A0D16] border border-slate-700/80 text-slate-300 whitespace-nowrap">
                    Running{' '}
                    <strong className="text-cyan-400">{engStats.running}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectModule('engineering')}
                  aria-label="Open Engineering OS workspace"
                  className="w-6 h-6 rounded bg-slate-800/80 hover:bg-[#D4FF00] text-slate-300 hover:text-[#080A10] flex items-center justify-center transition-colors shrink-0"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 pt-0.5 border-t border-slate-800/80">
              {ENGINEERING_PIPELINE_STEPS.map((step, idx) => (
                <React.Fragment key={step}>
                  <span className="whitespace-nowrap">{step}</span>
                  {idx < ENGINEERING_PIPELINE_STEPS.length - 1 && (
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Bottom 3-Column Operations Grid */}
      <section
        aria-label="Company Operations Overview"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
      >
        {/* Active Workflows */}
        <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800/90">
              <div className="flex items-center gap-2 min-w-0">
                <GitBranch className="w-4 h-4 text-[#D4FF00] shrink-0" />
                <h2 className="font-[var(--font-display)] font-bold text-sm text-white truncate">
                  Active Workflows
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectModule('workflow')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-[#D4FF00] transition-colors whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-3">
              {workflows.slice(0, 3).map((wf) => {
                const Icon = getWorkflowIcon(wf.title);
                const isPending = wf.status === 'Pending';
                const isCompleted = wf.status === 'Completed';
                return (
                  <div
                    key={wf.id}
                    className="flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className="w-7 h-7 rounded bg-slate-800/80 border border-slate-700/80 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-3.5 h-3.5 text-slate-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {wf.title}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {wf.department} · {wf.progress}%
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 mt-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isCompleted
                                ? 'bg-emerald-400'
                                : isPending
                                ? 'bg-amber-400/50'
                                : 'bg-gradient-to-r from-[#D4FF00] to-cyan-400'
                            }`}
                            style={{
                              width: `${Math.max(wf.progress, isPending ? 4 : 8)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAdvanceWorkflow(wf.id)}
                      aria-label={`Advance workflow ${wf.title}`}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border transition-all whitespace-nowrap shrink-0 ${
                        isCompleted
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                          : isPending
                          ? 'border-amber-400/70 bg-amber-500/12 text-amber-300 hover:bg-amber-500/25'
                          : 'border-[#D4FF00]/65 bg-[#D4FF00]/12 text-[#D4FF00] hover:bg-[#D4FF00]/25'
                      }`}
                    >
                      {isCompleted ? (
                        <RotateCcw className="w-2.5 h-2.5" />
                      ) : (
                        <Play className="w-2.5 h-2.5" />
                      )}
                      <span>{wf.status}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Company Health */}
        <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 flex flex-col justify-between shadow-lg">
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800/90">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#D4FF00] shrink-0" />
              <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
                Company Health
              </h2>
            </div>
            <span className="font-mono text-[10px] text-slate-400 tabular-nums">
              {health.attentionCount === 0
                ? 'All nominal'
                : `${health.attentionCount} attention`}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 flex-1">
            <RadialGauge
              score={health.score}
              label={health.label}
              testId="company-health-score"
            />
            <div className="flex-1 min-w-0 space-y-1">
              {healthSubsystems.map((sub) => {
                const isAttention = sub.status === 'attention';
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onInspectSubsystem(sub)}
                    className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs text-left transition-colors ${
                      isAttention
                        ? 'text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/35 font-semibold'
                        : 'text-slate-200 hover:bg-slate-800/70'
                    }`}
                  >
                    {isAttention ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">{sub.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Key Metrics (Live Ledger) */}
        <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 flex flex-col justify-between shadow-lg md:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between gap-1.5 pb-2.5 mb-2.5 border-b border-slate-800/90">
            <div className="flex items-center gap-1.5 min-w-0">
              <BarChart2 className="w-3.5 h-3.5 text-[#D4FF00] shrink-0" />
              <h2 className="font-[var(--font-display)] font-bold text-[13px] text-white whitespace-nowrap">
                Key Metrics{' '}
                <span className="text-emerald-400 font-mono font-semibold text-[10px]">
                  LIVE
                </span>
              </h2>
            </div>

            <label className="sr-only" htmlFor="metrics-timeframe">
              Metrics timeframe
            </label>
            <select
              id="metrics-timeframe"
              value={timeframe}
              onChange={(e) =>
                onChangeTimeframe(e.target.value as MetricsTimeframe)
              }
              className="bg-[#141927] border border-slate-700/80 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer shrink-0"
            >
              <option value="this-month">This Month</option>
              <option value="last-quarter">Quarter Run-Rate</option>
              <option value="ytd">Annualized</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 flex-1">
            <button
              type="button"
              onClick={() => onSelectModule('finance')}
              className="rounded bg-[#121624] hover:bg-[#171C2E] border border-slate-800/90 hover:border-amber-400/50 p-2.5 flex flex-col justify-between text-left transition-colors"
            >
              <div className="text-[11px] text-slate-400">Ledger Revenue</div>
              <div className="mt-1">
                <div
                  data-testid="metric-revenue"
                  className="font-[var(--font-display)] font-bold text-[15px] text-white tabular-nums"
                >
                  {metrics.revenueFormatted}
                </div>
                <div className="font-mono text-[10px] font-semibold text-emerald-400 tabular-nums truncate">
                  {metrics.revenueSublabel}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectModule('relationships')}
              className="rounded bg-[#121624] hover:bg-[#171C2E] border border-slate-800/90 hover:border-cyan-400/50 p-2.5 flex flex-col justify-between text-left transition-colors"
            >
              <div className="text-[11px] text-slate-400">Active Accounts</div>
              <div className="mt-1">
                <div
                  data-testid="metric-customers"
                  className="font-[var(--font-display)] font-bold text-[15px] text-white tabular-nums"
                >
                  {metrics.customersFormatted}
                </div>
                <div className="font-mono text-[10px] font-semibold text-cyan-300">
                  {metrics.customersSublabel}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectModule('resources')}
              className="rounded bg-[#121624] hover:bg-[#171C2E] border border-slate-800/90 hover:border-amber-400/50 p-2.5 flex flex-col justify-between text-left transition-colors"
            >
              <div className="text-[11px] text-slate-400">
                Resource Load
              </div>
              <div className="mt-1">
                <div className="font-[var(--font-display)] font-bold text-[15px] text-white tabular-nums">
                  {metrics.utilizationFormatted}
                </div>
                <div className="font-mono text-[10px] font-semibold text-amber-300">
                  {metrics.utilizationSublabel}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectModule('workflow')}
              className="rounded bg-[#121624] hover:bg-[#171C2E] border border-slate-800/90 hover:border-[#D4FF00]/50 p-2.5 flex flex-col justify-between text-left transition-colors"
            >
              <div className="text-[11px] text-slate-400">
                Workflow Throughput
              </div>
              <div className="mt-1">
                <div className="font-[var(--font-display)] font-bold text-[15px] text-white tabular-nums">
                  {metrics.throughputFormatted}
                </div>
                <div className="font-mono text-[10px] font-semibold text-[#D4FF00]">
                  {metrics.throughputSublabel}
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>
    </>
  );
};
