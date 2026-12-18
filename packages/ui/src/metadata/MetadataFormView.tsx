import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Archive,
  Check,
  Download,
  FileText,
  Layers,
  Paperclip,
  Play,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  FieldMetadata,
  IrAttachmentDto,
  ModelMetadata,
  ModelPermissionsDto,
  One2manyCommand,
  RecordChatterDto,
  RelationOptionDto,
  SmartButtonCountDto,
} from '@craft/contract';
import { ChatterAuditPanel } from './ChatterAuditPanel';

export interface MetadataFormViewProps {
  metadata: ModelMetadata;
  childMetadataMap?: Record<string, ModelMetadata>;
  recordId: string | null;
  initialRecord: Record<string, unknown>;
  initialOne2many?: Record<string, Record<string, unknown>[]>;
  relations?: Record<string, RelationOptionDto[]>;
  permissions?: ModelPermissionsDto;
  smartButtons?: SmartButtonCountDto[];
  attachments?: IrAttachmentDto[];
  chatter?: RecordChatterDto | null;
  onBackToList: () => void;
  onNewRecord: () => void;
  onSave: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
  }) => Promise<void>;
  onArchiveOrDelete?: (id: string, mode: 'archive' | 'unlink') => Promise<void>;
  onRunAction: (
    actionName: string,
    recordId: string,
    payload?: Record<string, unknown>,
  ) => Promise<void>;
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
  onPostChatterMessage: (body: string) => Promise<void>;
  onScheduleActivity: (input: {
    activityType: string;
    summary: string;
    dueDate: string;
    note?: string;
  }) => Promise<void>;
  onOpenRelation?: (targetModel: string, recordId: string) => void;
  onNavigateSmartButton?: (btn: SmartButtonCountDto) => void;
  onUploadAttachment?: (file: File) => Promise<void>;
  onDownloadAttachment?: (attachmentId: string, filename: string) => Promise<void>;
  onDeleteAttachment?: (attachmentId: string) => Promise<void>;
}

interface EditableChildLine {
  clientKey: string;
  persistedId?: string;
  isNew?: boolean;
  deleted?: boolean;
  data: Record<string, unknown>;
}

