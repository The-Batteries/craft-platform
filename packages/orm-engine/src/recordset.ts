import crypto from 'node:crypto';
import type { EntityManager } from '@mikro-orm/core';
import {
  OnchangeResponse,
  One2manyCommand,
  ReadGroupCell,
  ReadGroupRequest,
  ReadGroupResponse,
  RelationOptionDto,
  validateRecordPayload,
  WebSearchReadRequest,
  WebSearchReadResponse,
} from '@craft/contract';
import {
  applyMany2manyPersistence,
  computeFieldDiffs,
  extractRecordName,
  formatSequenceNumber,
  hydrateMany2manyFields,
} from './auditHelpers';
import {
  applyMany2manyCommands,
  normalizeRelationCommands,
  RelationCommandInput,
} from './command';
import type { CraftEnv } from './craftEnv';
import { matchesDomain } from './domainCompiler';
import { composeMroMethod } from './registry';
import {
  checkModelAcl,
  getApplicableRules,
  recordPassesRules,
} from './security';
import {
  AccessDeniedError,
  RegisteredModelBinding,
  ValidationError,
} from './types';

export interface RecordsetWriteOptions {
  one2many?: Record<string, RelationCommandInput[]>;
  internalValues?: Record<string, unknown>;
  beforePersist?: (ctx: {
    candidate: Record<string, unknown>;
    isCreate: boolean;
    one2many: Record<string, Record<string, unknown>[]>;
  }) => Promise<void> | void;
  skipAudit?: boolean;
}

export class CraftRecordset {
  public readonly env: CraftEnv;
  public readonly model: string;
  public readonly ids: readonly string[];
  private readonly _cache: Map<string, Record<string, unknown>>;
  private readonly _one2many = new Map<string, Record<string, Record<string, unknown>[]>>();

  constructor(
    env: CraftEnv,
    model: string,
    ids: string[] = [],
    cachedRecords?: Record<string, unknown>[],
  ) {
    this.env = env;
    this.model = model;
    this.ids = Object.freeze([...ids]);
    this._cache = new Map();
    if (cachedRecords) {
      for (const rec of cachedRecords) {
        if (rec.id !== undefined) {
          this._cache.set(String(rec.id), { ...rec });
        }
      }
    }
  }

  getOne2many(recordId?: string): Record<string, Record<string, unknown>[]> {
    const targetId = recordId ?? this.ids[0];
    if (!targetId) return {};
    return this._one2many.get(targetId) ?? {};
  }

  get length(): number {
    return this.ids.length;
  }

  get isEmpty(): boolean {
    return this.ids.length === 0;
  }

  get records(): Record<string, unknown>[] {
    return this.ids
      .map((id) => this._cache.get(id))
      .filter((r): r is Record<string, unknown> => Boolean(r));
  }

  private requireContext(): {
    em: EntityManager;
    binding: RegisteredModelBinding;
  } {
    if (!this.env.em) {
      throw new Error(`CraftEnv for "${this.model}" has no EntityManager attached.`);
    }
    if (!this.env.registry) {
      throw new Error(`CraftEnv for "${this.model}" has no CraftModelRegistry attached.`);
    }
    const binding = this.env.registry.get(this.model);
    if (!binding) {
      throw new Error(`Unknown model: ${this.model}`);
    }
    return { em: this.env.em, binding };
  }

  browse(ids: string | readonly string[]): CraftRecordset {
    const idList = Array.isArray(ids) ? ids.map(String) : [String(ids)];
    return new CraftRecordset(this.env, this.model, idList);
  }

  ensureOne(): CraftRecordset {
    if (this.ids.length !== 1) {
      throw new Error(
        `Expected singleton recordset for ${this.model}, got ${this.ids.length} records.`,
      );
    }
    return this;
  }

  filtered(
    predicate: ((rec: Record<string, unknown>) => boolean) | unknown[],
  ): CraftRecordset {
    const fn =
      typeof predicate === 'function'
        ? predicate
        : (rec: Record<string, unknown>) => matchesDomain(rec, predicate, { env: this.env });
    const kept = this.records.filter(fn);
    return new CraftRecordset(
      this.env,
      this.model,
      kept.map((r) => String(r.id)),
      kept,
    );
  }

  mapped<T = unknown>(keyOrFn: string | ((rec: Record<string, unknown>) => T)): T[] {
    if (typeof keyOrFn === 'function') {
      return this.records.map(keyOrFn);
    }
    return this.records.map((r) => r[keyOrFn] as T);
  }

