import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Download,
  FileDiff,
  FileJson,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { DecisionAuditDto, FieldAuditLogDto } from '@craft/contract';
import { apiClient } from '../lib/apiClient';
import { GRADE_STYLE } from './corpus/corpusStyles';

interface AuditTrailViewProps {
  onBack: () => void;
}

const VERDICT_STYLE: Record<DecisionAuditDto['verdict'], string> = {
  APPROVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  REVIEW_REQUIRED: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  BLOCKED: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'decisions' | 'fields'>('decisions');
  const [records, setRecords] = useState<DecisionAuditDto[]>([]);
  const [fieldLogs, setFieldLogs] = useState<FieldAuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('all');
  const [verdict, setVerdict] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [decisions, fields] = await Promise.all([
        apiClient.listDecisionAudits({ q: query, source, verdict }),
        apiClient.listFieldAudits({ q: query, method: methodFilter }),
      ]);
      setRecords(decisions);
      setFieldLogs(fields);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load audit ledger.',
      );
    } finally {
      setLoading(false);
    }
  }, [query, source, verdict, methodFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRecords();
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const approvedCount = records.filter((r) => r.verdict === 'APPROVED').length;
  const blockedCount = records.filter((r) => r.verdict === 'BLOCKED').length;
  const aiRunsCount = records.filter((r) => Boolean(r.aiModel)).length;

  const handleExport = async (format: 'csv' | 'json') => {
    if (activeTab === 'decisions') {
      await apiClient.downloadDecisionAuditExport(format, {
        q: query,
        source,
        verdict,
      });
    } else {
      await apiClient.downloadFieldAuditExport(format, {
        q: query,
        method: methodFilter,
      });
    }
  };

  return (
    <section
      aria-label="Audit Trail Ledger"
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
            Kitabah Audit Trail &amp; Field Change Log
          </h1>
          <p className="text-xs text-slate-400">
            Immutable MikroORM audit ledger covering Corpus-gated decisions and Odoo-parity old → new field value diffs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExport('csv')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#121622] hover:bg-slate-800 border border-slate-700 hover:border-cyan-400 text-xs font-semibold text-cyan-200 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExport('json')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] text-[#07090E] text-xs font-bold transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Export JSON</span>
            <Download className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('decisions')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
            activeTab === 'decisions'
              ? 'bg-[#D4FF00] text-[#07090E]'
              : 'bg-[#121622] text-slate-300 border border-slate-800 hover:text-white'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Corpus Decisions ({records.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fields')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
            activeTab === 'fields'
              ? 'bg-cyan-400 text-[#07090E]'
              : 'bg-[#121622] text-slate-300 border border-slate-800 hover:text-white'
          }`}
        >
          <FileDiff className="w-3.5 h-3.5" />
          <span>Field Change Log ({fieldLogs.length})</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase text-slate-400">Audited Decisions</div>
          <div className="mt-1 font-[var(--font-display)] text-xl font-bold text-white tabular-nums">
            {records.length}
          </div>
        </div>
        <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase text-slate-400">Corpus Approved</div>
          <div className="mt-1 font-[var(--font-display)] text-xl font-bold text-emerald-300 tabular-nums">
            {approvedCount}
          </div>
        </div>
        <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase text-slate-400">Guardrail Blocked</div>
          <div className="mt-1 font-[var(--font-display)] text-xl font-bold text-rose-300 tabular-nums">
            {blockedCount}
          </div>
        </div>
        <div className="p-3 rounded bg-[#0D111C] border border-slate-800/90">
          <div className="text-[10px] font-mono uppercase text-slate-400">
            {activeTab === 'fields' ? 'Field Mutations' : 'Live Gemini Runs'}
          </div>
          <div className="mt-1 font-[var(--font-display)] text-xl font-bold text-cyan-300 tabular-nums">
            {activeTab === 'fields' ? fieldLogs.length : aiRunsCount}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === 'decisions'
                ? 'Search actor, action, verse ID (e.g. QUR-002-282), or rationale...'
                : 'Search model, record name, field label, or old/new value...'
            }
            aria-label="Filter audit records"
            className="w-full pl-8 pr-3 py-1.5 rounded bg-[#121622] border border-slate-700/80 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>

        {activeTab === 'decisions' ? (
          <>
            <select
              aria-label="Filter by decision source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="px-2.5 py-1.5 rounded bg-[#121622] border border-slate-700/80 text-xs text-slate-200"
            >
              <option value="all">All Sources</option>
              <option value="agent">AI Agents</option>
              <option value="finance">Financial OS</option>
              <option value="workflow">Workflow OS</option>
              <option value="governance">Governance</option>
            </select>

            <select
              aria-label="Filter by corpus verdict"
              value={verdict}
              onChange={(e) => setVerdict(e.target.value)}
              className="px-2.5 py-1.5 rounded bg-[#121622] border border-slate-700/80 text-xs text-slate-200"
            >
              <option value="all">All Verdicts</option>
              <option value="APPROVED">Approved</option>
              <option value="REVIEW_REQUIRED">Review Required</option>
              <option value="BLOCKED">Blocked</option>
            </select>
          </>
        ) : (
          <select
            aria-label="Filter by ORM mutation method"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded bg-[#121622] border border-slate-700/80 text-xs text-slate-200"
          >
            <option value="all">All Methods</option>
            <option value="create">Create</option>
            <option value="write">Write</option>
            <option value="action">Action</option>
            <option value="archive">Archive</option>
            <option value="unlink">Unlink</option>
          </select>
        )}

        <button
          type="button"
          onClick={() => void fetchRecords()}
          aria-label="Refresh audit trail"
          className="p-1.5 rounded bg-[#121622] border border-slate-700/80 text-slate-300 hover:text-white"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-3 rounded bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      {activeTab === 'fields' ? (
        fieldLogs.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No field change diffs match your filter.
          </div>
        ) : (
          <div className="space-y-2.5">
            {fieldLogs.map((log) => (
              <article
                key={log.id}
                className="p-3.5 rounded-lg bg-[#0F1421] border border-slate-800/95 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/35">
                      {log.method}
                    </span>
                    <span className="font-mono text-xs font-semibold text-white">
                      {log.model} · {log.recordName}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {log.userName} · {log.companyId} · {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>

                {log.lines.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 pt-1">
                    {log.lines.map((line) => (
                      <div
                        key={line.id}
                        className="px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-800 flex flex-wrap items-center gap-1.5 text-xs"
                      >
                        <span className="font-semibold text-slate-300">{line.fieldLabel}:</span>
                        <span className="font-mono text-rose-300 line-through">
                          {line.oldValue || '∅'}
                        </span>
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span className="font-mono text-[#D4FF00] font-semibold">
                          {line.newValue || '∅'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )
      ) : loading && records.length === 0 ? (
        <div className="py-12 text-center font-mono text-xs text-slate-400">
          Loading immutable decision audit trail...
        </div>
      ) : records.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">
          No decision audit records match your current filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {records.map((item) => (
            <article
              key={item.id}
              className="p-3.5 rounded-lg bg-[#0F1421] border border-slate-800/95 space-y-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                      {item.sourceType}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{item.domainId}</span>
                    {item.aiModel && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-200">
                        <Bot className="w-3 h-3" />
                        {item.aiModel}
                      </span>
                    )}
                  </div>
                  <h2 className="text-sm font-semibold text-white">{item.actionTitle}</h2>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {item.actor} · {new Date(item.timestamp).toLocaleString()} · {item.id}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${VERDICT_STYLE[item.verdict]}`}
                  >
                    {item.verdict === 'BLOCKED' ? (
                      <ShieldAlert className="w-3 h-3" />
                    ) : item.verdict === 'APPROVED' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <ShieldCheck className="w-3 h-3" />
                    )}
                    {item.verdict}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold tabular-nums ${GRADE_STYLE[item.grade]}`}
                  >
                    {item.matrixScore.toFixed(1)} · {item.grade}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{item.rationale}</p>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {item.corpusCitations.map((cid) => (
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
                {item.ontologyNodes.map((nid) => (
                  <span
                    key={nid}
                    className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-slate-800/80 text-slate-300 border border-slate-700/70"
                  >
                    {nid}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