export const MetadataFormView: React.FC<MetadataFormViewProps> = ({
  metadata,
  childMetadataMap = {},
  recordId,
  initialRecord,
  initialOne2many = {},
  relations = {},
  permissions = { read: true, write: true, create: true, unlink: true },
  smartButtons,
  attachments,
  chatter = null,
  onBackToList,
  onNewRecord,
  onSave,
  onArchiveOrDelete,
  onRunAction,
  onOnchange,
  onPostChatterMessage,
  onScheduleActivity,
  onOpenRelation,
  onNavigateSmartButton,
  onUploadAttachment,
  onDownloadAttachment,
  onDeleteAttachment,
}) => {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [lineMap, setLineMap] = useState<Record<string, EditableChildLine[]>>({});
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);

  const statusField = metadata.fields.find((f) => f.type === 'status' && f.options?.length);
  const scalarFields = metadata.fields.filter(
    (f) => f.showInForm !== false && f.type !== 'one2many',
  );
  const one2manyFields = metadata.fields.filter((f) => f.type === 'one2many');

  useEffect(() => {
    const init: Record<string, unknown> = {};
    for (const f of metadata.fields) {
      if (f.type === 'one2many') continue;
      if (f.type === 'many2many') {
        const raw = initialRecord[f.name];
        init[f.name] = Array.isArray(raw) ? raw.map(String) : [];
        continue;
      }
      if (initialRecord[f.name] !== undefined && initialRecord[f.name] !== null) {
        init[f.name] = initialRecord[f.name];
      } else if (f.defaultValue !== undefined) {
        init[f.name] = f.defaultValue;
      } else {
        init[f.name] = f.type === 'boolean' ? false : '';
      }
    }
    setValues(init);

    const nextLines: Record<string, EditableChildLine[]> = {};
    for (const o2m of one2manyFields) {
      const existing = initialOne2many[o2m.name] ?? [];
      nextLines[o2m.name] = existing.map((row) => ({
        clientKey: String(row.id),
        persistedId: String(row.id),
        isNew: false,
        deleted: false,
        data: { ...row },
      }));
    }
    setLineMap(nextLines);
    setErrorMsg(null);
    setWarnings([]);
    setDirty(false);
  }, [recordId, metadata.model, initialRecord, initialOne2many]);

  const buildOne2manyCommands = (
    draftMap: Record<string, EditableChildLine[]>,
  ): Record<string, One2manyCommand[]> => {
    const out: Record<string, One2manyCommand[]> = {};
    for (const [fieldName, rows] of Object.entries(draftMap)) {
      const cmds: One2manyCommand[] = [];
      for (const r of rows) {
        if (r.deleted) {
          if (r.persistedId) cmds.push({ op: 'delete', id: r.persistedId });
        } else if (r.isNew) {
          cmds.push({ op: 'create', id: r.clientKey, values: r.data });
        } else if (r.persistedId) {
          cmds.push({ op: 'update', id: r.persistedId, values: r.data });
        }
      }
      out[fieldName] = cmds;
    }
    return out;
  };

  const triggerOnchange = async (
    nextValues: Record<string, unknown>,
    nextLineMap: Record<string, EditableChildLine[]>,
    changedField: string,
  ) => {
    if (!onOnchange) return;
    try {
      const res = await onOnchange({
        id: recordId,
        values: nextValues,
        one2many: buildOne2manyCommands(nextLineMap),
        changedField,
      });
      setValues((prev) => ({ ...prev, ...res.values }));
      if (res.one2many) {
        setLineMap((prev) => {
          const updated: Record<string, EditableChildLine[]> = { ...prev };
          for (const [fname, computedRows] of Object.entries(res.one2many!)) {
            const byId = new Map(computedRows.map((r) => [String(r.id), r]));
            updated[fname] = (prev[fname] ?? []).map((item) => {
              const key = item.persistedId ?? item.clientKey;
              const matched = byId.get(key);
              return matched ? { ...item, data: { ...item.data, ...matched } } : item;
            });
          }
          return updated;
        });
      }
      setWarnings(res.warnings ?? []);
    } catch {
      // Non-fatal preview hook
    }
  };

  const handleFieldChange = (field: FieldMetadata, rawVal: unknown) => {
    const next = { ...values, [field.name]: rawVal };
    setValues(next);
    setDirty(true);
    if (
      field.type === 'many2one' ||
      field.type === 'status' ||
      Boolean(field.triggersOnchange) ||
      field.name === 'amount'
    ) {
      void triggerOnchange(next, lineMap, field.name);
    }
  };

  const handleAddLine = (o2m: FieldMetadata) => {
    const childMeta = o2m.relation ? childMetadataMap[o2m.relation] : undefined;
    const initLine: Record<string, unknown> = {};
    for (const f of childMeta?.fields ?? []) {
      if (f.name === o2m.inverseName) continue;
      initLine[f.name] = f.defaultValue ?? (f.type === 'number' || f.type === 'monetary' ? 0 : '');
    }
    const clientKey = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextLines = {
      ...lineMap,
      [o2m.name]: [
        ...(lineMap[o2m.name] ?? []),
        { clientKey, isNew: true, deleted: false, data: initLine },
      ],
    };
    setLineMap(nextLines);
    setDirty(true);
    void triggerOnchange(values, nextLines, o2m.name);
  };

  const handleUpdateLineCell = (
    o2mName: string,
    clientKey: string,
    colName: string,
    val: unknown,
  ) => {
    const rows = (lineMap[o2mName] ?? []).map((row) => {
      if (row.clientKey !== clientKey) return row;
      const nextData = { ...row.data, [colName]: val };
      if ('quantity' in nextData && 'unitPrice' in nextData) {
        nextData.subtotal =
          Math.round(Number(nextData.quantity || 0) * Number(nextData.unitPrice || 0) * 100) /
          100;
      }
      return { ...row, data: nextData };
    });
    const nextLines = { ...lineMap, [o2mName]: rows };
    setLineMap(nextLines);
    setDirty(true);
    void triggerOnchange(values, nextLines, o2mName);
  };

  const handleDeleteLine = (o2mName: string, clientKey: string) => {
    const rows = (lineMap[o2mName] ?? [])
      .map((r) => (r.clientKey === clientKey ? { ...r, deleted: true } : r))
      .filter((r) => !(r.isNew && r.deleted));
    const nextLines = { ...lineMap, [o2mName]: rows };
    setLineMap(nextLines);
    setDirty(true);
    void triggerOnchange(values, nextLines, o2mName);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave({
        id: recordId,
        values,
        one2many: buildOne2manyCommands(lineMap),
      });
      setDirty(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  const canEdit = recordId ? permissions.write : permissions.create;
  const recordTitle = String(
    values.code || values.title || values.name || values.repo || `New ${metadata.singularTitle}`,
  );

  return (
    <div className="space-y-3" data-testid={`metadata-form-${metadata.model}`}>
      {/* Odoo Form Top Control Header */}
      <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#131826] border border-slate-700/80 text-xs text-cyan-300 hover:text-[#D4FF00] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {metadata.title}</span>
          </button>
          <div className="min-w-0">
            <div className="text-[10.5px] font-mono text-slate-400">
              {metadata.model} · {recordId ?? 'DRAFT'}
              {dirty && <span className="ml-2 text-amber-300">● Unsaved changes</span>}
            </div>
            <h1 className="font-[var(--font-display)] font-bold text-lg text-white truncate">
              {recordTitle}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {recordId &&
            metadata.actions
              .filter((a) => !a.promptField)
              .map((act) => (
                <button
                  key={act.name}
                  type="button"
                  disabled={!permissions.write}
                  onClick={() => onRunAction(act.name, recordId)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-cyan-400/50 bg-cyan-500/10 hover:bg-cyan-500/20 disabled:opacity-40 text-cyan-200 text-xs font-semibold"
                >
                  <Play className="w-3 h-3" />
                  <span>{act.label}</span>
                </button>
              ))}

          {recordId && metadata.supportsArchive && onArchiveOrDelete && permissions.write && (
            <button
              type="button"
              onClick={() => onArchiveOrDelete(recordId, 'archive')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-700 text-xs text-slate-300 hover:text-amber-200 hover:border-amber-400/50"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archive</span>
            </button>
          )}

          {permissions.create && (
            <button
              type="button"
              onClick={onNewRecord}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#131826] border border-slate-700 text-xs text-slate-200 hover:border-cyan-400/50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 chamfer-sm bg-[#D4FF00] hover:bg-[#e1ff4d] disabled:opacity-50 text-[#07090E] text-xs font-bold"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-rose-500/45 bg-rose-500/12 text-xs text-rose-100"
        >
          {errorMsg}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="p-2.5 rounded-lg border border-amber-400/45 bg-amber-500/10 text-xs text-amber-200">
          {warnings.join(' · ')}
        </div>
      )}

      {/* Dual-Column Odoo Form Sheet + Right-Docked Chatter */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        <form
          onSubmit={handleSave}
          className="xl:col-span-8 rounded-lg border border-slate-800/95 bg-[#0D1019] p-4 space-y-4"
        >
          {/* Clickable Odoo Statusbar Ribbon */}
          {statusField?.options && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <span className="text-[11px] font-mono uppercase text-slate-400">
                Stage Pipeline
              </span>
              <div className="inline-flex flex-wrap items-center gap-1 bg-[#080B12] p-1 rounded border border-slate-800">
                {statusField.options.map((opt) => {
                  const isCurrent = String(values[statusField.name] ?? '') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => handleFieldChange(statusField, opt.value)}
                      className={`px-3 py-1 rounded text-[11px] font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-[#D4FF00] text-[#07090E]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Odoo Relational Smart Buttons Strip */}
          {smartButtons && smartButtons.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-[#080B12] border border-slate-800/90">
              {smartButtons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onNavigateSmartButton?.(btn)}
                  className="group inline-flex items-center gap-2.5 px-3 py-1.5 rounded-md bg-[#0D111C] border border-slate-700/80 hover:border-cyan-400/80 hover:bg-[#13192B] text-left transition-all"
                >
                  <div className="p-1 rounded bg-cyan-500/10 text-cyan-400 group-hover:text-[#D4FF00] group-hover:bg-[#D4FF00]/10 transition-colors">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-mono text-xs font-bold text-white group-hover:text-[#D4FF00] tabular-nums leading-none">
                      {btn.count}
                    </div>
                    <div className="text-[10px] text-slate-400 group-hover:text-slate-200 mt-0.5 leading-none">
                      {btn.label}
                    </div>
                  </div>
                  <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-cyan-300 ml-0.5 transition-colors" />
                </button>
              ))}
            </div>
          )}

          {/* Scalar + Many2one Sheet Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {scalarFields.map((field) => {
              const inputId = `form-${metadata.model}-${field.name}`;
              const isWide =
                field.type === 'textarea' ||
                field.type === 'html' ||
                field.type === 'many2many';
              const val = values[field.name] ?? (field.type === 'many2many' ? [] : '');
              const fieldDisabled = !canEdit || Boolean(field.readOnly);
              const m2mOptions =
                (relations[field.name] && relations[field.name].length > 0
                  ? relations[field.name]
                  : (field.options ?? []).map((o) => ({ id: o.value, label: o.label })));

              return (
                <div key={field.name} className={isWide ? 'md:col-span-2' : ''}>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor={inputId}
                      className="text-xs font-medium text-slate-200"
                    >
                      {field.label}
                      {field.required && <span className="text-[#FF3CA6] ml-0.5">*</span>}
                    </label>
                    <div className="flex items-center gap-1">
                      {field.compute && (
                        <span className="font-mono text-[9.5px] text-cyan-300">
                          computed
                        </span>
                      )}
                      {field.addedByAddon && (
                        <span className="font-mono text-[9.5px] text-fuchsia-300">
                          _inherit: {field.addedByAddon}
                        </span>
                      )}
                    </div>
                  </div>

                  {field.type === 'many2many' ? (
                    <div
                      id={inputId}
                      className="flex flex-wrap gap-1.5 p-2 rounded bg-[#080B12] border border-slate-700/90"
                    >
                      {m2mOptions.length === 0 ? (
                        <span className="text-[11px] text-slate-500">
                          No tags available
                        </span>
                      ) : (
                        m2mOptions.map((opt) => {
                          const selectedArr = Array.isArray(val) ? val.map(String) : [];
                          const isSelected = selectedArr.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={fieldDisabled}
                              onClick={() => {
                                const next = isSelected
                                  ? selectedArr.filter((id) => id !== opt.id)
                                  : [...selectedArr, opt.id];
                                handleFieldChange(field, next);
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors disabled:opacity-60 ${
                                isSelected
                                  ? 'border-[#D4FF00]/70 bg-[#D4FF00]/15 text-[#D4FF00]'
                                  : 'border-slate-700 bg-[#0D111C] text-slate-300 hover:border-cyan-400/60 hover:text-white'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                              <span>{opt.label}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  ) : field.type === 'many2one' ? (
                    <div className="flex items-center gap-1.5">
                      <select
                        id={inputId}
                        disabled={fieldDisabled}
                        value={String(val)}
                        onChange={(e) => handleFieldChange(field, e.target.value)}
                        className="flex-1 min-w-0 px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400 disabled:opacity-60"
                      >
                        <option value="">-- Select {field.label} --</option>
                        {(relations[field.name] ?? []).map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                            {opt.subtitle ? ` (${opt.subtitle})` : ''}
                          </option>
                        ))}
                      </select>
                      {Boolean(val) && field.relation && onOpenRelation && (
                        <button
                          type="button"
                          onClick={() => onOpenRelation(field.relation!, String(val))}
                          title={`Open linked ${field.label}`}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded border border-cyan-500/45 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ) : field.type === 'select' || field.type === 'status' ? (
                    <select
                      id={inputId}
                      disabled={fieldDisabled}
                      value={String(val)}
                      onChange={(e) => handleFieldChange(field, e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400 disabled:opacity-60"
                    >
                      {(field.options ?? []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'textarea' || field.type === 'html' ? (
                    <textarea
                      id={inputId}
                      rows={3}
                      disabled={fieldDisabled}
                      value={String(val)}
                      placeholder={field.placeholder}
                      onChange={(e) => handleFieldChange(field, e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 disabled:opacity-60"
                    />
                  ) : field.type === 'boolean' ? (
                    <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer py-1.5">
                      <input
                        id={inputId}
                        type="checkbox"
                        disabled={fieldDisabled}
                        checked={Boolean(val)}
                        onChange={(e) => handleFieldChange(field, e.target.checked)}
                        className="rounded border-slate-600 bg-[#080B12] text-[#D4FF00]"
                      />
                      <span>{Boolean(val) ? 'Enabled' : 'Disabled'}</span>
                    </label>
                  ) : (
                    <input
                      id={inputId}
                      disabled={fieldDisabled}
                      type={
                        field.type === 'number' ||
                        field.type === 'currency' ||
                        field.type === 'monetary' ||
                        field.type === 'percentage'
                          ? 'number'
                          : field.type === 'date'
                          ? 'date'
                          : 'text'
                      }
                      value={String(val)}
                      placeholder={field.placeholder}
                      onChange={(e) => handleFieldChange(field, e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[#080B12] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 disabled:opacity-60 tabular-nums"
                    />
                  )}
                  {field.help && (
                    <p className="text-[10.5px] text-slate-500 mt-1">{field.help}</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Inline One2many Editable Sub-Tables */}
          {one2manyFields.map((o2m) => {
            const childMeta = o2m.relation ? childMetadataMap[o2m.relation] : undefined;
            const visibleCols = (childMeta?.fields ?? []).filter(
              (f) => f.name !== o2m.inverseName,
            );
            const activeRows = (lineMap[o2m.name] ?? []).filter((r) => !r.deleted);

            return (
              <div
                key={o2m.name}
                className="pt-3 border-t border-slate-800 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[#D4FF00]" />
                    <h2 className="font-[var(--font-display)] font-bold text-xs uppercase tracking-wider text-white">
                      {o2m.label}
                    </h2>
                    <span className="font-mono text-[10.5px] text-slate-400">
                      {o2m.relation}
                    </span>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleAddLine(o2m)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#131826] border border-[#D4FF00]/50 text-[#D4FF00] text-[11px] font-semibold hover:bg-[#D4FF00]/15"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Line</span>
                    </button>
                  )}
                </div>

                <div className="rounded border border-slate-800 overflow-x-auto bg-[#080B12]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-[10.5px] font-mono text-slate-400 bg-[#0A0D16]">
                        {visibleCols.map((c) => (
                          <th key={c.name} className="px-3 py-2 font-semibold whitespace-nowrap">
                            {c.label}
                          </th>
                        ))}
                        {canEdit && <th className="px-3 py-2 text-right">Remove</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/75">
                      {activeRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={visibleCols.length + 1}
                            className="px-3 py-4 text-center text-slate-500 text-xs"
                          >
                            No line items added yet. Click &ldquo;Add Line&rdquo; to compute total automatically.
                          </td>
                        </tr>
                      ) : (
                        activeRows.map((row) => (
                          <tr key={row.clientKey}>
                            {visibleCols.map((col) => {
                              const cellVal = row.data[col.name] ?? '';
                              const isNum = col.type === 'number' || col.type === 'monetary';
                              return (
                                <td key={col.name} className="px-2.5 py-1.5">
                                  {col.readOnly ? (
                                    <span className="font-mono text-emerald-300 font-semibold tabular-nums">
                                      ${Number(cellVal || 0).toLocaleString('en-US')}
                                    </span>
                                  ) : (
                                    <input
                                      type={isNum ? 'number' : 'text'}
                                      disabled={!canEdit}
                                      value={String(cellVal)}
                                      placeholder={col.placeholder}
                                      aria-label={`${col.label}`}
                                      onChange={(e) =>
                                        handleUpdateLineCell(
                                          o2m.name,
                                          row.clientKey,
                                          col.name,
                                          isNum ? Number(e.target.value) : e.target.value,
                                        )
                                      }
                                      className={`px-2 py-1 rounded bg-[#0D111C] border border-slate-700/80 text-xs text-white focus:outline-none focus:border-cyan-400 tabular-nums ${
                                        isNum ? 'w-24' : 'w-full min-w-[220px]'
                                      }`}
                                    />
                                  )}
                                </td>
                              );
                            })}
                            {canEdit && (
                              <td className="px-2.5 py-1.5 text-right">
                                <button
                                  type="button"
                                  aria-label="Delete line item"
                                  onClick={() => handleDeleteLine(o2m.name, row.clientKey)}
                                  className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </form>

        {/* Right-Docked Odoo Chatter & Diffs */}
        <div className="xl:col-span-4 space-y-3">
          {/* Relational Attachments Panel */}
          {recordId && (
            <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="font-[var(--font-display)] font-bold text-xs uppercase tracking-wider text-white">
                    Attachments ({attachments?.length ?? 0})
                  </span>
                </div>
                {permissions.write && onUploadAttachment && (
                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#131826] border border-cyan-500/50 text-cyan-300 hover:text-white hover:bg-cyan-500/20 text-[10.5px] font-semibold cursor-pointer transition-colors">
                    <Plus className="w-3 h-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && onUploadAttachment) {
                          void onUploadAttachment(file);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              {attachments && attachments.length > 0 ? (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 p-2 rounded bg-[#080B12] border border-slate-800/80 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-white font-medium truncate text-[11px]" title={att.name}>
                            {att.name}
                          </div>
                          <div className="text-[9.5px] font-mono text-slate-500">
                            {att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : 'file'} · {att.mimetype}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {onDownloadAttachment && (
                          <button
                            type="button"
                            title="Download attachment"
                            onClick={() => onDownloadAttachment(att.id, att.name)}
                            className="p-1 text-slate-400 hover:text-cyan-300 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {permissions.unlink && onDeleteAttachment && (
                          <button
                            type="button"
                            title="Delete attachment"
                            onClick={() => onDeleteAttachment(att.id)}
                            className="p-1 text-slate-400 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic">No attachments uploaded yet.</p>
              )}
            </div>
          )}

          <ChatterAuditPanel
            chatter={chatter}
            hasThread={metadata.hasThread !== false}
            onPostMessage={onPostChatterMessage}
            onScheduleActivity={onScheduleActivity}
          />
        </div>
      </div>
    </div>
  );
};
