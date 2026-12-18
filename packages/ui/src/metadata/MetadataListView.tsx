import React, { useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type {
  ActionMetadata,
  FieldMetadata,
  ModelMetadata,
  ModelPermissionsDto,
  RelationOptionDto,
} from '@craft/contract';

export interface MetadataListViewProps {
  metadata: ModelMetadata;
  records: Record<string, unknown>[];
  relations?: Record<string, RelationOptionDto[]>;
  permissions?: ModelPermissionsDto;
  relationLabelMap?: Record<string, Record<string, string>>;
  sortColumn?: string;
  sortDirection?: 'asc' | 'desc';
  onSortChange?: (column: string, direction: 'asc' | 'desc') => void;
  onOpenRecord: (recordId: string) => void;
  onRunAction: (
    actionName: string,
    recordId?: string,
    payload?: Record<string, unknown>,
  ) => Promise<void>;
  onOpenRelation?: (targetModel: string, recordId: string) => void;
  /** Rows above this count switch the table to a virtualized scroller. */
  virtualizeThreshold?: number;
}

const ROW_HEIGHT_PX = 44;

function formatFieldValue(field: FieldMetadata, value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (field.type === 'currency' || field.type === 'monetary') {
    const num = Number(value);
    return Number.isFinite(num) ? `$${num.toLocaleString('en-US')}` : String(value);
  }
  if (field.type === 'percentage') return `${value}%`;
  if (field.type === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

function getStatusTextColor(val: string): string {
  const lower = val.toLowerCase();
  if (
    lower.includes('attention') ||
    lower.includes('pending') ||
    lower.includes('paused') ||
    lower.includes('draft')
  ) {
    return 'text-signal-warning';
  }
  if (lower.includes('running') || lower.includes('working') || lower.includes('busy')) {
    return 'text-signal-primary';
  }
  return 'text-signal-positive';
}

function resolveOptionLabel(
  metadata: ModelMetadata,
  fieldName: string,
  rawVal: unknown,
  relations: Record<string, RelationOptionDto[]> = {},
  relationLabelMap: Record<string, Record<string, string>> = {},
): string {
  if (rawVal === undefined || rawVal === null || rawVal === '') return '—';
  const key = String(rawVal);
  const fromMap = relationLabelMap[fieldName]?.[key];
  if (fromMap) return fromMap;
  const fromRelations = (relations[fieldName] ?? []).find((o) => o.id === key)?.label;
  if (fromRelations) return fromRelations;
  const fieldMeta = metadata.fields.find((f) => f.name === fieldName);
  const fromSelect = fieldMeta?.options?.find((o) => o.value === key)?.label;
  return fromSelect ?? key;
}

/**
 * Metadata-driven record table. Small result sets render as a plain table;
 * large ones switch to a virtualized scroller so 10k-row modules stay fast.
 * Grouping, filtering, and sorting are owned by the parent (MetadataModelView).
 */
export const MetadataListView: React.FC<MetadataListViewProps> = ({
  metadata,
  records,
  relations = {},
  permissions = { read: true, write: true, create: true, unlink: true },
  relationLabelMap = {},
  sortColumn = '',
  sortDirection = 'asc',
  onSortChange,
  onOpenRecord,
  onRunAction,
  onOpenRelation,
  virtualizeThreshold = 200,
}) => {
  const listFields = useMemo(
    () => metadata.fields.filter((f) => f.showInList !== false && f.type !== 'one2many'),
    [metadata.fields],
  );
  const rowActions = useMemo(
    () => metadata.actions.filter((a) => a.scope === 'row'),
    [metadata.actions],
  );

  const listRef = useRef<HTMLDivElement>(null);
  const shouldVirtualize = records.length > virtualizeThreshold;
  const virtualizer = useVirtualizer({
    count: shouldVirtualize ? records.length : 0,
    getScrollElement: () => listRef.current,
    estimateSize: () => ROW_HEIGHT_PX,
    overscan: 8,
  });

  const renderRowCells = (rec: Record<string, unknown>) => {
    const recId = String(rec.id);
    return (
      <>
        {listFields.map((f, idx) => {
          const raw = rec[f.name];
          const formatted = formatFieldValue(f, raw);
          const isNumeric =
            f.type === 'number' ||
            f.type === 'currency' ||
            f.type === 'monetary' ||
            f.type === 'percentage';
          return (
            <td
              key={f.name}
              className={`py-2.5 align-middle ${
                idx === 0 ? 'pl-3 pr-2' : 'px-2'
              } ${
                idx === 0
                  ? 'font-semibold text-primary whitespace-nowrap'
                  : isNumeric
                  ? 'font-mono text-secondary tabular-nums whitespace-nowrap'
                  : f.type === 'status'
                  ? `font-mono font-semibold whitespace-nowrap ${getStatusTextColor(formatted)}`
                  : 'text-secondary'
              }`}
            >
              {f.type === 'percentage' ? (
                <div className="flex items-center gap-1.5 min-w-[92px]">
                  <div className="flex-1 h-1.5 rounded-full bg-surface-raised overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-signal-primary to-signal-info"
                      style={{
                        width: `${Math.min(100, Math.max(4, Number(raw) || 0))}%`,
                      }}
                    />
                  </div>
                  <span className="w-7 text-right">{formatted}</span>
                </div>
              ) : f.type === 'many2one' ? (
                raw ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (f.relation && onOpenRelation) {
                        onOpenRelation(f.relation, String(raw));
                      } else {
                        onOpenRecord(recId);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-signal-info hover:text-signal-primary font-medium underline decoration-signal-info/40 underline-offset-2 text-left max-w-[130px]"
                    title={resolveOptionLabel(metadata, f.name, raw, relations, relationLabelMap)}
                  >
                    <span className="truncate">
                      {resolveOptionLabel(metadata, f.name, raw, relations, relationLabelMap)}
                    </span>
                  </button>
                ) : (
                  <span className="text-muted">—</span>
                )
              ) : f.type === 'many2many' ? (
                Array.isArray(raw) && raw.length > 0 ? (
                  <div className="flex flex-wrap gap-1 max-w-[140px]">
                    {raw.slice(0, 2).map((tag) => (
                      <span
                        key={String(tag)}
                        className="px-1.5 py-0.5 rounded bg-surface-raised border border-hairline text-[10px] font-mono text-secondary whitespace-nowrap"
                      >
                        {resolveOptionLabel(metadata, f.name, tag, relations, relationLabelMap)}
                      </span>
                    ))}
                    {raw.length > 2 && (
                      <span className="px-1.5 py-0.5 rounded bg-surface-raised text-[10px] font-mono text-muted">
                        +{raw.length - 2}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-muted">—</span>
                )
              ) : (
                formatted
              )}
            </td>
          );
        })}
        {rowActions.length > 0 && (
          <td
            className="pl-2 pr-3 py-2.5 text-right whitespace-nowrap align-middle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="inline-flex items-center gap-1">
              {rowActions.map((act) => (
                <button
                  key={act.name}
                  type="button"
                  disabled={!permissions.write}
                  onClick={() => void onRunAction(act.name, recId)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-signal-info/50 bg-signal-info/10 hover:bg-signal-info/20 disabled:opacity-40 text-signal-info text-[10.5px] font-semibold transition-colors whitespace-nowrap"
                >
                  <span>{act.label}</span>
                </button>
              ))}
            </div>
          </td>
        )}
      </>
    );
  };

  const header = (
    <thead className="sticky top-0 z-10">
      <tr className="border-b border-hairline bg-surface-base text-[10.5px] leading-tight font-mono text-muted">
        {listFields.map((f, idx) => {
          const isSorted = sortColumn === f.name;
          return (
            <th
              key={f.name}
              onClick={() =>
                onSortChange?.(
                  f.name,
                  isSorted && sortDirection === 'asc' ? 'desc' : 'asc',
                )
              }
              className={`py-2 font-semibold cursor-pointer select-none transition-colors hover:text-primary ${
                idx === 0 ? 'pl-3 pr-2' : 'px-2'
              } ${isSorted ? 'text-signal-primary' : ''}`}
            >
              <div className="inline-flex items-center gap-1">
                <span>{f.label}</span>
                {isSorted ? (
                  <span className="text-xs font-bold text-signal-primary">
                    {sortDirection === 'asc' ? '▲' : '▼'}
                  </span>
                ) : (
                  <span className="text-[9px] text-muted opacity-0 hover:opacity-100">↕</span>
                )}
              </div>
            </th>
          );
        })}
        {rowActions.length > 0 && (
          <th className="pl-2 pr-3 py-2 font-semibold text-right whitespace-nowrap">
            Actions
          </th>
        )}
      </tr>
    </thead>
  );

  if (!shouldVirtualize) {
    return (
      <div className="rounded-lg border border-hairline bg-surface-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            {header}
            <tbody className="divide-y divide-hairline text-[11.5px]">
              {records.map((rec) => (
                <tr
                  key={String(rec.id)}
                  onClick={() => onOpenRecord(String(rec.id))}
                  className="hover:bg-surface-interactive/50 cursor-pointer transition-colors"
                >
                  {renderRowCells(rec)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline bg-surface-panel overflow-hidden">
      <div
        ref={listRef}
        role="grid"
        aria-rowcount={records.length}
        aria-label={`${metadata.title} records`}
        className="overflow-auto"
        style={{ height: 'min(60vh, 640px)' }}
      >
        <table className="w-full text-left border-collapse">
          {header}
          <tbody
            className="text-[11.5px]"
            style={{ height: virtualizer.getTotalSize(), position: 'relative' }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const rec = records[virtualRow.index];
              if (!rec) return null;
              return (
                <tr
                  key={String(rec.id)}
                  aria-rowindex={virtualRow.index + 2}
                  onClick={() => onOpenRecord(String(rec.id))}
                  className="hover:bg-surface-interactive/50 cursor-pointer transition-colors absolute left-0 right-0"
                  style={{ transform: `translateY(${virtualRow.start}px)`, height: virtualRow.size }}
                >
                  {renderRowCells(rec)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MetadataListView;
