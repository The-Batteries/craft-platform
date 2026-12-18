import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Code,
  Columns3,
  FileText,
  Filter,
  Layers,
  List,
  Play,
  Plus,
  Search,
  Table2,
  X,
} from 'lucide-react';
import type {
  ActionMetadata,
  FieldMetadata,
  IrAttachmentDto,
  ModelMetadata,
  ModelPermissionsDto,
  One2manyCommand,
  ReadGroupResponse,
  RecordChatterDto,
  RelationOptionDto,
  SmartButtonCountDto,
  ViewMode,
} from '@craft/contract';
import { MetadataFormModal } from './MetadataFormModal';
import { MetadataFormView } from './MetadataFormView';
import { MetadataPivotGraphView } from './MetadataPivotGraphView';
import { ModalFrame } from '../primitives/Primitives';

export interface MetadataModelViewProps {
  metadata: ModelMetadata;
  childMetadataMap?: Record<string, ModelMetadata>;
  records: Record<string, unknown>[];
  relations?: Record<string, RelationOptionDto[]>;
  permissions?: ModelPermissionsDto;
  loading?: boolean;
  includeArchived?: boolean;
  onToggleArchived?: (include: boolean) => void;
  onBack: () => void;
  onCreateRecord: (values: Record<string, unknown>) => Promise<void>;
  onSaveRecord?: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
  }) => Promise<void>;
  onLoadRecordDetail?: (id: string) => Promise<{
    record: Record<string, unknown>;
    one2many: Record<string, Record<string, unknown>[]>;
    relations: Record<string, RelationOptionDto[]>;
    permissions: ModelPermissionsDto;
    chatter: RecordChatterDto;
    smartButtons?: SmartButtonCountDto[];
    attachments?: IrAttachmentDto[];
  } | null>;
  onArchiveOrDelete?: (id: string, mode: 'archive' | 'unlink') => Promise<void>;
  onOnchange?: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
    changedField: string;
  }) => Promise<{
    values: Record<string, unknown>;
    one2many?: Record<string, Record<string, unknown>[]>;
    warnings?: string[];
  }>;
  onLoadReadGroup?: (req: {
    groupBy: string[];
    measures: string[];
  }) => Promise<ReadGroupResponse>;
  onPostChatterMessage?: (recordId: string, body: string) => Promise<void>;
  onScheduleActivity?: (
    recordId: string,
    input: { activityType: string; summary: string; dueDate: string; note?: string },
  ) => Promise<void>;
  onRunAction: (
    actionName: string,
    recordId?: string,
    payload?: Record<string, unknown>,
  ) => Promise<void>;
  initialRecordId?: string | null;
  onConsumeInitialRecordId?: () => void;
  onOpenRelation?: (targetModel: string, recordId: string) => void;
  onNavigateSmartButton?: (btn: SmartButtonCountDto) => void;
  onUploadAttachment?: (model: string, recordId: string, file: File) => Promise<void>;
  onDownloadAttachment?: (attachmentId: string, filename: string) => Promise<void>;
  onDeleteAttachment?: (attachmentId: string) => Promise<void>;
  sortColumn?: string;
  sortDirection?: 'asc' | 'desc';
  onSortChange?: (column: string, direction: 'asc' | 'desc') => void;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  activeFilters?: string[];
  onToggleFilter?: (filterName: string) => void;
  groupByField?: string;
  onGroupByChange?: (field: string) => void;
  relationLabelMap?: Record<string, Record<string, string>>;
}

