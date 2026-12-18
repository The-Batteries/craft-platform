import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Bot,
  GitBranch,
  Layers,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  Send,
  Sparkles,
  Loader2,
  ShieldCheck,
  FileCheck2,
  ArrowUpRight,
} from 'lucide-react';
import {
  AgentExecutionResultDto,
  AgentProposedActionDto,
  AiAgentDto,
  HealthSubsystemDto,
  ModelMetadata,
  NavSectionId,
  WorkflowDto,
  WorkspaceDto,
} from '@craft/contract';
import { ModalFrame } from '@craft/ui';
import { GRADE_STYLE } from './corpus/corpusStyles';
import {
  OPS_ASSETS,
  OpsCommandResult,
  searchOpsCommands,
} from '../lib/dashboardLogic';

export const CommandPaletteModal: React.FC<{
  open: boolean;
  onClose: () => void;
  models: ModelMetadata[];
  workflows: WorkflowDto[];
  agents: AiAgentDto[];
  onSelectResult: (result: OpsCommandResult) => void;
}> = ({ open, onClose, models, workflows, agents, onSelectResult }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const results = searchOpsCommands(query, models, workflows, agents);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CRAFT Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-xl rounded-lg border border-cyan-500/50 bg-[#0C101A] shadow-[0_0_40px_rgba(0,229,255,0.2)] overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-800">
          <Search className="w-4 h-4 text-[#D4FF00] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask CRAFT, jump to metadata OS module, run workflow, or inspect addons..."
            aria-label="Command palette search"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70">
          {results.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No matching results for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => {
                  onSelectResult(res);
                  onClose();
                }}
                className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-800/70 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded bg-slate-800/90 border border-slate-700 flex items-center justify-center shrink-0">
                    {res.kind === 'agent' ? (
                      <Bot className="w-3.5 h-3.5 text-cyan-400" />
                    ) : res.kind === 'workflow' ? (
                      <GitBranch className="w-3.5 h-3.5 text-[#D4FF00]" />
                    ) : res.kind === 'action' ? (
                      <Zap className="w-3.5 h-3.5 text-pink-400" />
                    ) : (
                      <Layers className="w-3.5 h-3.5 text-amber-300" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white group-hover:text-[#D4FF00] truncate">
                      {res.label}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {res.sublabel}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[10px] uppercase text-slate-500 shrink-0">
                  {res.kind}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const AGENT_PRESET_PROMPTS: Record<string, string> = {
  Finance: 'Audit pending invoices and recommend a treasury settlement plan aligned with Mizan & Kitabah.',
  Engineering: 'Review active release pipelines and verify quality gate readiness before deployment.',
  Operations: 'Propose a rebalancing plan for high-load compute clusters and active hardware procurement.',
  Sales: 'Prioritize enterprise pipeline opportunities with ethical contract verification controls.',
  'Executive Office': 'Synthesize an executive risk & cashflow briefing from current Financial OS KPIs.',
};

export const AgentInspectorDrawer: React.FC<{
  agent: AiAgentDto | null;
  onClose: () => void;
  onTogglePause: (agentId: string) => void;
  onDispatchTask: (agentId: string, task: string) => Promise<void> | void;
  onRunLiveAi: (agentId: string, objective: string) => Promise<AgentExecutionResultDto>;
  onApplyProposal?: (
    agentId: string,
    proposal: AgentProposedActionDto,
  ) => Promise<{ model: string; recordId?: string }>;
  onOpenLinkedRecord?: (model: string, recordId: string) => void;
  onOpenAudit: () => void;
}> = ({
  agent,
  onClose,
  onTogglePause,
  onDispatchTask,
  onRunLiveAi,
  onApplyProposal,
  onOpenLinkedRecord,
  onOpenAudit,
}) => {
  const [taskInput, setTaskInput] = useState('');
  const [error, setError] = useState('');
  const [runningAi, setRunningAi] = useState(false);
  const [aiResult, setAiResult] = useState<AgentExecutionResultDto | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [appliedMap, setAppliedMap] = useState<
    Record<string, { model: string; recordId?: string }>
  >({});

  useEffect(() => {
    setError('');
    setAiResult(null);
    setApplyingId(null);
    setAppliedMap({});
    if (agent) {
      setTaskInput(
        AGENT_PRESET_PROMPTS[agent.department] ??
          `Prepare a corpus-grounded operational plan for ${agent.department}.`,
      );
    }
  }, [agent?.id]);

  if (!agent) return null;

  const handleRunLiveAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskInput.trim();
    if (trimmed.length < 5) {
      setError('Enter an objective (at least 5 characters) for the live AI agent.');
      return;
    }
    setRunningAi(true);
    setError('');
    setAppliedMap({});
    try {
      const res = await onRunLiveAi(agent.id, trimmed);
      setAiResult(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to execute live AI agent.',
      );
    } finally {
      setRunningAi(false);
    }
  };

  const handleApplyProposal = async (proposal: AgentProposedActionDto) => {
    if (!onApplyProposal) return;
    setApplyingId(proposal.id);
    setError('');
    try {
      const res = await onApplyProposal(agent.id, proposal);
      setAppliedMap((prev) => ({
        ...prev,
        [proposal.id]: { model: res.model, recordId: res.recordId },
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Proposed ORM action blocked or failed.',
      );
    } finally {
      setApplyingId(null);
    }
  };

  const handleQuickDispatch = async () => {
    const trimmed = taskInput.trim();
    if (!trimmed) {
      setError('Enter a task directive for this agent.');
      return;
    }
    setError('');
    try {
      await onDispatchTask(agent.id, trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Task blocked or failed.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${agent.name}`}
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg h-full bg-[#0C101A] border-l border-slate-700/90 p-5 flex flex-col justify-between shadow-2xl overflow-y-auto">
        <div className="space-y-4">
          <div className="flex items-start justify-between border-b border-slate-800 pb-3">
            <div>
              <div className="font-[var(--font-display)] font-bold text-lg text-white">
                {agent.name}
              </div>
              <div className="text-xs text-slate-400">
                {agent.department} · {agent.role}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close agent inspector"
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded bg-[#121725] border border-slate-800">
              <div className="text-[11px] text-slate-400">Status</div>
              <div className="font-[var(--font-display)] font-bold text-base text-[#D4FF00] mt-0.5">
                {agent.status}
              </div>
            </div>
            <div className="p-3 rounded bg-[#121725] border border-slate-800">
              <div className="text-[11px] text-slate-400">Tasks Completed</div>
              <div className="font-[var(--font-display)] font-bold text-base text-white mt-0.5 tabular-nums">
                {agent.tasksCompleted}
              </div>
            </div>
          </div>

          <div className="p-3 rounded bg-[#121725] border border-slate-800">
            <div className="text-[11px] text-slate-400 mb-1">Active Task</div>
            <div className="text-xs text-slate-100 leading-relaxed">
              {agent.currentTask}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onTogglePause(agent.id)}
            className="w-full py-2 px-3 rounded border border-slate-700 hover:border-cyan-400 bg-slate-800/70 text-xs font-semibold text-white flex items-center justify-center gap-2 transition-colors"
          >
            {agent.status === 'Paused' ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#D4FF00]" />
                <span>Resume Autonomous Execution</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-amber-300" />
                <span>Pause Agent</span>
              </>
            )}
          </button>

          <form
            onSubmit={handleRunLiveAi}
            className="space-y-2.5 pt-2 border-t border-slate-800"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="dispatch-task-input"
                className="block font-[var(--font-display)] font-bold text-xs text-white"
              >
                Live AI Execution (Grounded in Divine Corpus)
              </label>
              <span className="font-mono text-[10px] text-cyan-300">
                gemini-4-hydrogen
              </span>
            </div>
            {error && (
              <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
                {error}
              </div>
            )}
            <textarea
              id="dispatch-task-input"
              rows={3}
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              placeholder={`Give ${agent.name} an operational objective...`}
              className="w-full p-2.5 rounded bg-[#090C14] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={runningAi}
                className="flex-1 py-2 px-3 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] disabled:opacity-60 text-[#07090E] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                {runningAi ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{runningAi ? 'Running Gemini + Corpus Gate...' : 'Run Live AI Brief'}</span>
              </button>
              <button
                type="button"
                disabled={runningAi}
                onClick={handleQuickDispatch}
                className="py-2 px-3 rounded bg-[#141A29] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Send className="w-3 h-3" />
                <span>Queue Only</span>
              </button>
            </div>
          </form>

          {aiResult && (
            <div className="p-3.5 rounded-lg bg-[#0A0F1A] border border-cyan-500/40 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="font-mono text-[11px] font-bold text-emerald-300">
                    {aiResult.verdict}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold tabular-nums ${GRADE_STYLE[aiResult.grade]}`}
                >
                  {aiResult.corpusScore.toFixed(1)} / 100 · GRADE {aiResult.grade}
                </span>
              </div>

              <p className="text-xs text-slate-100 leading-relaxed">{aiResult.summary}</p>

              {aiResult.actionSteps.length > 0 && (
                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase text-cyan-300">
                    Execution Steps
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-300">
                    {aiResult.actionSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}

              {aiResult.riskNotes.length > 0 && (
                <div className="space-y-1">
                  <div className="font-mono text-[10px] uppercase text-amber-300">
                    Guardrails &amp; Risk Notes
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-400">
                    {aiResult.riskNotes.map((note, i) => (
                      <li key={i}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {aiResult.proposedActions && aiResult.proposedActions.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <div className="font-mono text-[10px] uppercase text-[#D4FF00]">
                    Proposed ORM Actions (Corpus Gated)
                  </div>
                  {aiResult.proposedActions.map((prop) => {
                    const applied = appliedMap[prop.id];
                    const isBlocked = prop.verdict === 'BLOCKED';
                    const isApplying = applyingId === prop.id;
                    return (
                      <div
                        key={prop.id}
                        className="p-2.5 rounded bg-[#080B12] border border-slate-800 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white">
                              {prop.title}
                            </div>
                            <div className="font-mono text-[10px] text-cyan-300 mt-0.5">
                              {prop.operation} · {prop.model}
                              {prop.recordId ? ` (${prop.recordId})` : ''}
                              {prop.actionName ? ` → ${prop.actionName}()` : ''}
                            </div>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded border font-mono text-[9.5px] font-bold shrink-0 ${GRADE_STYLE[prop.grade]}`}
                          >
                            {prop.corpusScore.toFixed(1)} · {prop.grade}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug">
                          {prop.rationale}
                        </p>
                        {isBlocked && prop.blockedReason && (
                          <div className="p-2 rounded bg-rose-500/10 border border-rose-500/35 text-[11px] text-rose-200">
                            {prop.blockedReason}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {applied ? (
                            <>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Applied &amp; Audited</span>
                              </span>
                              {applied.recordId && onOpenLinkedRecord && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onOpenLinkedRecord(applied.model, applied.recordId!);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-cyan-500/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-[11px] font-semibold"
                                >
                                  <span>Open Record</span>
                                  <ArrowUpRight className="w-3 h-3" />
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={!onApplyProposal || isBlocked || isApplying}
                              onClick={() => void handleApplyProposal(prop)}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] disabled:opacity-45 text-[#07090E] text-[11px] font-bold transition-colors"
                            >
                              {isApplying ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Zap className="w-3 h-3" />
                              )}
                              <span>
                                {isBlocked
                                  ? 'Blocked by Corpus Gate'
                                  : isApplying
                                  ? 'Applying...'
                                  : 'Approve & Apply'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {aiResult.citedVerseIds.map((cid) => (
                  <span
                    key={cid}
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] border ${
                      cid.startsWith('QUR-')
                        ? 'bg-[#D4FF00]/10 text-[#D4FF00] border-[#D4FF00]/40'
                        : 'bg-cyan-500/10 text-cyan-200 border-cyan-500/35'
                    }`}
                  >
                    {cid}
                  </span>
                ))}
                {aiResult.ontologyNodes.map((nid) => (
                  <span
                    key={nid}
                    className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    {nid}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAudit();
                }}
                className="w-full py-1.5 px-3 rounded bg-slate-800/80 hover:bg-slate-800 text-xs font-medium text-cyan-300 flex items-center justify-center gap-1.5"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Inspect Recorded Entry in Audit Trail</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const HealthInspectorModal: React.FC<{
  subsystem: HealthSubsystemDto | null;
  onClose: () => void;
  onResolve: (id: string) => void;
  onOpenObservability: () => void;
}> = ({ subsystem, onClose, onResolve, onOpenObservability }) => {
  if (!subsystem) return null;
  const isAttention = subsystem.status === 'attention';

  return (
    <ModalFrame
      open
      title={subsystem.name}
      subtitle={`Uptime ${subsystem.uptime} · Latency ${subsystem.latencyMs}ms`}
      onClose={onClose}
    >
      <div className="flex items-start gap-2.5 p-3 rounded bg-[#121725] border border-slate-800 text-xs text-slate-200">
        {isAttention ? (
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        )}
        <span>{subsystem.detail}</span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            onOpenObservability();
            onClose();
          }}
          className="text-xs text-cyan-400 hover:text-[#D4FF00] font-medium"
        >
          Open Observability OS →
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded text-xs text-slate-300 hover:bg-slate-800"
          >
            Close
          </button>
          {isAttention && (
            <button
              type="button"
              onClick={() => {
                onResolve(subsystem.id);
                onClose();
              }}
              className="px-4 py-1.5 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] text-[#07090E] text-xs font-bold"
            >
              Rebalance &amp; Resolve
            </button>
          )}
        </div>
      </div>
    </ModalFrame>
  );
};

export const CreateWorkspaceModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, icon: WorkspaceDto['icon']) => void;
}> = ({ open, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<WorkspaceDto['icon']>('product');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Workspace name is required.');
      return;
    }
    onCreate(name.trim(), icon);
    setName('');
    setError('');
    onClose();
  };

  return (
    <ModalFrame open={open} title="Create Workspace" onClose={onClose} maxWidthClass="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <div className="text-xs text-rose-400">{error}</div>}
        <div>
          <label htmlFor="ws-name-input" className="block text-xs text-slate-300 mb-1">
            Workspace Name *
          </label>
          <input
            id="ws-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. R&D Lab"
            className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div>
          <label htmlFor="ws-icon-select" className="block text-xs text-slate-300 mb-1">
            Category
          </label>
          <select
            id="ws-icon-select"
            value={icon}
            onChange={(e) => setIcon(e.target.value as WorkspaceDto['icon'])}
            className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
          >
            <option value="company">Company</option>
            <option value="engineering">Engineering</option>
            <option value="product">Product</option>
            <option value="operations">Operations</option>
            <option value="growth">Growth</option>
            <option value="finance">Finance</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded text-xs text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] text-[#07090E] text-xs font-bold"
          >
            Add Workspace
          </button>
        </div>
      </form>
    </ModalFrame>
  );
};

export const InfoModal: React.FC<{
  mode: 'help' | 'cassette' | 'mascot' | null;
  onClose: () => void;
  onQuickJump: (nav: NavSectionId) => void;
  onOpenAddons: () => void;
}> = ({ mode, onClose, onQuickJump, onOpenAddons }) => {
  if (!mode) return null;

  const title =
    mode === 'help'
      ? 'CRAFT Monorepo & Shortcuts Guide'
      : mode === 'cassette'
      ? 'RockSoul DX — The Living Universe'
      : 'CRAFT Helper Bot — Quick Diagnostics';

  return (
    <ModalFrame open title={title} onClose={onClose}>
      {mode === 'help' && (
        <div className="space-y-3 text-xs text-slate-300">
          <p>
            CRAFT runs on an Odoo-style modular monorepo: every OS module is a
            separate <code className="text-cyan-300">packages/addon-*</code>{' '}
            package declaring MikroORM entities and UI metadata rendered
            dynamically by <code className="text-cyan-300">@craft/ui</code>.
          </p>
          <div className="rounded bg-[#121725] border border-slate-800 p-3 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between">
              <span>Command Palette</span>
              <span className="text-[#D4FF00]">⌘K / Ctrl+K</span>
            </div>
            <div className="flex justify-between">
              <span>Inspect Addon Kernel</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAddons();
                }}
                className="text-cyan-300 hover:underline"
              >
                Open Registry →
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === 'cassette' && (
        <div className="space-y-3 text-center">
          <img
            src={OPS_ASSETS.cassetteArt}
            alt="RockSoul DX cassette deck"
            referrerPolicy="no-referrer"
            className="w-full h-36 object-cover rounded border border-[#FF1F8E]/40"
          />
          <p className="text-xs text-slate-300 leading-relaxed">
            RockSoul DX Co. runs on CRAFT Monorepo v1.0.0 — decoupled{' '}
            <code className="text-cyan-300">apps/api</code> (MikroORM + Addon
            Kernel + Corpus Runtime Gate) and <code className="text-cyan-300">apps/ops</code>{' '}
            (Metadata UI + Executive Mode).
          </p>
        </div>
      )}

      {mode === 'mascot' && (
        <div className="flex items-start gap-3">
          <img
            src={OPS_ASSETS.mascotBot}
            alt="CRAFT Helper Bot"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-lg border border-amber-400/50 object-cover shrink-0"
          />
          <div className="space-y-2 text-xs text-slate-200">
            <p>
              All 8 Odoo-style addons are active on MikroORM! Open any OS module
              to switch between List, Kanban, and live Metadata Schema views.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAddons();
                }}
                className="px-2.5 py-1 rounded bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 text-[11px] font-semibold"
              >
                View Addon Kernel
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickJump('observability');
                  onClose();
                }}
                className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[11px] font-semibold"
              >
                Inspect Health
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
        >
          Done
        </button>
      </div>
    </ModalFrame>
  );
};
