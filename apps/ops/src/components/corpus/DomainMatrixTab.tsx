import React from 'react';
import type { DomainMatrixRow, ScoringDimensionSpec } from '@craft/contract';
import { GRADE_STYLE } from './corpusStyles';

interface DomainMatrixTabProps {
  rows: DomainMatrixRow[];
  dimensions: ScoringDimensionSpec[];
}

export const DomainMatrixTab: React.FC<DomainMatrixTabProps> = ({ rows, dimensions }) => (
  <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
      <p>
        Matriks evaluasi real-time across{' '}
        <strong className="text-white">8 Domain Enterprise × 5 Dimensi Bobot</strong> yang
        diagregasi langsung dari seluruh Plan &amp; Task terverifikasi.
      </p>
      <span className="font-mono text-[11px] text-[#D4FF00]">
        Threshold Gate: ≥ 75.0 / 100 + Primary QUR-*
      </span>
    </div>

    <div className="overflow-x-auto rounded border border-slate-800/90 bg-[#0B0E17]">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-800 bg-[#101524] font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <th className="py-2.5 px-3">Enterprise Domain</th>
            <th className="py-2.5 px-2 text-center">Corpus (25%)</th>
            <th className="py-2.5 px-2 text-center">Amanah (20%)</th>
            <th className="py-2.5 px-2 text-center">Kitabah (20%)</th>
            <th className="py-2.5 px-2 text-center">Mizan (20%)</th>
            <th className="py-2.5 px-2 text-center">Ihsan (15%)</th>
            <th className="py-2.5 px-3 text-right">Score</th>
            <th className="py-2.5 px-3 text-center">Grade &amp; Items</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {rows.map((row) => {
            const vals = [
              row.dimensions.corpusAlignment,
              row.dimensions.amanahSecurity,
              row.dimensions.kitabahAuditability,
              row.dimensions.mizanPrecision,
              row.dimensions.ihsanImpact,
            ];
            return (
              <tr key={row.domain.id} className="hover:bg-slate-900/60 transition-colors">
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-slate-100">{row.domain.label}</div>
                  <div className="text-[11px] text-slate-400">{row.domain.labelId}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {row.domain.ontologyAnchors.map((ont) => (
                      <span
                        key={ont}
                        className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 font-mono text-[9px] text-cyan-300"
                      >
                        {ont}
                      </span>
                    ))}
                  </div>
                </td>
                {vals.map((val, idx) => (
                  <td key={idx} className="py-2.5 px-2 text-center font-mono tabular-nums">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                        val >= 4.6
                          ? 'bg-[#D4FF00]/15 text-[#D4FF00]'
                          : val >= 4.2
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-cyan-500/15 text-cyan-300'
                      }`}
                    >
                      {val.toFixed(1)}
                    </span>
                  </td>
                ))}
                <td className="py-2.5 px-3 text-right">
                  <div className="font-mono font-bold text-sm text-white tabular-nums">
                    {row.weightedScore.toFixed(1)}
                  </div>
                  <div className="mt-1 w-20 ml-auto h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-[#D4FF00]"
                      style={{ width: `${Math.min(100, row.weightedScore)}%` }}
                    />
                  </div>
                </td>
                <td className="py-2.5 px-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${GRADE_STYLE[row.grade]}`}
                    >
                      {row.grade} · {row.verdict === 'APPROVED' ? 'PASS' : 'SHURA'}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {row.planCount}P / {row.taskCount}T · Q:{row.primaryQuranCoverage}%
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
      {dimensions.map((dim) => (
        <div key={dim.id} className="p-2.5 rounded bg-[#0E121E] border border-slate-800/80">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] font-bold text-slate-100">{dim.label}</span>
            <span className="font-mono text-[10px] text-[#D4FF00]">
              {Math.round(dim.weight * 100)}%
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-400 leading-snug">{dim.labelId}</div>
        </div>
      ))}
    </div>
  </div>
);
