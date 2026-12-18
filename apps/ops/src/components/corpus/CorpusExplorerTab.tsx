import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type {
  CorpusEntryDto,
  DomainId,
  DomainSpec,
  ScriptureSource,
} from '@craft/contract';
import { SCRIPTURE_BADGE } from './corpusStyles';

interface CorpusExplorerTabProps {
  entries: CorpusEntryDto[];
  domains: DomainSpec[];
  scriptureStats: Record<ScriptureSource, number>;
}

export const CorpusExplorerTab: React.FC<CorpusExplorerTabProps> = ({
  entries,
  domains,
  scriptureStats,
}) => {
  const [scriptureFilter, setScriptureFilter] = useState<'all' | ScriptureSource>('all');
  const [domainFilter, setDomainFilter] = useState<'all' | DomainId>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (scriptureFilter !== 'all' && entry.scripture !== scriptureFilter) return false;
      if (domainFilter !== 'all' && !entry.domains.includes(domainFilter)) return false;
      if (!q) return true;
      return [
        entry.id,
        entry.reference,
        entry.title,
        entry.principleTerm,
        entry.summaryId,
        entry.summaryEn,
        ...entry.ontologyIds,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [entries, scriptureFilter, domainFilter, query]);

  const filters: { id: 'all' | ScriptureSource; label: string }[] = [
    { id: 'all', label: `All (${entries.length})` },
    { id: 'quran', label: `Al-Qur'an Primary (${scriptureStats.quran})` },
    { id: 'taurat', label: `Taurat (${scriptureStats.taurat})` },
    { id: 'zabur', label: `Zabur (${scriptureStats.zabur})` },
    { id: 'injil', label: `Injil (${scriptureStats.injil})` },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((item) => {
          const active = scriptureFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setScriptureFilter(item.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border ${
                active
                  ? 'bg-[#D4FF00]/15 text-[#D4FF00] border-[#D4FF00]/60 font-bold'
                  : 'bg-[#121622] text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}

        <select
          aria-label="Filter corpus by enterprise domain"
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value as 'all' | DomainId)}
          className="h-8 px-2.5 rounded bg-[#121622] border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
        >
          <option value="all">All 8 Domains</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ayat, principle (Amanah, Mizan, Kitabah)..."
            aria-label="Search 4-scripture corpus"
            className="w-full h-8 pl-8 pr-3 rounded bg-[#0D1018] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#D4FF00]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[430px] overflow-y-auto pr-1">
        {filtered.map((entry) => (
          <article
            key={entry.id}
            className="p-3 rounded bg-[#0D111C] border border-slate-800/90 hover:border-slate-700 transition-colors space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${SCRIPTURE_BADGE[entry.scripture]}`}
                  >
                    {entry.id}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{entry.reference}</span>
                </div>
                <h3 className="mt-1 font-[var(--font-display)] text-xs font-bold text-slate-100">
                  {entry.title}
                </h3>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-slate-400">
                w={entry.authorityWeight.toFixed(2)}
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">{entry.summaryId}</p>

            <div className="p-2 rounded bg-[#080B12] border border-slate-800/80 text-[11px] text-cyan-200/90">
              <span className="font-mono text-[10px] uppercase text-cyan-400 mr-1.5">
                OS Mandate:
              </span>
              {entry.operationalMandate}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
              <div className="flex flex-wrap gap-1">
                {entry.ontologyIds.map((ont) => (
                  <span
                    key={ont}
                    className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px]"
                  >
                    {ont}
                  </span>
                ))}
              </div>
              {entry.role === 'complementary' && (
                <span className="font-mono text-[10px] text-[#D4FF00]/90">
                  Harmonizes → {entry.harmonizesWithQuranIds.join(', ')}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
