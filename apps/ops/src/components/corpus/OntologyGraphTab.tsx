import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { OntologyNodeDto } from '@craft/contract';

interface OntologyGraphTabProps {
  nodes: OntologyNodeDto[];
}

export const OntologyGraphTab: React.FC<OntologyGraphTabProps> = ({ nodes }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
    {nodes.map((node) => (
      <div
        key={node.id}
        className="p-3.5 rounded bg-[#0D111C] border border-slate-800/90 space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 font-mono text-[10px] font-bold text-cyan-300">
                {node.id}
              </span>
              <span className="text-sm font-semibold text-[#D4FF00]">{node.arabicTerm}</span>
            </div>
            <h3 className="mt-1 font-[var(--font-display)] text-sm font-bold text-white">
              {node.latinName}
            </h3>
          </div>
          <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[10px] uppercase text-slate-300">
            {node.pillar}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{node.definitionId}</p>

        <div className="space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Enforceable Engineering Controls
          </div>
          <ul className="space-y-1">
            {node.enforceableControls.map((ctrl, idx) => (
              <li key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{ctrl}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-1.5">
          {node.primaryQuranIds.map((qId) => (
            <span
              key={qId}
              className="px-1.5 py-0.5 rounded bg-[#D4FF00]/10 border border-[#D4FF00]/40 font-mono text-[10px] text-[#D4FF00]"
            >
              {qId}
            </span>
          ))}
          {node.complementaryCorpusIds.slice(0, 3).map((cId) => (
            <span
              key={cId}
              className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 font-mono text-[10px] text-slate-300"
            >
              {cId}
            </span>
          ))}
        </div>

        {node.relations.length > 0 && (
          <div className="space-y-1 pt-1">
            {node.relations.map((rel, i) => (
              <div
                key={i}
                className="font-mono text-[10px] text-slate-400 flex items-center gap-1.5"
              >
                <span className="text-cyan-400">{rel.type}</span>
                <span>→</span>
                <span className="text-slate-200 font-semibold">{rel.targetId}</span>
                <span className="truncate">({rel.description})</span>
              </div>
            ))}
          </div>
        )}
      </div>
    ))}
  </div>
);
