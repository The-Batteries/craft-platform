import React, { useMemo, useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import type { ModelMetadata, ReadGroupResponse } from '@craft/contract';

export interface MetadataPivotGraphViewProps {
  mode: 'pivot' | 'graph';
  metadata: ModelMetadata;
  data: ReadGroupResponse | null;
  loading?: boolean;
  rowField: string;
  colField: string;
  measure: string;
  onChangeAxis: (next: { rowField: string; colField: string; measure: string }) => void;
}

export const MetadataPivotGraphView: React.FC<MetadataPivotGraphViewProps> = ({
  mode,
  metadata,
  data,
  loading = false,
  rowField,
  colField,
  measure,
  onChangeAxis,
}) => {
  const [chartType, setChartType] = useState<'bar' | 'stacked'>('bar');

  const groupableFields = useMemo(
    () =>
      metadata.fields.filter(
        (f) =>
          f.type === 'status' ||
          f.type === 'select' ||
          f.type === 'char' ||
          f.type === 'text' ||
          f.type === 'many2one',
      ),
    [metadata.fields],
  );

  const measureFields = useMemo(() => {
    const nums = metadata.fields.filter(
      (f) =>
        f.type === 'number' ||
        f.type === 'currency' ||
        f.type === 'monetary' ||
        f.type === 'percentage',
    );
    return [{ name: '__count', label: 'Record Count' }, ...nums];
  }, [metadata.fields]);

  const cellLookup = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of data?.cells ?? []) {
      map.set(`${c.rowKey}:::${c.colKey}`, Number(c.measures[measure] ?? c.count));
    }
    return map;
  }, [data, measure]);

  const formatMeasure = (v: number) => {
    const f = metadata.fields.find((fld) => fld.name === measure);
    if (f?.type === 'currency' || f?.type === 'monetary') {
      return `$${Math.round(v).toLocaleString('en-US')}`;
    }
    if (f?.type === 'percentage') {
      return `${Math.round(v)}%`;
    }
    return Number(v).toLocaleString('en-US');
  };

  const rowTotals = useMemo(() => {
    const out: Record<string, number> = {};
    for (const rk of data?.rowKeys ?? []) {
      out[rk] = (data?.colKeys ?? []).reduce(
        (sum, ck) => sum + (cellLookup.get(`${rk}:::${ck}`) ?? 0),
        0,
      );
    }
    return out;
  }, [data, cellLookup]);

  const maxRowTotal = Math.max(1, ...Object.values(rowTotals));

  return (
    <div
      className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-4 space-y-3.5"
      data-testid={`metadata-${mode}-${metadata.model}`}
    >
      {/* Axis Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          {mode === 'pivot' ? (
            <Table2 className="w-4 h-4 text-[#D4FF00]" />
          ) : (
            <BarChart3 className="w-4 h-4 text-cyan-400" />
          )}
          <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
            {mode === 'pivot' ? 'Interactive Pivot Matrix' : 'Analytical Bar Chart'} ({metadata.title})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1 text-slate-400">
            <span>Rows:</span>
            <select
              value={rowField}
              onChange={(e) => onChangeAxis({ rowField: e.target.value, colField, measure })}
              className="px-2 py-1 rounded bg-[#131826] border border-slate-700 text-slate-100"
            >
              {groupableFields.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          {mode === 'pivot' && (
            <label className="flex items-center gap-1 text-slate-400">
              <span>Columns:</span>
              <select
                value={colField}
                onChange={(e) => onChangeAxis({ rowField, colField: e.target.value, measure })}
                className="px-2 py-1 rounded bg-[#131826] border border-slate-700 text-slate-100"
              >
                {groupableFields.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex items-center gap-1 text-slate-400">
            <span>Measure:</span>
            <select
              value={measure}
              onChange={(e) => onChangeAxis({ rowField, colField, measure: e.target.value })}
              className="px-2 py-1 rounded bg-[#131826] border border-slate-700 text-[#D4FF00] font-semibold"
            >
              {measureFields.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          {mode === 'graph' && (
            <button
              type="button"
              onClick={() => setChartType((c) => (c === 'bar' ? 'stacked' : 'bar'))}
              className="px-2.5 py-1 rounded bg-[#131826] border border-slate-700 text-cyan-300 font-mono text-[11px]"
            >
              {chartType === 'bar' ? 'Totals Bar' : 'Stacked Share'}
            </button>
          )}
        </div>
      </div>

      {loading || !data ? (
        <div className="py-10 text-center font-mono text-xs text-slate-400">
          Computing read_group aggregation...
        </div>
      ) : data.rowKeys.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          No records available for grouped aggregation.
        </div>
      ) : mode === 'pivot' ? (
        <div className="overflow-x-auto rounded border border-slate-800 bg-[#080B12]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0A0E17] font-mono text-[11px] text-slate-400">
                <th className="px-3.5 py-2.5">{rowField}</th>
                {data.colKeys.map((ck) => (
                  <th key={ck} className="px-3.5 py-2.5 text-right whitespace-nowrap">
                    {ck}
                  </th>
                ))}
                <th className="px-3.5 py-2.5 text-right text-[#D4FF00]">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {data.rowKeys.map((rk) => (
                <tr key={rk} className="hover:bg-slate-800/30">
                  <td className="px-3.5 py-2.5 font-semibold text-white">{rk}</td>
                  {data.colKeys.map((ck) => {
                    const val = cellLookup.get(`${rk}:::${ck}`) ?? 0;
                    return (
                      <td
                        key={ck}
                        className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-200"
                      >
                        {val > 0 ? formatMeasure(val) : '—'}
                      </td>
                    );
                  })}
                  <td className="px-3.5 py-2.5 text-right font-mono font-bold tabular-nums text-[#D4FF00]">
                    {formatMeasure(rowTotals[rk] ?? 0)}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#0A0E17] border-t border-slate-700 font-bold">
                <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-300">Grand Total</td>
                {data.colKeys.map((ck) => {
                  const colSum = data.rowKeys.reduce(
                    (s, rk) => s + (cellLookup.get(`${rk}:::${ck}`) ?? 0),
                    0,
                  );
                  return (
                    <td
                      key={ck}
                      className="px-3.5 py-2.5 text-right font-mono tabular-nums text-cyan-300"
                    >
                      {formatMeasure(colSum)}
                    </td>
                  );
                })}
                <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[#D4FF00]">
                  {formatMeasure(data.totals[measure] ?? data.totalCount)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          {data.rowKeys.map((rk) => {
            const val = rowTotals[rk] ?? 0;
            const pct = Math.max(4, Math.round((val / maxRowTotal) * 100));
            return (
              <div key={rk} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{rk}</span>
                  <span className="font-mono text-[#D4FF00] tabular-nums">
                    {formatMeasure(val)}
                  </span>
                </div>
                <div className="h-3 w-full rounded bg-[#080B12] border border-slate-800 overflow-hidden flex">
                  {chartType === 'stacked' ? (
                    data.colKeys.map((ck, idx) => {
                      const part = cellLookup.get(`${rk}:::${ck}`) ?? 0;
                      const partPct = maxRowTotal > 0 ? (part / maxRowTotal) * 100 : 0;
                      const colors = [
                        'bg-[#D4FF00]',
                        'bg-cyan-400',
                        'bg-emerald-400',
                        'bg-amber-400',
                        'bg-fuchsia-400',
                      ];
                      if (partPct <= 0) return null;
                      return (
                        <div
                          key={ck}
                          title={`${ck}: ${formatMeasure(part)}`}
                          className={`h-full ${colors[idx % colors.length]}`}
                          style={{ width: `${partPct}%` }}
                        />
                      );
                    })
                  ) : (
                    <div
                      className="h-full bg-gradient-to-r from-[#D4FF00] to-cyan-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