function formatFieldValue(field: FieldMetadata, value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (field.type === 'currency' || field.type === 'monetary') {
    const num = Number(value);
    return Number.isFinite(num) ? `$${num.toLocaleString('en-US')}` : String(value);
  }
  if (field.type === 'percentage') {
    return `${value}%`;
  }
  if (field.type === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  return String(value);
}

function getStatusTextColor(val: string): string {
  const lower = val.toLowerCase();
  if (lower.includes('attention') || lower.includes('pending') || lower.includes('paused') || lower.includes('draft')) {
    return 'text-amber-300';
  }
  if (lower.includes('running') || lower.includes('working') || lower.includes('busy')) {
    return 'text-[#D4FF00]';
  }
  return 'text-emerald-400';
}

export const MetadataModelView: React.FC<MetadataModelViewProps> = ({
  metadata,
  childMetadataMap = {},
  records,
  relations = {},
  permissions = { read: true, write: true, create: true, unlink: true },
  loading = false,
  includeArchived = false,
  onToggleArchived,
  onBack,
  onCreateRecord,
  onSaveRecord,
  onLoadRecordDetail,
  onArchiveOrDelete,
  onOnchange,
  onLoadReadGroup,
  onPostChatterMessage,
  onScheduleActivity,
  onRunAction,
  initialRecordId = null,
  onConsumeInitialRecordId,
  onOpenRelation,
  onNavigateSmartButton,
  onUploadAttachment,
  onDownloadAttachment,
  onDeleteAttachment,
  sortColumn: sortColumnProp,
  sortDirection: sortDirectionProp,
  onSortChange,
  searchQuery: searchQueryProp,
  onSearchQueryChange,
  activeFilters: activeFiltersProp,
  onToggleFilter,
  groupByField: groupByProp,
  onGroupByChange,
  relationLabelMap = {},
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>(metadata.view.defaultMode);
  const [internalSearch, setInternalSearch] = useState('');
  const [internalFilters, setInternalFilters] = useState<string[]>([]);
  const [internalListGroupBy, setInternalListGroupBy] = useState<string>('');
  const [kanbanGroupBy, setKanbanGroupBy] = useState<string>(
    metadata.view.kanbanGroupBy ?? '',
  );
  const [createOpen, setCreateOpen] = useState(false);

  // Sorting state
  const [internalSortCol, setInternalSortCol] = useState<string>('');
  const [internalSortDir, setInternalSortDir] = useState<'asc' | 'desc'>('asc');
  const effectiveSortCol = sortColumnProp !== undefined ? sortColumnProp : internalSortCol;
  const effectiveSortDir = sortDirectionProp !== undefined ? sortDirectionProp : internalSortDir;

  const handleHeaderSort = (columnName: string) => {
    const nextDir =
      effectiveSortCol === columnName && effectiveSortDir === 'asc' ? 'desc' : 'asc';
    if (onSortChange) {
      onSortChange(columnName, nextDir);
    } else {
      setInternalSortCol(columnName);
      setInternalSortDir(nextDir);
    }
  };

  // Custom Filter Builder state
  const [filterBuilderOpen, setFilterBuilderOpen] = useState(false);
  const [customFilters, setCustomFilters] = useState<
    { id: string; field: string; op: string; val: string; label: string }[]
  >([]);
  const [customField, setCustomField] = useState(
    metadata.fields.find((f) => f.type !== 'one2many')?.name ?? '',
  );
  const [customOp, setCustomOp] = useState('=');
  const [customVal, setCustomVal] = useState('');

  const effectiveSearch = searchQueryProp !== undefined ? searchQueryProp : internalSearch;
  const effectiveFilters = activeFiltersProp !== undefined ? activeFiltersProp : internalFilters;
  const activeListGroupBy = groupByProp !== undefined ? groupByProp : internalListGroupBy;

  const setSearchText = (val: string) => {
    if (onSearchQueryChange) onSearchQueryChange(val);
    else setInternalSearch(val);
  };

  const toggleFilterPreset = (name: string) => {
    if (onToggleFilter) {
      onToggleFilter(name);
    } else {
      setInternalFilters((prev) =>
        prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name],
      );
    }
  };

  const setListGroupByValue = (field: string) => {
    if (onGroupByChange) onGroupByChange(field);
    else setInternalListGroupBy(field);
    if (field) setKanbanGroupBy(field);
  };

  // Form View State
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<{
    record: Record<string, unknown>;
    one2many: Record<string, Record<string, unknown>[]>;
    relations: Record<string, RelationOptionDto[]>;
    permissions: ModelPermissionsDto;
    chatter: RecordChatterDto;
    smartButtons?: SmartButtonCountDto[];
    attachments?: IrAttachmentDto[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Pivot/Graph State
  const [pivotRow, setPivotRow] = useState(
    metadata.view.pivotRowBy ?? metadata.view.kanbanGroupBy ?? 'status',
  );
  const [pivotCol, setPivotCol] = useState(metadata.view.pivotColBy ?? 'status');
  const [pivotMeasure, setPivotMeasure] = useState(
    metadata.view.pivotMeasure ?? '__count',
  );
  const [readGroupData, setReadGroupData] = useState<ReadGroupResponse | null>(null);
  const [readGroupLoading, setReadGroupLoading] = useState(false);

  // Drag & Drop Kanban State
  const [draggedRecordId, setDraggedRecordId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [dragError, setDragError] = useState<string | null>(null);

  const [promptAction, setPromptAction] = useState<{
    action: ActionMetadata;
    recordId: string;
  } | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const listFields = useMemo(
    () =>
      metadata.fields.filter(
        (f) => f.showInList !== false && f.type !== 'one2many',
      ),
    [metadata.fields],
  );
  const rowActions = useMemo(
    () => metadata.actions.filter((a) => a.scope === 'row'),
    [metadata.actions],
  );

  const resolveOptionLabel = (fieldName: string, rawVal: unknown): string => {
    if (rawVal === undefined || rawVal === null || rawVal === '') return '—';
    const key = String(rawVal);
    const fromMap = relationLabelMap[fieldName]?.[key];
    if (fromMap) return fromMap;
    const fromRelations = (relations[fieldName] ?? []).find((o) => o.id === key)?.label;
    if (fromRelations) return fromRelations;
    const fieldMeta = metadata.fields.find((f) => f.name === fieldName);
    const fromSelect = fieldMeta?.options?.find((o) => o.value === key)?.label;
    return fromSelect ?? key;
  };

  const groupByChoices = useMemo(() => {
    const declared = metadata.view.groupByOptions;
    if (declared && declared.length > 0) {
      return declared
        .map((name) => metadata.fields.find((f) => f.name === name))
        .filter((f): f is FieldMetadata => Boolean(f));
    }
    return metadata.fields.filter(
      (f) => f.type === 'status' || f.type === 'select' || f.type === 'many2one',
    );
  }, [metadata.fields, metadata.view.groupByOptions]);

  const filteredRecords = useMemo(() => {
    let list = records;
    if (!onSearchQueryChange) {
      const q = effectiveSearch.trim().toLowerCase();
      if (q) {
        list = list.filter((rec) =>
          metadata.view.searchFields.some((fieldName) =>
            String(rec[fieldName] ?? '')
              .toLowerCase()
              .includes(q),
          ),
        );
      }
    }
    // Apply interactive custom filters
    if (customFilters.length > 0) {
      list = list.filter((rec) => {
        return customFilters.every((cf) => {
          const raw = rec[cf.field];
          if (raw === undefined || raw === null) return false;
          const str = String(raw).toLowerCase();
          const target = cf.val.toLowerCase();
          if (cf.op === '=') return str === target;
          if (cf.op === '!=') return str !== target;
          if (cf.op === 'contains') return str.includes(target);
          if (cf.op === '>') return Number(raw) > Number(cf.val);
          if (cf.op === '<') return Number(raw) < Number(cf.val);
          return true;
        });
      });
    }
    // Apply client-side sorting if no onSortChange handler is provided
    if (effectiveSortCol && !onSortChange) {
      list = [...list].sort((a, b) => {
        const valA = a[effectiveSortCol];
        const valB = b[effectiveSortCol];
        if (valA === valB) return 0;
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;
        const cmp =
          typeof valA === 'number' && typeof valB === 'number'
            ? valA - valB
            : String(valA).localeCompare(String(valB));
        return effectiveSortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [
    records,
    effectiveSearch,
    metadata.view.searchFields,
    onSearchQueryChange,
    customFilters,
    effectiveSortCol,
    effectiveSortDir,
    onSortChange,
  ]);

  const primaryMonetaryField = useMemo(
    () =>
      metadata.fields.find(
        (f) => f.type === 'monetary' || f.type === 'currency',
      ) ?? null,
    [metadata.fields],
  );

  const groupedListBuckets = useMemo(() => {
    if (!activeListGroupBy) return null;
    const map = new Map<string, { label: string; rows: Record<string, unknown>[]; sum: number }>();
    for (const rec of filteredRecords) {
      const rawKey = String(rec[activeListGroupBy] ?? '');
      const key = rawKey || '__none__';
      const label = rawKey ? resolveOptionLabel(activeListGroupBy, rawKey) : 'Unassigned';
      const bucket = map.get(key) ?? { label, rows: [], sum: 0 };
      bucket.rows.push(rec);
      if (primaryMonetaryField) {
        bucket.sum += Number(rec[primaryMonetaryField.name] ?? 0) || 0;
      }
      map.set(key, bucket);
    }
    return Array.from(map.entries());
  }, [filteredRecords, activeListGroupBy, primaryMonetaryField, relationLabelMap, relations]);

  const kanbanStageField = kanbanGroupBy || metadata.view.kanbanGroupBy || 'status';

  const kanbanGroups = useMemo(() => {
    const stageMeta = metadata.fields.find((f) => f.name === kanbanStageField);
    const map = new Map<string, Record<string, unknown>[]>();
    for (const opt of stageMeta?.options ?? []) {
      map.set(opt.value, []);
    }
    for (const rec of filteredRecords) {
      const key = String(rec[kanbanStageField] ?? 'Other');
      const arr = map.get(key) ?? [];
      arr.push(rec);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [filteredRecords, kanbanStageField, metadata.fields]);

  const refreshPivotGraph = async (
    nextRow = pivotRow,
    nextCol = pivotCol,
    nextMeasure = pivotMeasure,
  ) => {
    if (!onLoadReadGroup) return;
    setReadGroupLoading(true);
    try {
      const res = await onLoadReadGroup({
        groupBy: nextRow === nextCol ? [nextRow] : [nextRow, nextCol],
        measures: [nextMeasure],
      });
      setReadGroupData(res);
    } finally {
      setReadGroupLoading(false);
    }
  };

  const openRecordForm = async (id: string | null) => {
    setSelectedRecordId(id);
    if (!id) {
      setDetailData({
        record: {},
        one2many: {},
        relations,
        permissions,
        chatter: { messages: [], activities: [], fieldAudits: [] },
      });
      setViewMode('form');
      return;
    }
    if (onLoadRecordDetail) {
      setDetailLoading(true);
      try {
        const res = await onLoadRecordDetail(id);
        if (res) {
          setDetailData(res);
          setViewMode('form');
        }
      } finally {
        setDetailLoading(false);
      }
    } else {
      const fallback = records.find((r) => String(r.id) === id) ?? {};
      setDetailData({
        record: fallback,
        one2many: {},
        relations,
        permissions,
        chatter: { messages: [], activities: [], fieldAudits: [] },
      });
      setViewMode('form');
    }
  };

  useEffect(() => {
    if (initialRecordId) {
      void openRecordForm(initialRecordId);
      onConsumeInitialRecordId?.();
    }
  }, [initialRecordId]);

  const handleSwitchMode = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'form' && !detailData) {
      const firstId = records[0] ? String(records[0].id) : null;
      void openRecordForm(firstId);
    }
    if (mode === 'pivot' || mode === 'graph') {
      void refreshPivotGraph(pivotRow, pivotCol, pivotMeasure);
    }
  };

  const handleKanbanDrop = async (targetStage: string) => {
    setDragOverColumn(null);
    if (!draggedRecordId || !onSaveRecord) return;
    const rec = records.find((r) => String(r.id) === draggedRecordId);
    if (!rec || String(rec[kanbanStageField]) === targetStage) {
      setDraggedRecordId(null);
      return;
    }
    setDragError(null);
    try {
      await onSaveRecord({
        id: draggedRecordId,
        values: { [kanbanStageField]: targetStage },
        one2many: {},
      });
    } catch (err) {
      setDragError(
        err instanceof Error ? err.message : 'Unable to move card to stage.',
      );
    } finally {
      setDraggedRecordId(null);
    }
  };

  const triggerRowAction = async (action: ActionMetadata, recordId: string) => {
    if (action.promptField) {
      setPromptValue('');
      setPromptAction({ action, recordId });
      return;
    }
    setBusyKey(`${action.name}-${recordId}`);
    try {
      await onRunAction(action.name, recordId);
    } finally {
      setBusyKey(null);
    }
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const promptField = promptAction?.action.promptField;
    if (!promptAction || !promptField || !promptValue.trim()) return;
    const { action, recordId } = promptAction;
    setBusyKey(`${action.name}-${recordId}`);
    try {
      await onRunAction(action.name, recordId, {
        [promptField.name]: promptValue.trim(),
      });
      setPromptAction(null);
      setPromptValue('');
    } finally {
      setBusyKey(null);
    }
  };

  if (viewMode === 'form' && detailData && !detailLoading) {
    return (
      <MetadataFormView
        metadata={metadata}
        childMetadataMap={childMetadataMap}
        recordId={selectedRecordId}
        initialRecord={detailData.record}
        initialOne2many={detailData.one2many}
        relations={detailData.relations}
        permissions={detailData.permissions}
        chatter={detailData.chatter}
        smartButtons={detailData.smartButtons}
        attachments={detailData.attachments}
        onBackToList={() => setViewMode('list')}
        onNewRecord={() => void openRecordForm(null)}
        onNavigateSmartButton={onNavigateSmartButton}
        onUploadAttachment={
          onUploadAttachment && selectedRecordId
            ? async (file) => {
                await onUploadAttachment(metadata.model, selectedRecordId, file);
                const refreshed = await onLoadRecordDetail?.(selectedRecordId);
                if (refreshed) setDetailData(refreshed);
              }
            : undefined
        }
        onDownloadAttachment={onDownloadAttachment}
        onDeleteAttachment={
          onDeleteAttachment
            ? async (attId) => {
                await onDeleteAttachment(attId);
                if (selectedRecordId) {
                  const refreshed = await onLoadRecordDetail?.(selectedRecordId);
                  if (refreshed) setDetailData(refreshed);
                }
              }
            : undefined
        }
        onSave={async (payload) => {
          if (onSaveRecord) {
            await onSaveRecord(payload);
            if (payload.id) {
              const refreshed = await onLoadRecordDetail?.(payload.id);
              if (refreshed) setDetailData(refreshed);
            } else {
              setViewMode('list');
            }
          }
        }}
        onArchiveOrDelete={
          onArchiveOrDelete
            ? async (id, mode) => {
                await onArchiveOrDelete(id, mode);
                setViewMode('list');
              }
            : undefined
        }
        onRunAction={async (actionName, recId, payload) => {
          await onRunAction(actionName, recId, payload);
          const refreshed = await onLoadRecordDetail?.(recId);
          if (refreshed) setDetailData(refreshed);
        }}
        onOnchange={onOnchange}
        onPostChatterMessage={async (body) => {
          if (selectedRecordId && onPostChatterMessage) {
            await onPostChatterMessage(selectedRecordId, body);
            const refreshed = await onLoadRecordDetail?.(selectedRecordId);
            if (refreshed) setDetailData(refreshed);
          }
        }}
        onScheduleActivity={async (input) => {
          if (selectedRecordId && onScheduleActivity) {
            await onScheduleActivity(selectedRecordId, input);
            const refreshed = await onLoadRecordDetail?.(selectedRecordId);
            if (refreshed) setDetailData(refreshed);
          }
        }}
        onOpenRelation={onOpenRelation}
      />
    );
  }

  return (
    <div className="space-y-3.5" data-testid={`metadata-model-${metadata.model}`}>
      {/* Control Panel Header */}
      <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-[#D4FF00] font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Command Center</span>
            </button>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-[var(--font-display)] font-bold text-2xl text-white tracking-wide">
                {metadata.title}
              </h1>
              <span className="font-mono text-[11px] text-cyan-300">
                {metadata.addonName} · {metadata.model}
              </span>
            </div>
            <p className="text-xs text-slate-400">{metadata.subtitle}</p>
          </div>

          {permissions.create && (
            <button
              type="button"
              onClick={() =>
                metadata.view.supportedModes.includes('form') && onSaveRecord
                  ? void openRecordForm(null)
                  : setCreateOpen(true)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] text-[#07090E] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New {metadata.singularTitle}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            {/* Odoo Faceted SearchBar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={effectiveSearch}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={`Search ${metadata.title}...`}
                aria-label={`Search ${metadata.title}`}
                className="pl-8 pr-3 py-1.5 w-48 sm:w-56 rounded bg-[#131826] border border-slate-700/80 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            {/* Domain Filter Presets */}
            {(metadata.view.searchFilters ?? []).length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-slate-400 mr-0.5">
                  <Filter className="w-3 h-3" />
                </span>
                {(metadata.view.searchFilters ?? []).map((preset) => {
                  const isActive = effectiveFilters.includes(preset.name);
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => toggleFilterPreset(preset.name)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-[#D4FF00]/75 bg-[#D4FF00]/15 text-[#D4FF00]'
                          : 'border-slate-700/80 bg-[#131826] text-slate-300 hover:border-cyan-400/60 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Interactive Custom Filter Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterBuilderOpen(!filterBuilderOpen)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors ${
                  filterBuilderOpen || customFilters.length > 0
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-700/80 bg-[#131826] text-slate-300 hover:text-white'
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>Custom Filter</span>
              </button>

              {filterBuilderOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-72 p-3 rounded-lg bg-[#0C101B] border border-cyan-500/50 shadow-2xl z-30 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-[11px] font-mono font-bold text-white">Add Custom Filter</span>
                    <button
                      type="button"
                      onClick={() => setFilterBuilderOpen(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Field</label>
                    <select
                      value={customField}
                      onChange={(e) => setCustomField(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-[#131826] border border-slate-700 text-xs text-white"
                    >
                      {metadata.fields
                        .filter((f) => f.type !== 'one2many')
                        .map((f) => (
                          <option key={f.name} value={f.name}>
                            {f.label} ({f.name})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Operator</label>
                      <select
                        value={customOp}
                        onChange={(e) => setCustomOp(e.target.value)}
                        className="w-full px-2 py-1 rounded bg-[#131826] border border-slate-700 text-xs text-white"
                      >
                        <option value="=">=</option>
                        <option value="!=">!=</option>
                        <option value="contains">contains</option>
                        <option value=">">&gt;</option>
                        <option value="<">&lt;</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Value</label>
                      <input
                        type="text"
                        value={customVal}
                        placeholder="Value..."
                        onChange={(e) => setCustomVal(e.target.value)}
                        className="w-full px-2 py-1 rounded bg-[#131826] border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!customVal.trim()) return;
                        const fMeta = metadata.fields.find((f) => f.name === customField);
                        setCustomFilters((prev) => [
                          ...prev,
                          {
                            id: `${customField}-${Date.now()}`,
                            field: customField,
                            op: customOp,
                            val: customVal.trim(),
                            label: `${fMeta?.label ?? customField} ${customOp} "${customVal.trim()}"`,
                          },
                        ]);
                        setCustomVal('');
                        setFilterBuilderOpen(false);
                      }}
                      className="px-3 py-1 rounded bg-[#D4FF00] hover:bg-[#e1ff4d] text-[#07090E] text-[11px] font-bold"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Group By Selector */}
            {groupByChoices.length > 0 && (
              <select
                aria-label="Group list by field"
                value={activeListGroupBy}
                onChange={(e) => setListGroupByValue(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-[#131826] border border-slate-700/80 text-[11px] text-slate-200 focus:outline-none focus:border-cyan-400"
              >
                <option value="">Group By: None</option>
                {groupByChoices.map((f) => (
                  <option key={f.name} value={f.name}>
                    Group By: {f.label}
                  </option>
                ))}
              </select>
            )}

            {onToggleArchived && metadata.supportsArchive && (
              <button
                type="button"
                onClick={() => onToggleArchived(!includeArchived)}
                className={`px-2.5 py-1.5 rounded border text-[11px] font-semibold transition-colors ${
                  includeArchived
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-[#131826] text-slate-300 hover:text-white'
                }`}
              >
                {includeArchived ? 'Including Archived' : 'Active Only'}
              </button>
            )}
          </div>

          {/* View Mode Switcher (List / Form / Kanban / Pivot / Graph / Schema) */}
          <div
            role="tablist"
            aria-label="Metadata view mode"
            className="inline-flex flex-wrap items-center p-0.5 rounded bg-[#131826] border border-slate-700/80"
          >
            {metadata.view.supportedModes.map((mode) => {
              const active = viewMode === mode;
              const Icon =
                mode === 'list'
                  ? List
                  : mode === 'form'
                  ? FileText
                  : mode === 'kanban'
                  ? Columns3
                  : mode === 'pivot'
                  ? Table2
                  : mode === 'graph'
                  ? BarChart3
                  : Code;
              const label =
                mode === 'list'
                  ? 'List'
                  : mode === 'form'
                  ? 'Form'
                  : mode === 'kanban'
                  ? 'Kanban'
                  : mode === 'pivot'
                  ? 'Pivot'
                  : mode === 'graph'
                  ? 'Graph'
                  : 'Schema';
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchMode(mode)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#D4FF00] text-[#07090E]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active SearchBar Facet Chips */}
        {(effectiveSearch.trim() || effectiveFilters.length > 0 || customFilters.length > 0 || activeListGroupBy) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
            <span className="font-mono text-slate-400">Active Facets:</span>
            {effectiveSearch.trim() && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200"
              >
                <span>Search: &ldquo;{effectiveSearch.trim()}&rdquo;</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {effectiveFilters.map((fname) => {
              const preset = (metadata.view.searchFilters ?? []).find((p) => p.name === fname);
              return (
                <button
                  key={fname}
                  type="button"
                  onClick={() => toggleFilterPreset(fname)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#D4FF00]/15 border border-[#D4FF00]/45 text-[#D4FF00]"
                >
                  <span>Filter: {preset?.label ?? fname}</span>
                  <X className="w-3 h-3" />
                </button>
              );
            })}
            {customFilters.map((cf) => (
              <button
                key={cf.id}
                type="button"
                onClick={() => setCustomFilters((prev) => prev.filter((x) => x.id !== cf.id))}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300"
              >
                <span>Filter: {cf.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            {activeListGroupBy && (
              <button
                type="button"
                onClick={() => setListGroupByValue('')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-fuchsia-500/15 border border-fuchsia-500/40 text-fuchsia-200"
              >
                <span>
                  Group:{' '}
                  {metadata.fields.find((f) => f.name === activeListGroupBy)?.label ??
                    activeListGroupBy}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {dragError && (
        <div className="p-2.5 rounded border border-rose-500/45 bg-rose-500/10 text-xs text-rose-200">
          {dragError}
        </div>
      )}

      {/* Main Metadata View Surface */}
      {loading || detailLoading ? (
        <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-6 space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-11 rounded bg-slate-800/50 animate-pulse" />
          ))}
        </div>
      ) : viewMode === 'schema' ? (
        <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
                Declarative UI Metadata Contract ({metadata.model})
              </h2>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              {metadata.fields.length} fields · {metadata.actions.length} actions · inherit: [{(metadata.inherit ?? [metadata.model]).join(', ')}]
            </span>
          </div>
          <pre className="p-3 rounded bg-[#07090E] border border-slate-800 font-mono text-[11px] text-cyan-200 overflow-x-auto max-h-[420px]">
            {JSON.stringify(metadata, null, 2)}
          </pre>
        </div>
      ) : viewMode === 'pivot' || viewMode === 'graph' ? (
        <MetadataPivotGraphView
          mode={viewMode}
          metadata={metadata}
          data={readGroupData}
          loading={readGroupLoading}
          rowField={pivotRow}
          colField={pivotCol}
          measure={pivotMeasure}
          onChangeAxis={({ rowField: r, colField: c, measure: m }) => {
            setPivotRow(r);
            setPivotCol(c);
            setPivotMeasure(m);
            void refreshPivotGraph(r, c, m);
          }}
        />
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] py-12 px-4 text-center space-y-2.5">
          <div className="font-[var(--font-display)] font-bold text-base text-white">
            {metadata.view.emptyTitle}
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {metadata.view.emptyDescription}
          </p>
          {permissions.create && (
            <button
              type="button"
              onClick={() =>
                metadata.view.supportedModes.includes('form') && onSaveRecord
                  ? void openRecordForm(null)
                  : setCreateOpen(true)
              }
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New {metadata.singularTitle}</span>
            </button>
          )}
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
            <span>Drag cards across columns to persist stage updates via ORM web_save</span>
            <select
              aria-label="Kanban group by field"
              value={kanbanStageField}
              onChange={(e) => setKanbanGroupBy(e.target.value)}
              className="px-2 py-1 rounded bg-[#131826] border border-slate-700 text-slate-200"
            >
              {metadata.fields
                .filter((f) => f.type === 'status' || f.type === 'select')
                .map((f) => (
                  <option key={f.name} value={f.name}>
                    Group by: {f.label}
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {kanbanGroups.map(([group, groupRecords]) => (
              <div
                key={group}
                data-testid={`kanban-col-${group}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverColumn(group);
                }}
                onDragLeave={() => setDragOverColumn(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleKanbanDrop(group);
                }}
                className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                  dragOverColumn === group
                    ? 'border-[#D4FF00] bg-[#131A29]'
                    : 'border-slate-800/95 bg-[#0D1019]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-[var(--font-display)] font-bold text-xs uppercase tracking-wider text-white">
                    {group}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {groupRecords.length}
                  </span>
                </div>
                <div className="space-y-2 min-h-[72px]">
                  {groupRecords.map((rec) => {
                    const recId = String(rec.id);
                    const primaryField = listFields[0];
                    const secondaryFields = listFields.slice(1, 4);
                    return (
                      <div
                        key={recId}
                        draggable={permissions.write}
                        onDragStart={() => setDraggedRecordId(recId)}
                        onDragEnd={() => {
                          setDraggedRecordId(null);
                          setDragOverColumn(null);
                        }}
                        onClick={() => void openRecordForm(recId)}
                        className="rounded bg-[#121624] border border-slate-800/90 hover:border-cyan-400/60 p-3 space-y-2 cursor-pointer transition-colors"
                      >
                        <div className="text-xs font-semibold text-white">
                          {formatFieldValue(primaryField, rec[primaryField.name])}
                        </div>
                        <div className="space-y-1 text-[11px] text-slate-400">
                          {secondaryFields.map((sf) => {
                            const rawVal = rec[sf.name];
                            const display =
                              sf.type === 'many2one'
                                ? resolveOptionLabel(sf.name, rawVal)
                                : sf.type === 'many2many' && Array.isArray(rawVal)
                                ? rawVal.map((v) => resolveOptionLabel(sf.name, v)).join(', ')
                                : formatFieldValue(sf, rawVal);
                            return (
                              <div
                                key={sf.name}
                                className="flex items-center justify-between gap-2"
                              >
                                <span>{sf.label}</span>
                                <span className="font-mono text-slate-200 tabular-nums truncate">
                                  {display || '—'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        {rowActions.length > 0 && (
                          <div
                            className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800/80"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {rowActions.map((act) => (
                              <button
                                key={act.name}
                                type="button"
                                disabled={!permissions.write || busyKey === `${act.name}-${recId}`}
                                onClick={() => triggerRowAction(act, recId)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D4FF00]/50 bg-[#D4FF00]/10 hover:bg-[#D4FF00]/20 disabled:opacity-40 text-[#D4FF00] text-[10.5px] font-semibold"
                              >
                                <Play className="w-2.5 h-2.5" />
                                <span>{act.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Metadata-Driven Data Table (List Mode with Optional GroupBy Buckets) */
        <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0A0D16] text-[10.5px] leading-tight font-mono text-slate-400">
                  {listFields.map((f, idx) => {
                    const isSorted = effectiveSortCol === f.name;
                    return (
                      <th
                        key={f.name}
                        onClick={() => handleHeaderSort(f.name)}
                        className={`py-2 font-semibold cursor-pointer select-none transition-colors hover:text-white ${
                          idx === 0 ? 'pl-3 pr-2' : 'px-2'
                        } ${isSorted ? 'text-[#D4FF00]' : ''}`}
                      >
                        <div className="inline-flex items-center gap-1">
                          <span>{f.label}</span>
                          {isSorted ? (
                            <span className="text-xs font-bold text-[#D4FF00]">
                              {effectiveSortDir === 'asc' ? '▲' : '▼'}
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-600 opacity-0 hover:opacity-100">
                              ↕
                            </span>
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
              <tbody className="divide-y divide-slate-800/80 text-[11.5px]">
                {(groupedListBuckets ?? [['__all__', { label: '', rows: filteredRecords, sum: 0 }]]).map(
                  ([bucketKey, bucket]) => (
                    <React.Fragment key={bucketKey}>
                      {groupedListBuckets && (
                        <tr className="bg-[#111626] border-y border-slate-700/80">
                          <td
                            colSpan={listFields.length + (rowActions.length > 0 ? 1 : 0)}
                            className="px-3 py-1.5 font-mono text-[11px] text-[#D4FF00] font-semibold"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span>
                                {bucket.label} ({bucket.rows.length})
                              </span>
                              {primaryMonetaryField && (
                                <span className="text-cyan-300 tabular-nums whitespace-nowrap">
                                  Total: ${bucket.sum.toLocaleString('en-US')}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                      {bucket.rows.map((rec) => {
                        const recId = String(rec.id);
                        return (
                          <tr
                            key={recId}
                            onClick={() => void openRecordForm(recId)}
                            className="hover:bg-slate-800/35 cursor-pointer transition-colors"
                          >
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
                                      ? 'font-semibold text-slate-100 whitespace-nowrap'
                                      : isNumeric
                                      ? 'font-mono text-slate-200 tabular-nums whitespace-nowrap'
                                      : f.type === 'status'
                                      ? `font-mono font-semibold whitespace-nowrap ${getStatusTextColor(formatted)}`
                                      : 'text-slate-300'
                                  }`}
                                >
                                  {f.type === 'percentage' ? (
                                    <div className="flex items-center gap-1.5 min-w-[92px]">
                                      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                        <div
                                          className="h-full bg-gradient-to-r from-[#D4FF00] to-cyan-400"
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
                                            void openRecordForm(recId);
                                          }
                                        }}
                                        className="inline-flex items-center gap-1 text-cyan-300 hover:text-[#D4FF00] font-medium underline decoration-cyan-500/40 underline-offset-2 text-left max-w-[130px]"
                                        title={resolveOptionLabel(f.name, raw)}
                                      >
                                        <span className="truncate">{resolveOptionLabel(f.name, raw)}</span>
                                        <ArrowUpRight className="w-3 h-3 shrink-0" />
                                      </button>
                                    ) : (
                                      <span className="text-slate-500">—</span>
                                    )
                                  ) : f.type === 'many2many' ? (
                                    Array.isArray(raw) && raw.length > 0 ? (
                                      <div className="flex flex-wrap gap-1 max-w-[140px]">
                                        {raw.slice(0, 2).map((tag) => (
                                          <span
                                            key={String(tag)}
                                            className="px-1.5 py-0.5 rounded bg-[#151B2B] border border-slate-700 text-[10px] font-mono text-slate-200 whitespace-nowrap"
                                          >
                                            {resolveOptionLabel(f.name, tag)}
                                          </span>
                                        ))}
                                        {raw.length > 2 && (
                                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400">
                                            +{raw.length - 2}
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-slate-500">—</span>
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
                                      disabled={!permissions.write || busyKey === `${act.name}-${recId}`}
                                      onClick={() => triggerRowAction(act, recId)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-cyan-400/50 bg-cyan-500/10 hover:bg-cyan-500/20 disabled:opacity-40 text-cyan-200 text-[10.5px] font-semibold transition-colors whitespace-nowrap"
                                    >
                                      <Play className="w-2.5 h-2.5 shrink-0" />
                                      <span>{act.label}</span>
                                    </button>
                                  ))}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Create Modal (when using modal quick-create path) */}
      <MetadataFormModal
        open={createOpen}
        metadata={metadata}
        relations={relations}
        onClose={() => setCreateOpen(false)}
        onSubmit={onCreateRecord}
      />

      {/* Action Prompt Modal */}
      <ModalFrame
        open={promptAction !== null}
        title={promptAction?.action.label ?? 'Run Action'}
        onClose={() => setPromptAction(null)}
        maxWidthClass="max-w-md"
      >
        {promptAction?.action.promptField && (
          <form onSubmit={handlePromptSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="action-prompt-input"
                className="block text-xs text-slate-300 mb-1"
              >
                {promptAction.action.promptField.label}
              </label>
              <input
                id="action-prompt-input"
                type="text"
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                placeholder={promptAction.action.promptField.placeholder}
                className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPromptAction(null)}
                className="px-3 py-1.5 rounded text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
              >
                Execute
              </button>
            </div>
          </form>
        )}
      </ModalFrame>
    </div>
  );
};