  sorted(key: string, reverse = false): CraftRecordset {
    const copy = [...this.records].sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (typeof av === 'number' && typeof bv === 'number') {
        return reverse ? bv - av : av - bv;
      }
      return reverse
        ? String(bv ?? '').localeCompare(String(av ?? ''))
        : String(av ?? '').localeCompare(String(bv ?? ''));
    });
    return new CraftRecordset(
      this.env,
      this.model,
      copy.map((r) => String(r.id)),
      copy,
    );
  }

  async resolveRelationOptions(): Promise<Record<string, RelationOptionDto[]>> {
    const { em, binding } = this.requireContext();
    const registry = this.env.registry!;
    const relations: Record<string, RelationOptionDto[]> = {};

    for (const field of binding.metadata.fields) {
      if (field.type !== 'many2one' && field.type !== 'many2many') continue;

      if (field.relation) {
        const targetBinding = registry.get(field.relation);
        if (!targetBinding) continue;

        const filter = targetBinding.filter ? { ...targetBinding.filter } : {};
        const rows = await em.find(targetBinding.entity, filter);
        const scoped = rows
          .map((r) => ({ ...(r as Record<string, unknown>) }))
          .filter((r) =>
            targetBinding.companyScoped && r.companyId
              ? String(r.companyId) === this.env.companyId
              : true,
          )
          .filter((r) => r.active !== false);

        relations[field.name] = scoped.map((r) => ({
          id: String(r.id),
          label: extractRecordName(targetBinding.metadata, r),
          subtitle: typeof r.subtitle === 'string' ? r.subtitle : undefined,
        }));
      } else if (field.type === 'many2many' && field.options && field.options.length > 0) {
        relations[field.name] = field.options.map((opt) => ({
          id: opt.value,
          label: opt.label,
        }));
      }
    }

    return relations;
  }

  async webSearchRead(req: WebSearchReadRequest = {}): Promise<WebSearchReadResponse> {
    const { em, binding } = this.requireContext();
    const schemas = this.env.registry!.getSystemSchemas();

    await checkModelAcl(em, this.env, this.model, 'read', schemas);
    const rules = await getApplicableRules(em, this.env, this.model, 'read', schemas);

    const baseFilter = binding.filter ? { ...binding.filter } : {};
    const rawRows = await em.find(binding.entity, baseFilter);
    let rows = rawRows.map((r) =>
      hydrateMany2manyFields(binding.metadata.fields, {
        ...(r as Record<string, unknown>),
      }),
    );

    rows = rows.filter((r) =>
      recordPassesRules(r, rules, this.env, binding.companyScoped),
    );

    if (!req.includeArchived) {
      rows = rows.filter((r) => r.active !== false);
    }

    if (req.domain && req.domain.length > 0) {
      const allowed = new Set<string>([
        'id',
        'companyId',
        'active',
        'createUid',
        'writeUid',
        ...binding.metadata.fields.map((f) => f.name),
      ]);
      rows = rows.filter((r) =>
        matchesDomain(r, req.domain!, { allowedFields: allowed, env: this.env }),
      );
    }

    const q = (req.search ?? '').trim().toLowerCase();
    if (q) {
      rows = rows.filter((r) =>
        binding.metadata.view.searchFields.some((f) =>
          String(r[f] ?? '').toLowerCase().includes(q),
        ),
      );
    }

    if (req.order) {
      const [field, dirRaw] = req.order.trim().split(/\s+/);
      const desc = dirRaw?.toLowerCase() === 'desc';
      if (field && /^[a-zA-Z0-9_]+$/.test(field)) {
        rows.sort((a, b) => {
          const av = a[field];
          const bv = b[field];
          if (typeof av === 'number' && typeof bv === 'number') {
            return desc ? bv - av : av - bv;
          }
          return desc
            ? String(bv ?? '').localeCompare(String(av ?? ''))
            : String(av ?? '').localeCompare(String(bv ?? ''));
        });
      }
    }

    const relationsMap: Record<string, Record<string, string>> = {};
    const relationOptions = await this.resolveRelationOptions();
    for (const [fieldName, opts] of Object.entries(relationOptions)) {
      relationsMap[fieldName] = Object.fromEntries(opts.map((o) => [o.id, o.label]));
    }

    let groups: WebSearchReadResponse['groups'];
    if (req.groupBy) {
      const gField = req.groupBy;
      const numericFields = binding.metadata.fields
        .filter((f) => f.type === 'number' || f.type === 'currency' || f.type === 'monetary')
        .map((f) => f.name);
      const map = new Map<string, { count: number; aggregates: Record<string, number> }>();
      for (const r of rows) {
        const rawKey = r[gField];
        const key =
          relationsMap[gField]?.[String(rawKey ?? '')] ?? String(rawKey ?? 'Other');
        const bucket = map.get(key) ?? { count: 0, aggregates: {} };
        bucket.count += 1;
        for (const nf of numericFields) {
          bucket.aggregates[nf] = (bucket.aggregates[nf] ?? 0) + Number(r[nf] ?? 0);
        }
        map.set(key, bucket);
      }
      groups = Array.from(map.entries()).map(([key, v]) => ({ key, ...v }));
    }

    const total = rows.length;
    const offset = req.offset ?? 0;
    const limit = req.limit ?? 100;
    const paged = rows.slice(offset, offset + limit);

    return {
      model: this.model,
      length: total,
      records: paged,
      relations: relationsMap,
      groups,
    };
  }

  async search(
    domain: WebSearchReadRequest['domain'] = [],
    opts: Omit<WebSearchReadRequest, 'domain'> = {},
  ): Promise<CraftRecordset> {
    const res = await this.webSearchRead({ domain, ...opts });
    return new CraftRecordset(
      this.env,
      this.model,
      res.records.map((r) => String(r.id)),
      res.records,
    );
  }

  async searchCount(
    domain: WebSearchReadRequest['domain'] = [],
    opts: { includeArchived?: boolean } = {},
  ): Promise<number> {
    const res = await this.webSearchRead({
      domain,
      includeArchived: opts.includeArchived,
      limit: 10000,
    });
    return res.length;
  }

  async read(fields?: string[]): Promise<Record<string, unknown>[]> {
    const { em, binding } = this.requireContext();
    const schemas = this.env.registry!.getSystemSchemas();
    await checkModelAcl(em, this.env, this.model, 'read', schemas);
    const rules = await getApplicableRules(em, this.env, this.model, 'read', schemas);

    const out: Record<string, unknown>[] = [];
    for (const id of this.ids) {
      let rowObj = this._cache.get(id);
      if (!rowObj) {
        const entity = await em.findOne(binding.entity, {
          id,
          ...(binding.filter ?? {}),
        });
        if (!entity) continue;
        rowObj = hydrateMany2manyFields(binding.metadata.fields, {
          ...(entity as Record<string, unknown>),
        });
        this._cache.set(id, rowObj);
      }
      if (!recordPassesRules(rowObj, rules, this.env, binding.companyScoped)) {
        continue;
      }
      if (fields && fields.length > 0) {
        const projected: Record<string, unknown> = { id: rowObj.id };
        for (const f of fields) {
          projected[f] = rowObj[f];
        }
        out.push(projected);
      } else {
        out.push({ ...rowObj });
      }
    }
    return out;
  }

  async readGroup(req: ReadGroupRequest): Promise<ReadGroupResponse> {
    const searchRes = await this.webSearchRead({
      domain: req.domain,
      includeArchived: req.includeArchived,
      limit: 500,
    });
    const rows = searchRes.records;
    const rowField = req.groupBy[0];
    const colField = req.groupBy[1];

    const rowKeysSet = new Set<string>();
    const colKeysSet = new Set<string>();
    const cellMap = new Map<string, ReadGroupCell>();
    const totals: Record<string, number> = { __count: rows.length };
    for (const m of req.measures) {
      if (m !== '__count') totals[m] = 0;
    }

    for (const r of rows) {
      const rk = String(r[rowField] ?? 'Unspecified');
      const ck = colField ? String(r[colField] ?? 'Unspecified') : 'All';
      rowKeysSet.add(rk);
      colKeysSet.add(ck);

      const cellKey = `${rk}:::${ck}`;
      let cell = cellMap.get(cellKey);
      if (!cell) {
        cell = { rowKey: rk, colKey: ck, count: 0, measures: {} };
        for (const m of req.measures) cell.measures[m] = 0;
        cellMap.set(cellKey, cell);
      }
      cell.count += 1;
      for (const m of req.measures) {
        const inc = m === '__count' ? 1 : Number(r[m] ?? 0) || 0;
        cell.measures[m] = (cell.measures[m] ?? 0) + inc;
        if (m !== '__count') totals[m] = (totals[m] ?? 0) + inc;
      }
    }

    return {
      model: this.model,
      rowKeys: Array.from(rowKeysSet),
      colKeys: Array.from(colKeysSet),
      cells: Array.from(cellMap.values()),
      totals,
      totalCount: rows.length,
    };
  }

  private async nextSequence(code: string): Promise<string> {
    const { em } = this.requireContext();
    const seqSchema = this.env.registry!.getSystemSchemas().irSequence;
    if (!seqSchema) {
      return `SEQ-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    }
    const seq =
      ((await em.findOne(seqSchema, {
        code,
        companyId: this.env.companyId,
        active: true,
      })) as any) ??
      ((await em.findOne(seqSchema, { code, active: true })) as any);
    if (!seq) {
      return `SEQ-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    }
    const currentNum = Number(seq.numberNext ?? 1);
    seq.numberNext = currentNum + Math.max(1, Number(seq.numberIncrement ?? 1));
    await em.flush();
    return formatSequenceNumber(seq, currentNum);
  }

  private async writeAuditAndChatter(input: {
    binding: RegisteredModelBinding;
    resId: string;
    recordName: string;
    method: 'create' | 'write' | 'unlink' | 'archive' | 'action';
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    subtype?: string;
    note?: string;
  }): Promise<void> {
    const { em } = this.requireContext();
    const schemas = this.env.registry!.getSystemSchemas();
    if (!schemas.irAuditLog || !schemas.irAuditLogLine) return;

    const hydratedBefore = input.before
      ? hydrateMany2manyFields(input.binding.metadata.fields, input.before)
      : null;
    const hydratedAfter = input.after
      ? hydrateMany2manyFields(input.binding.metadata.fields, input.after)
      : null;
    const diffs = computeFieldDiffs(
      input.binding.metadata.fields,
      hydratedBefore,
      hydratedAfter,
    );
    const now = Date.now();
    const timestamp = new Date(now).toISOString();

    if (
      diffs.length > 0 ||
      input.method === 'unlink' ||
      input.method === 'archive' ||
      input.method === 'action'
    ) {
      const logId = `flog-${crypto.randomUUID().slice(0, 8)}`;
      em.persist(
        em.create(schemas.irAuditLog, {
          id: logId,
          timestamp,
          model: input.binding.metadata.model,
          resId: input.resId,
          recordName: input.recordName,
          method: input.method,
          userId: this.env.uid,
          userName: this.env.userName,
          companyId: this.env.companyId,
          createdAt: now,
        }),
      );
      for (const d of diffs) {
        em.persist(
          em.create(schemas.irAuditLogLine, {
            id: `fline-${crypto.randomUUID().slice(0, 8)}`,
            logId,
            fieldName: d.fieldName,
            fieldLabel: d.fieldLabel,
            fieldType: d.fieldType,
            oldValue: d.oldValue,
            newValue: d.newValue,
          }),
        );
      }
    }

    const trackedDiffs = diffs.filter((d) => d.tracked);
    if (
      schemas.mailMessage &&
      schemas.mailTrackingValue &&
      input.binding.metadata.hasThread &&
      (trackedDiffs.length > 0 ||
        input.note ||
        input.method === 'create' ||
        input.method === 'archive')
    ) {
      const msgId = `msg-${crypto.randomUUID().slice(0, 8)}`;
      const body =
        input.note ??
        (input.method === 'create'
          ? `${input.binding.metadata.singularTitle} ${input.recordName} created.`
          : input.method === 'archive'
          ? `${input.binding.metadata.singularTitle} ${input.recordName} archived.`
          : `Updated ${trackedDiffs.map((t) => t.fieldLabel).join(', ')}.`);
      em.persist(
        em.create(schemas.mailMessage, {
          id: msgId,
          model: input.binding.metadata.model,
          resId: input.resId,
          authorId: this.env.uid,
          authorName: this.env.userName,
          messageType: 'tracking',
          subtype: input.subtype ?? input.method.toUpperCase(),
          body,
          companyId: this.env.companyId,
          createdAt: timestamp,
          createdAtMs: now,
        }),
      );
      for (const td of trackedDiffs) {
        em.persist(
          em.create(schemas.mailTrackingValue, {
            id: `trk-${crypto.randomUUID().slice(0, 8)}`,
            messageId: msgId,
            fieldName: td.fieldName,
            fieldDesc: td.fieldLabel,
            fieldType: td.fieldType,
            oldValue: td.oldValue,
            newValue: td.newValue,
          }),
        );
      }
    }

    await em.flush();
  }

  private preprocessMany2manyCommands(
    fieldsMeta: RegisteredModelBinding['metadata']['fields'],
    rawValues: Record<string, unknown>,
    currentRecord?: Record<string, unknown>,
  ): Record<string, unknown> {
    const out = { ...rawValues };
    for (const f of fieldsMeta) {
      if (f.type !== 'many2many') continue;
      const val = out[f.name];
      if (!Array.isArray(val) || val.length === 0) continue;
      const first = val[0];
      const isSingleTuple = val.length === 3 && typeof first === 'number';
      const looksLikeCommandList =
        Array.isArray(first) || (first && typeof first === 'object' && 'op' in first);
      if (isSingleTuple || looksLikeCommandList) {
        const current = Array.isArray(currentRecord?.[f.name])
          ? (currentRecord![f.name] as string[])
          : [];
        const cmdList = isSingleTuple
          ? ([val] as RelationCommandInput[])
          : (val as RelationCommandInput[]);
        out[f.name] = applyMany2manyCommands(current, cmdList);
      }
    }
    return out;
  }

  private async runConstraints(
    binding: RegisteredModelBinding,
    records: Record<string, unknown>[],
  ): Promise<void> {
    for (const c of binding.constrains) {
      await c.check(records, this.env);
    }
  }

  async create(
    rawValues: Record<string, unknown>,
    options: RecordsetWriteOptions = {},
  ): Promise<CraftRecordset> {
    const { em, binding } = this.requireContext();
    const schemas = this.env.registry!.getSystemSchemas();
    await checkModelAcl(em, this.env, this.model, 'create', schemas);

    const prepared = this.preprocessMany2manyCommands(binding.metadata.fields, rawValues);
    const validation = validateRecordPayload(binding.metadata.fields, prepared, {
      partial: false,
    });
    if (!validation.valid) {
      const firstMsg = Object.values(validation.errors)[0] ?? 'Validation failed.';
      throw new ValidationError(firstMsg, validation.errors);
    }

    const nowIso = new Date().toISOString();
    const recordId =
      typeof rawValues.id === 'string' && rawValues.id.trim()
        ? rawValues.id.trim()
        : `${this.model.split('.')[0]}-${crypto.randomUUID().slice(0, 8)}`;

    const candidate: Record<string, unknown> = {
      id: recordId,
      ...(binding.defaultValues ?? {}),
      ...validation.sanitized,
      ...(options.internalValues ?? {}),
      companyId: this.env.companyId,
      active: true,
      createUid: this.env.uid,
      createDate: nowIso,
      writeUid: this.env.uid,
      writeDate: nowIso,
    };

    if (
      binding.metadata.sequenceCode &&
      (!candidate.code || String(candidate.code).trim() === '' || candidate.code === 'New')
    ) {
      candidate.code = await this.nextSequence(binding.metadata.sequenceCode);
    }

    const one2manyResult: Record<string, Record<string, unknown>[]> = {};
    const pendingChildren: Array<{
      schema: any;
      rows: Record<string, unknown>[];
    }> = [];

    for (const field of binding.metadata.fields) {
      if (field.type !== 'one2many' || !field.relation || !field.inverseName) continue;
      const childBinding = this.env.registry!.get(field.relation);
      if (!childBinding) continue;

      const rawCmds =
        options.one2many?.[field.name] ??
        (Array.isArray(rawValues[field.name])
          ? (rawValues[field.name] as RelationCommandInput[])
          : []);
      const cmds = normalizeRelationCommands(rawCmds);
      const createdChildren: Record<string, unknown>[] = [];

      for (const cmd of cmds) {
        if (cmd.op === 'create' && cmd.values) {
          const childVal = validateRecordPayload(childBinding.metadata.fields, {
            ...cmd.values,
            [field.inverseName]: recordId,
          });
          if (!childVal.valid) {
            throw new ValidationError(
              Object.values(childVal.errors)[0] ?? 'Child validation failed.',
              childVal.errors,
            );
          }
          const childId = `${field.relation.split('.')[0]}-ln-${crypto.randomUUID().slice(0, 8)}`;
          const childRow: Record<string, unknown> = {
            id: childId,
            [field.inverseName]: recordId,
            ...childVal.sanitized,
            companyId: this.env.companyId,
            active: true,
            createUid: this.env.uid,
            createDate: nowIso,
            writeUid: this.env.uid,
            writeDate: nowIso,
          };
          for (const chHook of childBinding.computeHooks) {
            const patch = await chHook({ record: childRow, env: this.env, em });
            if (patch) Object.assign(childRow, patch);
          }
          createdChildren.push(childRow);
        }
      }
      one2manyResult[field.name] = createdChildren;
      pendingChildren.push({ schema: childBinding.entity, rows: createdChildren });
    }

    for (const hook of binding.computeHooks) {
      const primaryLines =
        one2manyResult.lineIds ?? Object.values(one2manyResult)[0] ?? [];
      const patch = await hook({
        record: candidate,
        lines: primaryLines,
        env: this.env,
        em,
      });
      if (patch) Object.assign(candidate, patch);
    }

    await this.runConstraints(binding, [candidate]);

    if (options.beforePersist) {
      await options.beforePersist({
        candidate,
        isCreate: true,
        one2many: one2manyResult,
      });
    }

    const persisted = applyMany2manyPersistence(binding.metadata.fields, candidate);
    const createdEntity = em.create(binding.entity, persisted);
    em.persist(createdEntity);

    for (const batch of pendingChildren) {
      for (const ch of batch.rows) {
        em.persist(em.create(batch.schema, ch));
      }
    }

    await em.flush();

    const savedObj = hydrateMany2manyFields(binding.metadata.fields, {
      ...(createdEntity as Record<string, unknown>),
    });

    if (!options.skipAudit) {
      await this.writeAuditAndChatter({
        binding,
        resId: recordId,
        recordName: extractRecordName(binding.metadata, savedObj),
        method: 'create',
        before: null,
        after: savedObj,
      });
    }

    const createdRs = new CraftRecordset(this.env, this.model, [recordId], [savedObj]);
    createdRs._one2many.set(recordId, one2manyResult);
    return createdRs;
  }

  async write(
    rawValues: Record<string, unknown>,
    options: RecordsetWriteOptions = {},
  ): Promise<boolean> {
    if (this.ids.length === 0) return true;
    const { em, binding } = this.requireContext();
    const schemas = this.env.registry!.getSystemSchemas();

    await checkModelAcl(em, this.env, this.model, 'write', schemas);
    const rules = await getApplicableRules(em, this.env, this.model, 'write', schemas);
    const nowIso = new Date().toISOString();

    for (const recordId of this.ids) {
      const entity = await em.findOne(binding.entity, {
        id: recordId,
        ...(binding.filter ?? {}),
      });
      if (!entity) continue;

      const entityObj = entity as Record<string, unknown>;
      const beforeSnapshot = hydrateMany2manyFields(binding.metadata.fields, {
        ...entityObj,
      });
      if (!recordPassesRules(beforeSnapshot, rules, this.env, binding.companyScoped)) {
        throw new AccessDeniedError(
          `Access denied by record rule on ${this.model} (${recordId}).`,
        );
      }

      const prepared = this.preprocessMany2manyCommands(
        binding.metadata.fields,
        rawValues,
        beforeSnapshot,
      );
      const validation = validateRecordPayload(binding.metadata.fields, prepared, {
        partial: true,
      });
      if (!validation.valid) {
        const firstMsg = Object.values(validation.errors)[0] ?? 'Validation failed.';
        throw new ValidationError(firstMsg, validation.errors);
      }

      const candidate: Record<string, unknown> = {
        ...beforeSnapshot,
        ...validation.sanitized,
        ...(options.internalValues ?? {}),
        writeUid: this.env.uid,
        writeDate: nowIso,
      };

      const one2manyResult: Record<string, Record<string, unknown>[]> = {};
      for (const field of binding.metadata.fields) {
        if (field.type !== 'one2many' || !field.relation || !field.inverseName) continue;
        const childBinding = this.env.registry!.get(field.relation);
        if (!childBinding) continue;

        const existingChildren = await em.find(childBinding.entity, {
          [field.inverseName]: recordId,
        });
        const currentMap = new Map<string, Record<string, unknown>>();
        for (const ch of existingChildren) {
          const obj = ch as Record<string, unknown>;
          currentMap.set(String(obj.id), { ...obj });
        }

        const rawCmds =
          options.one2many?.[field.name] ??
          (Array.isArray(rawValues[field.name])
            ? (rawValues[field.name] as RelationCommandInput[])
            : []);
        const cmds = normalizeRelationCommands(rawCmds);

        for (const cmd of cmds) {
          if ((cmd.op === 'delete' || cmd.op === 'unlink') && cmd.id) {
            const found = existingChildren.find(
              (c) => String((c as { id: string }).id) === cmd.id,
            );
            if (found) em.remove(found);
            currentMap.delete(cmd.id);
          } else if (cmd.op === 'clear') {
            for (const found of existingChildren) em.remove(found);
            currentMap.clear();
          } else if (cmd.op === 'update' && cmd.id && cmd.values) {
            const childVal = validateRecordPayload(
              childBinding.metadata.fields,
              { ...cmd.values, [field.inverseName]: recordId },
              { partial: true },
            );
            if (!childVal.valid) {
              throw new ValidationError(
                Object.values(childVal.errors)[0] ?? 'Child validation failed.',
                childVal.errors,
              );
            }
            const mergedChild: Record<string, unknown> = {
              ...(currentMap.get(cmd.id) ?? {}),
              ...childVal.sanitized,
              writeUid: this.env.uid,
              writeDate: nowIso,
            };
            for (const chHook of childBinding.computeHooks) {
              const patch = await chHook({ record: mergedChild, env: this.env, em });
              if (patch) Object.assign(mergedChild, patch);
            }
            currentMap.set(cmd.id, mergedChild);
            const foundEntity = existingChildren.find(
              (c) => String((c as { id: string }).id) === cmd.id,
            ) as Record<string, unknown> | undefined;
            if (foundEntity) {
              for (const [k, v] of Object.entries(mergedChild)) {
                if (k !== 'id') foundEntity[k] = v;
              }
            }
          } else if (cmd.op === 'create' && cmd.values) {
            const childVal = validateRecordPayload(childBinding.metadata.fields, {
              ...cmd.values,
              [field.inverseName]: recordId,
            });
            if (!childVal.valid) {
              throw new ValidationError(
                Object.values(childVal.errors)[0] ?? 'Child validation failed.',
                childVal.errors,
              );
            }
            const newChildId = `${field.relation.split('.')[0]}-ln-${crypto.randomUUID().slice(0, 8)}`;
            const newChild: Record<string, unknown> = {
              id: newChildId,
              [field.inverseName]: recordId,
              ...childVal.sanitized,
              companyId: this.env.companyId,
              active: true,
              createUid: this.env.uid,
              createDate: nowIso,
              writeUid: this.env.uid,
              writeDate: nowIso,
            };
            for (const chHook of childBinding.computeHooks) {
              const patch = await chHook({ record: newChild, env: this.env, em });
              if (patch) Object.assign(newChild, patch);
            }
            currentMap.set(newChildId, newChild);
            em.persist(em.create(childBinding.entity, newChild));
          }
        }
        one2manyResult[field.name] = Array.from(currentMap.values());
      }

      for (const hook of binding.computeHooks) {
        const primaryLines =
          one2manyResult.lineIds ?? Object.values(one2manyResult)[0] ?? [];
        const patch = await hook({
          record: candidate,
          lines: primaryLines,
          env: this.env,
          em,
        });
        if (patch) Object.assign(candidate, patch);
      }

      await this.runConstraints(binding, [candidate]);

      if (options.beforePersist) {
        await options.beforePersist({
          candidate,
          isCreate: false,
          one2many: one2manyResult,
        });
      }

      const persisted = applyMany2manyPersistence(binding.metadata.fields, candidate);
      for (const [k, v] of Object.entries(persisted)) {
        if (k !== 'id') {
          entityObj[k] = v;
        }
      }
      await em.flush();

      const afterObj = hydrateMany2manyFields(binding.metadata.fields, {
        ...entityObj,
      });
      this._cache.set(recordId, afterObj);
      this._one2many.set(recordId, one2manyResult);

      if (!options.skipAudit) {
        await this.writeAuditAndChatter({
          binding,
          resId: recordId,
          recordName: extractRecordName(binding.metadata, afterObj),
          method: 'write',
          before: beforeSnapshot,
          after: afterObj,
        });
      }
    }

    return true;
  }

  async copy(overrides: Record<string, unknown> = {}): Promise<CraftRecordset> {
    this.ensureOne();
    const [source] = await this.read();
    if (!source) {
      throw new Error(`Cannot copy missing ${this.model} record (${this.ids[0]}).`);
    }
    const { binding } = this.requireContext();
    const copyPayload: Record<string, unknown> = {};
    for (const f of binding.metadata.fields) {
      if (f.readOnly || f.type === 'one2many') continue;
      if (f.name === 'code' && binding.metadata.sequenceCode) continue;
      if (source[f.name] !== undefined) {
        copyPayload[f.name] = source[f.name];
      }
    }
    if (typeof copyPayload.name === 'string' && !overrides.name) {
      copyPayload.name = `${copyPayload.name} (Copy)`;
    }
    if (typeof copyPayload.title === 'string' && !overrides.title) {
      copyPayload.title = `${copyPayload.title} (Copy)`;
    }
    Object.assign(copyPayload, overrides);
    return this.create(copyPayload);
  }

  async unlink(mode: 'unlink' | 'archive' = 'unlink'): Promise<string[]> {
    if (this.ids.length === 0) return [];
    const { em, binding } = this.requireContext();
    const schemas = this.env.registry!.getSystemSchemas();

    const op = mode === 'unlink' ? 'unlink' : 'write';
    await checkModelAcl(em, this.env, this.model, op, schemas);
    const rules = await getApplicableRules(em, this.env, this.model, op, schemas);

    const processedIds: string[] = [];
    for (const id of this.ids) {
      const entity = await em.findOne(binding.entity, {
        id,
        ...(binding.filter ?? {}),
      });
      if (!entity) continue;
      const obj = { ...(entity as Record<string, unknown>) };
      if (!recordPassesRules(obj, rules, this.env, binding.companyScoped)) {
        throw new AccessDeniedError(`Access denied on ${this.model} (${id}).`);
      }

      const recordName = extractRecordName(binding.metadata, obj);
      if (mode === 'unlink') {
        em.remove(entity);
        await em.flush();
        await this.writeAuditAndChatter({
          binding,
          resId: id,
          recordName,
          method: 'unlink',
          before: obj,
          after: null,
        });
      } else {
        (entity as { active: boolean }).active = false;
        (entity as { writeDate: string }).writeDate = new Date().toISOString();
        (entity as { writeUid: string }).writeUid = this.env.uid;
        await em.flush();
        await this.writeAuditAndChatter({
          binding,
          resId: id,
          recordName,
          method: 'archive',
          before: obj,
          after: { ...obj, active: false },
        });
      }
      processedIds.push(id);
    }

    return processedIds;
  }

  async archive(): Promise<string[]> {
    return this.unlink('archive');
  }

  async onchange(input: {
    values: Record<string, unknown>;
    one2many?: Record<string, One2manyCommand[]>;
    changedField?: string;
  }): Promise<OnchangeResponse> {
    const { em, binding } = this.requireContext();
    let nextValues: Record<string, unknown> = { ...input.values };
    const warnings: string[] = [];
    const one2manyOut: Record<string, Record<string, unknown>[]> = {};
    const recordId = this.ids[0];

    for (const field of binding.metadata.fields) {
      if (field.type !== 'one2many' || !field.relation || !field.inverseName) continue;
      const childBinding = this.env.registry!.get(field.relation);
      if (!childBinding) continue;

      const existing = recordId
        ? await em.find(childBinding.entity, { [field.inverseName]: recordId })
        : [];
      const rowMap = new Map<string, Record<string, unknown>>();
      for (const ex of existing) {
        const obj = { ...(ex as Record<string, unknown>) };
        rowMap.set(String(obj.id), obj);
      }

      for (const cmd of input.one2many?.[field.name] ?? []) {
        if (cmd.op === 'delete' && cmd.id) {
          rowMap.delete(cmd.id);
        } else if (cmd.op === 'update' && cmd.id && cmd.values) {
          const merged = { ...(rowMap.get(cmd.id) ?? {}), ...cmd.values };
          for (const h of childBinding.computeHooks) {
            const p = await h({ record: merged, env: this.env, em });
            if (p) Object.assign(merged, p);
          }
          rowMap.set(cmd.id, merged);
        } else if (cmd.op === 'create' && cmd.values) {
          const tempId = cmd.id ?? `tmp-${crypto.randomUUID().slice(0, 6)}`;
          const created = { id: tempId, ...cmd.values };
          for (const h of childBinding.computeHooks) {
            const p = await h({ record: created, env: this.env, em });
            if (p) Object.assign(created, p);
          }
          rowMap.set(tempId, created);
        }
      }
      one2manyOut[field.name] = Array.from(rowMap.values());
    }

    const primaryLines = one2manyOut.lineIds ?? Object.values(one2manyOut)[0];
    for (const hook of binding.onchangeHooks) {
      const outcome = await hook({
        values: nextValues,
        lines: primaryLines,
        changedField: input.changedField,
        env: this.env,
        em,
      });
      nextValues = outcome.values;
      if (outcome.warnings) warnings.push(...outcome.warnings);
    }

    return { values: nextValues, one2many: one2manyOut, warnings };
  }

  /**
   * Executes a declared MRO method chain (including `_inherit` `super()` overrides)
   * on this bound CraftRecordset.
   */
  async call(methodName: string, ...args: unknown[]): Promise<unknown> {
    const { em, binding } = this.requireContext();
    const handlers = binding.methods.get(methodName);
    if (!handlers || handlers.length === 0) {
      throw new Error(`Method "${methodName}" is not defined on model "${this.model}".`);
    }
    const schemas = this.env.registry!.getSystemSchemas();
    await checkModelAcl(em, this.env, this.model, 'write', schemas);
    if (this.ids.length > 0 && this._cache.size === 0) {
      await this.read();
    }
    const runner = composeMroMethod(handlers);
    return runner(this, ...args);
  }
}
