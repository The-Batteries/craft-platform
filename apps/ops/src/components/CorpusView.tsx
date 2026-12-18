import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Network,
  Scale,
  XCircle,
} from 'lucide-react';
import type { DivineCorpusOverviewResponse } from '@craft/contract';
import { apiClient } from '../lib/apiClient';
import { GRADE_STYLE } from './corpus/corpusStyles';
import { DomainMatrixTab } from './corpus/DomainMatrixTab';
import { CorpusExplorerTab } from './corpus/CorpusExplorerTab';
import { OntologyGraphTab } from './corpus/OntologyGraphTab';
import { WorkEvaluatorTab } from './corpus/WorkEvaluatorTab';

interface CorpusViewProps {
  onBack: () => void;
  onEvaluated?: () => void;
}

type CorpusTab = 'matrix' | 'corpus' | 'ontology' | 'evaluator';

const TABS = [
  { id: 'matrix', label: 'Domain Matrix (8×5)', Icon: Scale },
  { id: 'corpus', label: '4-Kitab Corpus', Icon: BookOpenCheck },
  { id: 'ontology', label: 'Divine Ontology', Icon: Network },
  { id: 'evaluator', label: 'Work Evaluator', Icon: Compass },
] as const;

export const CorpusView: React.FC<CorpusViewProps> = ({ onBack, onEvaluated }) => {
  const [activeTab, setActiveTab] = useState<CorpusTab>('matrix');
  const [overview, setOverview] = useState<DivineCorpusOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiClient
      .getCorpusOverview()
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load Divine Corpus & Scoring Matrix.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      aria-label="Divine Corpus and Domain Scoring Matrix"
      className="rounded-lg border border-slate-800/95 bg-[#0B0F18] p-4 lg:p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/90">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 hover:text-[#D4FF00] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Command Center</span>
          </button>
          <h1 className="font-[var(--font-display)] font-bold text-xl text-white">
            Divine ↔ Ontology ↔ Corpus Engine &amp; 8×5 Scoring Matrix
          </h1>
          <p className="text-xs text-slate-400">
            Al-Qur&apos;an (Primary Criterion) + Taurat · Zabur · Injil (Complementary) · Active Runtime Gate for Finance, Workflows &amp; AI Agents
          </p>
        </div>

        {overview && (
          <div className="font-mono text-[11px] text-slate-400 px-2.5 py-1 rounded bg-[#121622] border border-slate-800">
            Dataset v{overview.datasetVersion} · {overview.totalEntries} Scriptural Entries
          </div>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Divine Corpus and Scoring Matrix sections"
        className="flex flex-wrap items-center gap-1.5"
      >
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold ${
                active
                  ? 'bg-[#D4FF00] text-[#07090E]'
                  : 'bg-[#121622] text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading || !overview ? (
        <div className="py-16 text-center font-mono text-xs text-slate-400">
          Loading Divine Corpus Dataset (Al-Qur&apos;an + 3 Kitab), Ontology Graph &amp; Scoring Matrix...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Enterprise Alignment Index
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-[var(--font-display)] text-xl font-bold text-[#D4FF00] tabular-nums">
                  {overview.verification.averageEnterpriseScore}
                </span>
                <span className="text-xs font-mono text-slate-400">/ 100</span>
                <span
                  className={`ml-auto px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${GRADE_STYLE[overview.verification.enterpriseGrade]}`}
                >
                  GRADE {overview.verification.enterpriseGrade}
                </span>
              </div>
            </div>

            <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                4-Kitab Corpus Dataset
              </div>
              <div className="mt-1 font-[var(--font-display)] text-lg font-bold text-slate-100 tabular-nums">
                {overview.totalEntries} Entries
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                Qur&apos;an {overview.scriptureStats.quran} · Taurat {overview.scriptureStats.taurat} · Zabur {overview.scriptureStats.zabur} · Injil {overview.scriptureStats.injil}
              </div>
            </div>

            <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Divine Ontology Graph
              </div>
              <div className="mt-1 font-[var(--font-display)] text-lg font-bold text-cyan-300 tabular-nums">
                {overview.ontologyNodes.length} Core Nodes
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                Amanah · Kitabah · Shura · Mizan · Itqan
              </div>
            </div>

            <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Plan ↔ Task Compliance
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                {overview.verification.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span className="font-[var(--font-display)] text-base font-bold text-slate-100 tabular-nums">
                  {overview.verification.plansCompliant}/{overview.verification.plansChecked} Plans ·{' '}
                  {overview.verification.tasksCompliant}/{overview.verification.tasksChecked} Tasks
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-emerald-300">
                {overview.verification.valid
                  ? '100% Rule 06 Gate Verified'
                  : `${overview.verification.errors.length} violation(s)`}
              </div>
            </div>
          </div>

          {activeTab === 'matrix' && (
            <DomainMatrixTab rows={overview.domainMatrix} dimensions={overview.dimensions} />
          )}
          {activeTab === 'corpus' && (
            <CorpusExplorerTab
              entries={overview.corpusEntries}
              domains={overview.domains}
              scriptureStats={overview.scriptureStats}
            />
          )}
          {activeTab === 'ontology' && <OntologyGraphTab nodes={overview.ontologyNodes} />}
          {activeTab === 'evaluator' && (
            <WorkEvaluatorTab
              domains={overview.domains}
              dimensions={overview.dimensions}
              corpusEntries={overview.corpusEntries}
              ontologyNodes={overview.ontologyNodes}
              onError={(msg) => {
                setError(msg);
                if (!msg && onEvaluated) onEvaluated();
              }}
            />
          )}
        </>
      )}
    </section>
  );
};
