import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { MikroORM } from '@mikro-orm/sqlite';
import {
  ActivityEventDto,
  AgentApplyActionInput,
  AgentExecutionResultDto,
  AgentProposedActionDto,
  AiAgentDto,
  AuthSessionDto,
  AuthStatusDto,
  BootstrapMetadataResponse,
  CRAFT_OS_VERSION,
  DashboardSnapshotResponse,
  DecisionAuditDto,
  DecisionAuditQuery,
  DomainId,
  EngineeringProviderDto,
  FieldAuditLogDto,
  FieldAuditQuery,
  GetViewsResponse,
  HealthSubsystemDto,
  IrCronDto,
  IrModelAccessDto,
  IrModelSummaryDto,
  IrModuleDto,
  IrRuleDto,
  IrSequenceDto,
  LiveFinancialKpiDto,
  MailActivityDto,
  MailMessageDto,
  ModelMetadata,
  NotificationDto,
  OnchangeResponse,
  One2manyCommand,
  OrganizationDto,
  ReadGroupCell,
  ReadGroupRequest,
  ReadGroupResponse,
  RecordDetailResponse,
  RelationOptionDto,
  ResGroupDto,
  ResUserDto,
  StreamEventDto,
  validateRecordPayload,
  WebSaveRequest,
  WebSearchReadRequest,
  WebSearchReadResponse,
  WorkflowDto,
  WorkspaceDto,
} from '@craft/contract';
import {
  AccessDeniedError,
  type ActivityLogInput,
  type AddonModule,
  CraftEnv,
  CraftModelRegistry,
  resolveAddonLoadOrder,
  ValidationError,
} from '@craft/orm-engine';
import {
  type ActivityEventRecord,
  ActivityEventSchema,
  addonBase,
  type DecisionAuditRecord,
  DecisionAuditSchema,
  hashPassword,
  IrAuditLogLineSchema,
  IrAuditLogSchema,
  IrCronSchema,
  IrModelAccessSchema,
  IrModelSchema,
  IrModuleSchema,
  IrRuleSchema,
  IrSequenceSchema,
  type MailActivityRecord,
  MailActivitySchema,
  type MailMessageRecord,
  MailMessageSchema,
  MailTrackingValueSchema,
  NotificationSchema,
  OrganizationSchema,
  ResGroupSchema,
  ResUserSchema,
  type WorkspaceRecord,
  WorkspaceSchema,
} from '@craft/addon-base';
import { addonOrganization } from '@craft/addon-organization';
import { addonFinance } from '@craft/addon-finance';
import { addonWorkflow } from '@craft/addon-workflow';
import { addonIntelligence } from '@craft/addon-intelligence';
import {
  addonEngineering,
  EngineeringProviderSchema,
} from '@craft/addon-engineering';
import { addonOperations, OperationalItemSchema } from '@craft/addon-operations';
import { createMikroOrmConfig } from '../mikro-orm.config';
import {
  evaluateOperationalAction,
  inferDomainForDepartment,
} from '../services/corpusRuntimeGate';
import { runLiveGeminiAgent } from '../services/geminiAgentRunner';
import {
  AuthError,
  AuthSessionService,
  parseJsonList,
  toResUserDto,
} from '../services/authSessionService';
import {
  checkModelAcl,
  getApplicableRules,
  getEffectiveModelPermissions,
  recordPassesRules,
} from './SecurityEngine';
import {
  extractRecordName,
  hydrateChatterMessages,
  hydrateMany2manyFields,
  recordFieldAuditAndChatter,
  syncIrCatalog,
} from './OrmEngine';

export { AccessDeniedError, AuthError };

const ALLOWED_AGENT_TARGET_MODELS = new Set([
  'finance.invoice',
  'workflow.pipeline',
  'organization.unit',
  'resources.asset',
  'relationships.account',
  'communication.thread',
  'integrations.connector',
  'engineering.job',
]);

export const DEFAULT_ADDONS: AddonModule[] = [
  addonEngineering,
  addonIntelligence,
  addonWorkflow,
  addonFinance,
  addonOrganization,
  addonOperations,
  addonBase,
];

export class CorpusGateBlockedError extends Error {
  constructor(
    message: string,
    public readonly auditRecord: DecisionAuditDto,
  ) {
    super(message);
    this.name = 'CorpusGateBlockedError';
  }
}

function parseJsonStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function parseSparkline(raw: string): number[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      : [];
  } catch {
    return [];
  }
}

function toDecisionAuditDto(row: DecisionAuditRecord): DecisionAuditDto {
  return {
    id: row.id,
    timestamp: row.timestamp,
    actor: row.actor,
    sourceType: row.sourceType,
    domainId: row.domainId,
    actionTitle: row.actionTitle,
    corpusCitations: parseJsonStringArray(row.citationsJson),
    ontologyNodes: parseJsonStringArray(row.ontologyNodesJson),
    matrixScore: row.matrixScore,
    grade: row.grade,
    verdict: row.verdict,
    rationale: row.rationale,
    aiModel: row.aiModel ?? undefined,
  };
}

export class AddonKernel {
  private readonly orderedAddons: AddonModule[];
  private readonly addonMap = new Map<string, AddonModule>();
  private readonly registry = new CraftModelRegistry();
  private readonly navToModel = new Map<string, string>();
  private readonly authService = new AuthSessionService();
  private readonly eventBus = new EventEmitter();
  private orm: MikroORM | null = null;

  constructor(addons: AddonModule[] = DEFAULT_ADDONS) {
    this.eventBus.setMaxListeners(100);
    this.orderedAddons = resolveAddonLoadOrder(addons);

    this.registry.configureSystemSchemas({
      irModelAccess: IrModelAccessSchema,
      irRule: IrRuleSchema,
      irSequence: IrSequenceSchema,
      irAuditLog: IrAuditLogSchema,
      irAuditLogLine: IrAuditLogLineSchema,
      mailMessage: MailMessageSchema,
      mailTrackingValue: MailTrackingValueSchema,
    });

    for (const addon of this.orderedAddons) {
      this.addonMap.set(addon.manifest.name, addon);

      for (const entry of addon.models) {
        this.registry.registerAddonModel(entry, addon.manifest.name);
        const navSource = 'kind' in entry ? entry : entry.definition ?? entry.metadata;
        if (navSource && !this.navToModel.has(navSource.navId)) {
          this.navToModel.set(navSource.navId, navSource.model);
        }
      }

      for (const ext of addon.extensions ?? []) {
        this.registry.registerExtension(ext);
      }
    }

    this.registry.setupModels();
  }

  private boundEnv(env: CraftEnv, em = this.getEm()): CraftEnv {
    return env.withEngine(em, this.registry);
  }

  private entityFor(model: string) {
    const binding = this.registry.get(model);
    if (!binding) {
      throw new Error(`Unknown model: ${model}`);
    }
    return binding.entity;
  }

  subscribeEvents(
    companyId: string,
    listener: (event: StreamEventDto) => void,
  ): () => void {
    const handler = (ev: StreamEventDto) => {
      if (ev.companyId === companyId) {
        listener(ev);
      }
    };
    this.eventBus.on('craft:event', handler);
    return () => {
      this.eventBus.off('craft:event', handler);
    };
  }

  private emitEvent(event: StreamEventDto): void {
    this.eventBus.emit('craft:event', event);
  }

  async boot(dbName?: string): Promise<void> {
    if (this.orm) return;

    const addonEntities = this.orderedAddons.flatMap((a) => a.entities ?? []);
    const allEntities = this.registry.getAllEntities(addonEntities);
    const config = createMikroOrmConfig({ entities: allEntities, dbName });
    this.orm = await MikroORM.init(config);
    await this.orm.schema.update();
    await this.seedAll();
    await syncIrCatalog(this.getEm(), this.orderedAddons, this.registry);
  }

  async close(): Promise<void> {
    if (this.orm) {
      await this.orm.close(true);
      this.orm = null;
    }
  }

  private getEm() {
    if (!this.orm) {
      throw new Error('AddonKernel has not been booted.');
    }
    return this.orm.em.fork();
  }

  private async seedAll(): Promise<void> {
    for (const addon of this.orderedAddons) {
      const em = this.getEm();
      const env = CraftEnv.system().withEngine(em, this.registry);
      await addon.seed(em, env);
    }
  }

  async resetDatabase(): Promise<void> {
    if (!this.orm) throw new Error('AddonKernel has not been booted.');
    await this.orm.schema.drop();
    await this.orm.schema.create();
    await this.seedAll();
    await syncIrCatalog(this.getEm(), this.orderedAddons, this.registry);
  }

  // -------------------- Authentication & Session Resolution --------------------

  async getAuthStatus(
    bearerToken?: string,
    requestedCompanyId?: string,
  ): Promise<AuthStatusDto> {
    return this.authService.getStatus(this.getEm(), bearerToken, requestedCompanyId);
  }

  async claimInitialAdmin(input: {
    login: string;
    name: string;
    password: string;
    companyId?: string;
  }): Promise<AuthSessionDto> {
    return this.authService.claimInitialAdmin(this.getEm(), input);
  }

  async login(input: {
    login: string;
    password: string;
    companyId?: string;
  }): Promise<AuthSessionDto> {
    return this.authService.loginWithPassword(this.getEm(), input);
  }

  async demoLogin(input: {
    login?: string;
    companyId?: string;
  }): Promise<AuthSessionDto> {
    return this.authService.demoLogin(this.getEm(), input);
  }

  logout(authHeaderOrToken?: string): void {
    this.authService.logout(authHeaderOrToken);
  }

  async authenticateRequest(
    authHeaderOrToken: string,
    requestedCompanyId?: string,
  ): Promise<CraftEnv> {
    const { env } = await this.authService.authenticateBearer(
      this.getEm(),
      authHeaderOrToken,
      requestedCompanyId,
    );
    return env;
  }

  // -------------------- Metadata & Views --------------------

  getBootstrapMetadata(env?: CraftEnv): BootstrapMetadataResponse {
    const models: Record<string, ModelMetadata> = {};
    for (const [key, entry] of this.registry.entries()) {
      models[key] = entry.metadata;
    }

    const navigation = [
      ...this.orderedAddons.flatMap((a) => a.navigation),
    ].sort((a, b) => a.order - b.order);

    return {
      version: CRAFT_OS_VERSION,
      addons: this.orderedAddons.map((a) => a.manifest),
      loadOrder: this.orderedAddons.map((a) => a.manifest.name),
      navigation,
      models,
      navToModel: Object.fromEntries(this.navToModel.entries()),
    };
  }

  getModelMetadata(model: string): ModelMetadata | null {
    return this.registry.get(model)?.metadata ?? null;
  }

  private async resolveRelationOptions(
    env: CraftEnv,
    metadata: ModelMetadata,
  ): Promise<Record<string, RelationOptionDto[]>> {
    const em = this.getEm();
    const relations: Record<string, RelationOptionDto[]> = {};

    for (const field of metadata.fields) {
      if (field.type !== 'many2one' && field.type !== 'many2many') continue;

      if (field.relation) {
        const targetBinding = this.registry.get(field.relation);
        if (!targetBinding) continue;

        const filter = targetBinding.filter ? { ...targetBinding.filter } : {};
        const rows = await em.find(targetBinding.entity, filter);
        const scoped = rows
          .map((r) => ({ ...(r as Record<string, unknown>) }))
          .filter((r) =>
            targetBinding.companyScoped && r.companyId
              ? String(r.companyId) === env.companyId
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

  async getViews(env: CraftEnv, model: string): Promise<GetViewsResponse> {
    const binding = this.registry.get(model);
    if (!binding) throw new Error(`Unknown model: ${model}`);
    const em = this.getEm();
    const permissions = await getEffectiveModelPermissions(em, env, model);
    const relations = await this.resolveRelationOptions(env, binding.metadata);

    return {
      model,
      metadata: binding.metadata,
      permissions,
      relations,
      extensions: binding.extensions,
    };
  }

  // -------------------- Logging & Decision Audits --------------------

  async logActivity(input: ActivityLogInput): Promise<void> {
    const em = this.getEm();
    const companyId = input.companyId ?? 'rocksoul-dx';
    const record: ActivityEventRecord = {
      id: `act-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title,
      detail: input.detail,
      timestamp: 'Just now',
      category: input.category,
      accent: input.accent,
      iconType: input.iconType,
      createdAt: Date.now(),
      companyId,
    };
    em.persist(em.create(ActivityEventSchema, record));
    await em.flush();

    this.emitEvent({
      type: 'activity',
      timestamp: new Date().toISOString(),
      companyId,
      activity: {
        id: record.id,
        title: record.title,
        detail: record.detail,
        timestamp: record.timestamp,
        category: record.category,
        accent: record.accent,
        iconType: record.iconType,
      },
    });
  }

  async recordDecisionAudit(input: {
    actor: string;
    sourceType: DecisionAuditRecord['sourceType'];
    domainId: string;
    actionTitle: string;
    citations: string[];
    ontologyNodes: string[];
    matrixScore: number;
    grade: DecisionAuditRecord['grade'];
    verdict: DecisionAuditRecord['verdict'];
    rationale: string;
    aiModel?: string;
    companyId?: string;
  }): Promise<DecisionAuditDto> {
    const em = this.getEm();
    const now = Date.now();
    const record: DecisionAuditRecord = {
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: new Date(now).toISOString(),
      actor: input.actor,
      sourceType: input.sourceType,
      domainId: input.domainId,
      actionTitle: input.actionTitle,
      citationsJson: JSON.stringify(input.citations),
      ontologyNodesJson: JSON.stringify(input.ontologyNodes),
      matrixScore: input.matrixScore,
      grade: input.grade,
      verdict: input.verdict,
      rationale: input.rationale,
      aiModel: input.aiModel,
      createdAt: now,
      companyId: input.companyId ?? 'rocksoul-dx',
    };
    em.persist(em.create(DecisionAuditSchema, record));
    await em.flush();
    return toDecisionAuditDto(record);
  }

  async listDecisionAudits(
    query: Partial<DecisionAuditQuery> = {},
  ): Promise<DecisionAuditDto[]> {
    const em = this.getEm();
    const rows = await em.find(
      DecisionAuditSchema,
      {},
      { orderBy: { createdAt: 'DESC' } },
    );
    const q = (query.q ?? '').trim().toLowerCase();
    return rows
      .map(toDecisionAuditDto)
      .filter((item) => {
        if (query.source && query.source !== 'all' && item.sourceType !== query.source) {
          return false;
        }
        if (query.verdict && query.verdict !== 'all' && item.verdict !== query.verdict) {
          return false;
        }
        if (q) {
          const hay = [
            item.actor,
            item.actionTitle,
            item.domainId,
            item.rationale,
            ...item.corpusCitations,
            ...item.ontologyNodes,
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
  }

  async listFieldAudits(
    env: CraftEnv,
    query: Partial<FieldAuditQuery> = {},
  ): Promise<FieldAuditLogDto[]> {
    const em = this.getEm();
    const logs = await em.find(
      IrAuditLogSchema,
      {},
      { orderBy: { createdAt: 'DESC' }, limit: 250 },
    );

    const visibleLogs = logs.filter((l) =>
      env.isAdmin() ? true : l.companyId === env.companyId,
    );

    if (visibleLogs.length === 0) return [];
    const lines = await em.find(IrAuditLogLineSchema, {
      logId: { $in: visibleLogs.map((l) => l.id) },
    });

    const linesByLog = new Map<string, FieldAuditLogDto['lines']>();
    for (const line of lines) {
      const arr = linesByLog.get(line.logId) ?? [];
      arr.push({
        id: line.id,
        fieldName: line.fieldName,
        fieldLabel: line.fieldLabel,
        fieldType: line.fieldType,
        oldValue: line.oldValue,
        newValue: line.newValue,
      });
      linesByLog.set(line.logId, arr);
    }

    const q = (query.q ?? '').trim().toLowerCase();
    return visibleLogs
      .map((l): FieldAuditLogDto => ({
        id: l.id,
        timestamp: l.timestamp,
        model: l.model,
        resId: l.resId,
        recordName: l.recordName,
        method: l.method,
        userId: l.userId,
        userName: l.userName,
        companyId: l.companyId,
        lines: linesByLog.get(l.id) ?? [],
      }))
      .filter((item) => {
        if (query.model && query.model !== 'all' && item.model !== query.model) {
          return false;
        }
        if (query.method && query.method !== 'all' && item.method !== query.method) {
          return false;
        }
        if (q) {
          const hay = [
            item.model,
            item.recordName,
            item.userName,
            ...item.lines.flatMap((ln) => [
              ln.fieldName,
              ln.fieldLabel,
              ln.oldValue,
              ln.newValue,
            ]),
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
  }

  // -------------------- Odoo-Parity ORM Verbs --------------------

  async listRecords(
    model: string,
    env: CraftEnv = CraftEnv.system(),
  ): Promise<Record<string, unknown>[]> {
    const res = await this.webSearchRead(env, model, {});
    return res.records;
  }

  async webSearchRead(
    env: CraftEnv,
    model: string,
    req: WebSearchReadRequest,
  ): Promise<WebSearchReadResponse> {
    return this.boundEnv(env).model(model).webSearchRead(req);
  }

  async readRecord(
    env: CraftEnv,
    model: string,
    id: string,
  ): Promise<RecordDetailResponse | null> {
    const binding = this.registry.get(model);
    if (!binding) throw new Error(`Unknown model: ${model}`);
    const em = this.getEm();

    await checkModelAcl(em, env, model, 'read');
    const rules = await getApplicableRules(em, env, model, 'read');

    const row = await em.findOne(binding.entity, {
      id,
      ...(binding.filter ?? {}),
    });
    if (!row) return null;

    const recordObj = hydrateMany2manyFields(binding.metadata.fields, {
      ...(row as Record<string, unknown>),
    });
    if (!recordPassesRules(recordObj, rules, env, binding.companyScoped)) {
      throw new AccessDeniedError(`Access denied by record rule for ${model} (${id}).`);
    }

    const one2many: Record<string, Record<string, unknown>[]> = {};
    for (const field of binding.metadata.fields) {
      if (field.type === 'one2many' && field.relation && field.inverseName) {
        const childBinding = this.registry.get(field.relation);
        if (childBinding) {
          const childRows = await em.find(childBinding.entity, {
            [field.inverseName]: id,
          });
          one2many[field.name] = childRows.map((c) => ({ ...(c as Record<string, unknown>) }));
        }
      }
    }

    const relations = await this.resolveRelationOptions(env, binding.metadata);
    const permissions = await getEffectiveModelPermissions(em, env, model);

    const messages = await hydrateChatterMessages(em, model, id);
    const actRows = await em.find(
      MailActivitySchema,
      { model, resId: id },
      { orderBy: { dueDate: 'ASC' } },
    );
    const activities: MailActivityDto[] = actRows.map((a) => ({
      id: a.id,
      model: a.model,
      resId: a.resId,
      activityType: a.activityType,
      summary: a.summary,
      note: a.note,
      dueDate: a.dueDate,
      assignedUserName: a.assignedUserName,
      state: a.state,
      createdAt: a.createdAt,
    }));

    const fieldAudits = await this.listFieldAudits(env, { q: '' });
    const recordFieldAudits = fieldAudits.filter(
      (f) => f.model === model && f.resId === id,
    );

    return {
      model,
      record: recordObj,
      one2many,
      relations,
      permissions,
      chatter: {
        messages,
        activities,
        fieldAudits: recordFieldAudits,
      },
    };
  }

  async createRecord(
    model: string,
    rawInput: Record<string, unknown>,
    env: CraftEnv = CraftEnv.system(),
  ): Promise<{ record?: Record<string, unknown>; errors?: Record<string, string> }> {
    return this.webSave(env, model, { id: null, values: rawInput });
  }

  async webSave(
    env: CraftEnv,
    model: string,
    input: WebSaveRequest,
  ): Promise<{
    record?: Record<string, unknown>;
    one2many?: Record<string, Record<string, unknown>[]>;
    errors?: Record<string, string>;
  }> {
    const binding = this.registry.get(model);
    if (!binding) throw new Error(`Unknown model: ${model}`);
    const em = this.getEm();
    const bound = this.boundEnv(env, em).model(model);
    const isCreate = !input.id;

    let savedRs;
    let savedRecordObj: Record<string, unknown>;
    let recordId: string;
    let one2manyResult: Record<string, Record<string, unknown>[]> = {};

    const beforePersist = async ({
      candidate,
      isCreate: creating,
    }: {
      candidate: Record<string, unknown>;
      isCreate: boolean;
    }) => {
      if (model === 'finance.invoice' && candidate.customerId) {
        const account = await em.findOne(OperationalItemSchema, {
          id: String(candidate.customerId),
          domain: 'relationships',
        });
        if (account && (!input.values.counterparty || input.values.customerId)) {
          candidate.counterparty = account.title;
        }
      }

      if (model === 'finance.invoice') {
        const amount = Number(candidate.amount ?? 0);
        const code = String(candidate.code ?? 'LEDGER');
        const counterparty = String(candidate.counterparty ?? 'Counterparty');
        const gate = evaluateOperationalAction({
          sourceType: 'finance',
          actor: String(candidate.owner ?? env.userName),
          actionTitle: `${creating ? 'Create' : 'Update'} Ledger Entry ${code} (${counterparty} · $${amount})`,
          domainId: 'finance',
          amount,
        });
        const audit = await this.recordDecisionAudit({
          actor: String(candidate.owner ?? env.userName),
          sourceType: 'finance',
          domainId: gate.domainId,
          actionTitle: `${creating ? 'Create' : 'Update'} Ledger Entry ${code} (${counterparty})`,
          citations: gate.citations,
          ontologyNodes: gate.ontologyNodes,
          matrixScore: gate.score,
          grade: gate.grade,
          verdict: gate.verdict,
          rationale:
            gate.blockedReason ??
            `Financial OS entry verified (${gate.score}/100, Grade ${gate.grade}).`,
          companyId: env.companyId,
        });
        if (gate.verdict === 'BLOCKED') {
          throw new CorpusGateBlockedError(
            gate.blockedReason ?? 'Ledger entry blocked by Divine Corpus Matrix gate.',
            audit,
          );
        }
      }
    };

    try {
      if (isCreate) {
        savedRs = await bound.create(input.values, {
          one2many: input.one2many,
          beforePersist,
        });
        recordId = savedRs.ids[0];
        savedRecordObj = savedRs.records[0];
        one2manyResult = savedRs.getOne2many(recordId);
      } else {
        const existing = await em.findOne(binding.entity, {
          id: input.id!,
          ...(binding.filter ?? {}),
        });
        if (!existing) {
          return { errors: { _form: `Record "${input.id}" was not found.` } };
        }
        const rs = bound.browse([input.id!]);
        await rs.write(input.values, {
          one2many: input.one2many,
          beforePersist,
        });
        recordId = input.id!;
        const [reloaded] = await rs.read();
        savedRecordObj = reloaded ?? {};
        one2manyResult = rs.getOne2many(recordId);
      }
    } catch (err) {
      if (err instanceof ValidationError) {
        return {
          errors:
            Object.keys(err.errors).length > 0
              ? err.errors
              : { _form: err.message },
        };
      }
      throw err;
    }

    const recordName = extractRecordName(binding.metadata, savedRecordObj);
    await this.logActivity({
      title: `${binding.metadata.singularTitle}: ${recordName}`,
      detail: `${isCreate ? 'Created' : 'Updated'} via ${binding.addonName} (${model})`,
      category:
        binding.metadata.navId === 'intelligence'
          ? 'agent'
          : binding.metadata.navId === 'observability' ||
            binding.metadata.navId === 'resources'
          ? 'system'
          : 'business',
      accent:
        binding.metadata.accent === 'lime'
          ? 'lime'
          : binding.metadata.accent === 'cyan'
          ? 'cyan'
          : binding.metadata.accent === 'magenta'
          ? 'magenta'
          : 'amber',
      iconType:
        binding.metadata.navId === 'intelligence'
          ? 'agent'
          : binding.metadata.navId === 'finance'
          ? 'finance'
          : binding.metadata.navId === 'workflow'
          ? 'workflow'
          : 'system',
      companyId: env.companyId,
    });

    this.emitEvent({
      type: 'record_mutated',
      timestamp: new Date().toISOString(),
      companyId: env.companyId,
      model,
      recordId,
    });

    return { record: savedRecordObj, one2many: one2manyResult };
  }

  async onchange(
    env: CraftEnv,
    model: string,
    input: {
      id?: string | null;
      values: Record<string, unknown>;
      one2many?: Record<string, One2manyCommand[]>;
      changedField?: string;
    },
  ): Promise<OnchangeResponse> {
    return this.boundEnv(env)
      .model(model)
      .browse(input.id ? [input.id] : [])
      .onchange(input);
  }

  async readGroup(
    env: CraftEnv,
    model: string,
    req: ReadGroupRequest,
  ): Promise<ReadGroupResponse> {
    return this.boundEnv(env).model(model).readGroup(req);
  }

  async unlinkOrArchive(
    env: CraftEnv,
    model: string,
    ids: string[],
    mode: 'archive' | 'unlink',
  ): Promise<{ processedIds: string[] }> {
    const processedIds = await this.boundEnv(env).model(model).browse(ids).unlink(mode);
    return { processedIds };
  }

  async postChatterMessage(
    env: CraftEnv,
    model: string,
    resId: string,
    body: string,
    messageType: 'comment' | 'notification' = 'comment',
  ): Promise<MailMessageDto> {
    const binding = this.registry.get(model);
    if (!binding) throw new Error(`Unknown model: ${model}`);
    const em = this.getEm();
    await checkModelAcl(em, env, model, 'read');

    const now = Date.now();
    const record: MailMessageRecord = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      model,
      resId,
      authorId: env.uid,
      authorName: env.userName,
      messageType,
      subtype: messageType === 'comment' ? 'Internal Note' : 'Notification',
      body: body.trim(),
      companyId: env.companyId,
      createdAt: new Date(now).toISOString(),
      createdAtMs: now,
    };
    em.persist(em.create(MailMessageSchema, record));
    await em.flush();

    return {
      id: record.id,
      model: record.model,
      resId: record.resId,
      authorId: record.authorId,
      authorName: record.authorName,
      messageType: record.messageType,
      subtype: record.subtype,
      body: record.body,
      createdAt: record.createdAt,
      trackingValues: [],
    };
  }

  async scheduleActivity(
    env: CraftEnv,
    model: string,
    resId: string,
    input: {
      activityType: string;
      summary: string;
      note: string;
      dueDate: string;
      assignedUserName: string;
    },
  ): Promise<MailActivityDto> {
    const binding = this.registry.get(model);
    if (!binding) throw new Error(`Unknown model: ${model}`);
    const em = this.getEm();
    await checkModelAcl(em, env, model, 'write');

    const record: MailActivityRecord = {
      id: `mact-${crypto.randomUUID().slice(0, 8)}`,
      model,
      resId,
      activityType: input.activityType,
      summary: input.summary,
      note: input.note,
      dueDate: input.dueDate,
      assignedUserName: input.assignedUserName,
      state: 'planned',
      companyId: env.companyId,
      createdAt: new Date().toISOString(),
    };
    em.persist(em.create(MailActivitySchema, record));
    await em.flush();
    return {
      id: record.id,
      model: record.model,
      resId: record.resId,
      activityType: record.activityType,
      summary: record.summary,
      note: record.note,
      dueDate: record.dueDate,
      assignedUserName: record.assignedUserName,
      state: record.state,
      createdAt: record.createdAt,
    };
  }

  async executeModelAction(
    model: string,
    actionName: string,
    recordId?: string,
    payload: Record<string, unknown> = {},
    env: CraftEnv = CraftEnv.system(),
  ): Promise<Record<string, unknown> | null> {
    const binding = this.registry.get(model);
    if (!binding) throw new Error(`Unknown model: ${model}`);

    const allowedAction = binding.metadata.actions.find(
      (a) => a.name === actionName,
    );
    if (!allowedAction) {
      throw new Error(`Action "${actionName}" is not declared on model "${model}".`);
    }

    const em = this.getEm();
    await checkModelAcl(em, env, model, 'write');

    // Runtime Divine Corpus gate for Finance, Workflow, and Agent mutations
    const gatedModels: Record<
      string,
      { sourceType: 'finance' | 'workflow' | 'agent'; domainId: DomainId }
    > = {
      'finance.invoice': { sourceType: 'finance', domainId: 'finance' },
      'workflow.pipeline': { sourceType: 'workflow', domainId: 'operations' },
      'intelligence.agent': { sourceType: 'agent', domainId: 'intelligence' },
    };

    const gateSpec = gatedModels[model];
    if (gateSpec) {
      const directiveText =
        typeof payload.task === 'string' ? payload.task : undefined;
      const gate = evaluateOperationalAction({
        sourceType: gateSpec.sourceType,
        actor: env.userName,
        actionTitle: `Execute ${actionName} on ${model}${recordId ? ` (${recordId})` : ''}`,
        domainId: gateSpec.domainId,
        directiveText,
      });

      const audit = await this.recordDecisionAudit({
        actor:
          gateSpec.sourceType === 'finance'
            ? 'Finance Agent'
            : gateSpec.sourceType === 'workflow'
            ? 'Workflow Engine'
            : 'Intelligence Agent',
        sourceType: gateSpec.sourceType,
        domainId: gate.domainId,
        actionTitle: `${allowedAction.label}: ${recordId ?? model}${
          directiveText ? ` — ${directiveText.slice(0, 80)}` : ''
        }`,
        citations: gate.citations,
        ontologyNodes: gate.ontologyNodes,
        matrixScore: gate.score,
        grade: gate.grade,
        verdict: gate.verdict,
        rationale:
          gate.blockedReason ??
          `Runtime Corpus Gate approved ${actionName} (${gate.score}/100, Grade ${gate.grade}).`,
        companyId: env.companyId,
      });

      if (gate.verdict === 'BLOCKED') {
        throw new CorpusGateBlockedError(
          gate.blockedReason ?? 'Action blocked by Divine Corpus Matrix gate.',
          audit,
        );
      }
    }

    let updated: Record<string, unknown> | null = null;
    const hasMroMethod = binding.methods.has(actionName);
    const addon = this.addonMap.get(binding.metadata.addonName);

    if (hasMroMethod) {
      const callEnv = this.boundEnv(env, em).withContext({
        logActivity: (input: ActivityLogInput) =>
          this.logActivity({ ...input, companyId: input.companyId ?? env.companyId }),
      });
      const rs = callEnv.model(model).browse(recordId ? [recordId] : []);
      const res = await rs.call(actionName, payload);
      updated = (res && typeof res === 'object' ? (res as Record<string, unknown>) : null);
    } else if (addon?.executeAction) {
      let beforeSnapshot: Record<string, unknown> | null = null;
      if (recordId) {
        const existing = await em.findOne(binding.entity, { id: recordId });
        if (existing) {
          beforeSnapshot = { ...(existing as Record<string, unknown>) };
        }
      }
      updated = await addon.executeAction({
        em,
        env,
        model,
        actionName,
        recordId,
        payload,
        logActivity: (input: ActivityLogInput) =>
          this.logActivity({ ...input, companyId: input.companyId ?? env.companyId }),
      });
      if (updated && recordId) {
        const recordName = extractRecordName(binding.metadata, updated);
        await recordFieldAuditAndChatter(em, {
          env,
          binding,
          resId: recordId,
          recordName,
          method: 'action',
          before: beforeSnapshot,
          after: updated,
          subtype: allowedAction.label,
          note: `Executed declarative action "${allowedAction.label}".`,
        });
      }
    }

    this.emitEvent({
      type: 'record_mutated',
      timestamp: new Date().toISOString(),
      companyId: env.companyId,
      model,
      recordId,
    });

    return updated;
  }

  async executeLiveAgentTask(
    agentId: string,
    objective: string,
    domainId?: DomainId,
    env: CraftEnv = CraftEnv.system(),
  ): Promise<AgentExecutionResultDto> {
    const em = this.getEm();
    await checkModelAcl(em, env, 'intelligence.agent', 'write');

    const agentRow = (await em.findOne(this.entityFor('intelligence.agent'), { id: agentId })) as any;
    if (!agentRow) {
      throw new Error(`Unknown agent: ${agentId}`);
    }

    const targetDomain = domainId ?? inferDomainForDepartment(agentRow.department);

    const preGate = evaluateOperationalAction({
      sourceType: 'agent',
      actor: agentRow.name,
      actionTitle: `AI Agent Directive: ${objective.slice(0, 90)}`,
      domainId: targetDomain,
      directiveText: objective,
    });
    if (preGate.verdict === 'BLOCKED') {
      const blockedAudit = await this.recordDecisionAudit({
        actor: agentRow.name,
        sourceType: 'agent',
        domainId: preGate.domainId,
        actionTitle: `Blocked Directive: ${objective.slice(0, 90)}`,
        citations: preGate.citations,
        ontologyNodes: preGate.ontologyNodes,
        matrixScore: preGate.score,
        grade: preGate.grade,
        verdict: 'BLOCKED',
        rationale:
          preGate.blockedReason ??
          'Directive blocked by Divine Corpus pre-execution guardrail.',
        companyId: env.companyId,
      });
      throw new CorpusGateBlockedError(
        preGate.blockedReason ?? 'Directive blocked by Divine Corpus Matrix gate.',
        blockedAudit,
      );
    }

    const snapshot = await this.getDashboardSnapshot(env);
    const [invoices, orgUnits, opsItems] = await Promise.all([
      em.find(this.entityFor('finance.invoice'), { companyId: env.companyId, active: true }, { limit: 6 }) as Promise<any[]>,
      em.find(this.entityFor('organization.unit'), { companyId: env.companyId, active: true }, { limit: 6 }) as Promise<any[]>,
      em.find(OperationalItemSchema, { companyId: env.companyId, active: true }, { limit: 8 }),
    ]);

    const recordContext = [
      ...invoices.map((i) => `finance.invoice id=${i.id}: ${i.code} (${i.counterparty}, $${i.amount}, status=${i.status})`),
      ...orgUnits.map((u) => `organization.unit id=${u.id}: ${u.name} (${u.department}, status=${u.status})`),
      ...opsItems.map((o) => `${o.domain === 'resources' ? 'resources.asset' : o.domain === 'relationships' ? 'relationships.account' : o.domain === 'communication' ? 'communication.thread' : 'integrations.connector'} id=${o.id}: ${o.title} (${o.status})`),
    ].join('\n');

    const agentDto: AiAgentDto = {
      id: agentRow.id,
      name: agentRow.name,
      status: agentRow.status,
      department: agentRow.department,
      role: agentRow.role,
      accent: agentRow.accent,
      isLead: agentRow.isLead,
      sparkline: parseSparkline(agentRow.sparklineJson),
      tasksCompleted: agentRow.tasksCompleted,
      currentTask: agentRow.currentTask,
    };

    const brief = await runLiveGeminiAgent({
      agent: agentDto,
      objective,
      domainId: targetDomain,
      liveKpis: snapshot.liveKpis,
      workflows: snapshot.workflows,
      recordContext,
    });

    const postGate = evaluateOperationalAction({
      sourceType: 'agent',
      actor: agentRow.name,
      actionTitle: `Live AI Execution: ${objective.slice(0, 90)}`,
      domainId: brief.domainId,
      customCitations: brief.citedVerseIds,
      customOntologyNodes: brief.ontologyNodes,
    });

    const proposedActions: AgentProposedActionDto[] = brief.proposedActions
      .filter((prop) => ALLOWED_AGENT_TARGET_MODELS.has(prop.model) && this.registry.has(prop.model))
      .map((prop, idx) => {
        const targetBinding = this.registry.get(prop.model)!;
        const propDomain: DomainId =
          prop.model === 'finance.invoice'
            ? 'finance'
            : prop.model === 'workflow.pipeline'
            ? 'operations'
            : prop.model === 'relationships.account'
            ? 'relationships'
            : brief.domainId;

        const invalidAction =
          prop.operation === 'action' &&
          (!prop.actionName || !targetBinding.metadata.actions.some((a) => a.name === prop.actionName));

        const propGate = evaluateOperationalAction({
          sourceType: prop.model === 'finance.invoice' ? 'finance' : 'agent',
          actor: agentRow.name,
          actionTitle: prop.title,
          domainId: propDomain,
          amount:
            prop.model === 'finance.invoice' && prop.values && prop.values.amount !== undefined
              ? Number(prop.values.amount)
              : undefined,
          directiveText: `${prop.title} ${prop.rationale} ${prop.chatterBody ?? ''} ${JSON.stringify(prop.values ?? {})}`,
          customCitations: brief.citedVerseIds,
          customOntologyNodes: brief.ontologyNodes,
        });

        const verdict = invalidAction ? 'BLOCKED' : propGate.verdict;
        const blockedReason = invalidAction
          ? `Action "${prop.actionName ?? ''}" is not declared on model "${prop.model}".`
          : propGate.blockedReason;

        return {
          id: `prop-${crypto.randomUUID().slice(0, 6)}-${idx}`,
          title: prop.title,
          rationale: prop.rationale,
          operation: prop.operation,
          model: prop.model,
          recordId: prop.recordId,
          actionName: prop.actionName,
          values: prop.values,
          chatterBody: prop.chatterBody,
          corpusScore: propGate.score,
          grade: propGate.grade,
          verdict,
          blockedReason,
        };
      });

    const updateEm = this.getEm();
    const persistedAgent = (await updateEm.findOneOrFail(this.entityFor('intelligence.agent'), { id: agentId })) as any;
    persistedAgent.status = 'Working';
    persistedAgent.currentTask = objective.slice(0, 180);
    persistedAgent.tasksCompleted += 1;
    const spark = parseSparkline(persistedAgent.sparklineJson);
    const nextPoint = Math.min(99, Math.round(postGate.score));
    persistedAgent.sparklineJson = JSON.stringify([...spark.slice(1), nextPoint]);
    persistedAgent.writeDate = new Date().toISOString();
    persistedAgent.writeUid = env.uid;
    await updateEm.flush();

    const auditRecord = await this.recordDecisionAudit({
      actor: persistedAgent.name,
      sourceType: 'agent',
      domainId: postGate.domainId,
      actionTitle: `AI Brief: ${objective.slice(0, 96)}`,
      citations: postGate.citations,
      ontologyNodes: postGate.ontologyNodes,
      matrixScore: postGate.score,
      grade: postGate.grade,
      verdict: postGate.verdict,
      rationale: brief.summary,
      aiModel: brief.model,
      companyId: env.companyId,
    });

    await this.logActivity({
      title: `AI Agent: ${persistedAgent.name}`,
      detail: `${objective.slice(0, 72)} · Matrix ${postGate.score}/100 (${postGate.grade})`,
      category: 'agent',
      accent: 'cyan',
      iconType: 'agent',
      companyId: env.companyId,
    });

    this.emitEvent({
      type: 'agent_executed',
      timestamp: new Date().toISOString(),
      companyId: env.companyId,
      model: 'intelligence.agent',
      recordId: agentId,
    });

    return {
      agent: {
        ...agentDto,
        status: persistedAgent.status,
        currentTask: persistedAgent.currentTask,
        tasksCompleted: persistedAgent.tasksCompleted,
        sparkline: parseSparkline(persistedAgent.sparklineJson),
      },
      objective,
      model: brief.model,
      summary: brief.summary,
      actionSteps: brief.actionSteps,
      riskNotes: brief.riskNotes,
      corpusScore: postGate.score,
      grade: postGate.grade,
      verdict: postGate.verdict,
      citedVerseIds: postGate.citations,
      ontologyNodes: postGate.ontologyNodes,
      auditRecord,
      proposedActions,
    };
  }

  async applyAgentProposedAction(
    env: CraftEnv,
    agentId: string,
    input: AgentApplyActionInput,
  ): Promise<{
    agent: AiAgentDto;
    auditRecord: DecisionAuditDto;
    model: string;
    recordId?: string;
    result: Record<string, unknown> | null;
  }> {
    const em = this.getEm();
    await checkModelAcl(em, env, 'intelligence.agent', 'read');

    const agentRow = (await em.findOne(this.entityFor('intelligence.agent'), { id: agentId })) as any;
    if (!agentRow) {
      throw new Error(`Unknown agent: ${agentId}`);
    }

    if (!ALLOWED_AGENT_TARGET_MODELS.has(input.model) || !this.registry.has(input.model)) {
      throw new Error(`Model "${input.model}" is not eligible for agent execution.`);
    }

    const domainId: DomainId =
      input.model === 'finance.invoice'
        ? 'finance'
        : input.model === 'workflow.pipeline'
        ? 'operations'
        : input.model === 'relationships.account'
        ? 'relationships'
        : inferDomainForDepartment(agentRow.department);

    const gate = evaluateOperationalAction({
      sourceType: input.model === 'finance.invoice' ? 'finance' : 'agent',
      actor: agentRow.name,
      actionTitle: `Apply AI Proposal: ${input.title}`,
      domainId,
      amount:
        input.model === 'finance.invoice' &&
        input.values &&
        input.values.amount !== undefined
          ? Number(input.values.amount)
          : undefined,
      directiveText: `${input.title} ${input.chatterBody ?? ''} ${JSON.stringify(input.values ?? {})}`,
    });

    const auditRecord = await this.recordDecisionAudit({
      actor: agentRow.name,
      sourceType: 'agent',
      domainId: gate.domainId,
      actionTitle: `Apply ORM Action: ${input.title}`,
      citations: gate.citations,
      ontologyNodes: gate.ontologyNodes,
      matrixScore: gate.score,
      grade: gate.grade,
      verdict: gate.verdict,
      rationale:
        gate.blockedReason ??
        `Approved & applied ${input.operation} on ${input.model} via Corpus Gate (${gate.score}/100, Grade ${gate.grade}).`,
      companyId: env.companyId,
    });

    if (gate.verdict === 'BLOCKED') {
      throw new CorpusGateBlockedError(
        gate.blockedReason ?? 'Proposed agent action blocked by Divine Corpus Matrix gate.',
        auditRecord,
      );
    }

    let result: Record<string, unknown> | null = null;
    let resolvedRecordId = input.recordId;

    if (input.operation === 'web_save') {
      const saveOutcome = await this.webSave(env, input.model, {
        id: input.recordId ?? null,
        values: input.values ?? {},
      });
      if (saveOutcome.errors) {
        throw new Error(Object.values(saveOutcome.errors).join('; '));
      }
      result = saveOutcome.record ?? null;
      if (result?.id) resolvedRecordId = String(result.id);
    } else if (input.operation === 'action') {
      if (!input.actionName) {
        throw new Error('actionName is required for action proposals.');
      }
      result = await this.executeModelAction(
        input.model,
        input.actionName,
        input.recordId,
        input.values ?? {},
        env,
      );
      if (result?.id) resolvedRecordId = String(result.id);
    } else if (input.operation === 'chatter') {
      if (!input.recordId) {
        throw new Error('recordId is required for chatter proposals.');
      }
      const msg = await this.postChatterMessage(
        env,
        input.model,
        input.recordId,
        input.chatterBody || input.title,
        'comment',
      );
      result = { ...msg };
    }

    const updateEm = this.getEm();
    const persistedAgent = (await updateEm.findOneOrFail(this.entityFor('intelligence.agent'), { id: agentId })) as any;
    persistedAgent.tasksCompleted += 1;
    persistedAgent.currentTask = `Applied: ${input.title.slice(0, 140)}`;
    persistedAgent.writeDate = new Date().toISOString();
    persistedAgent.writeUid = env.uid;
    await updateEm.flush();

    await this.logActivity({
      title: `Applied AI Action: ${persistedAgent.name}`,
      detail: `${input.title} (${input.model}) · Matrix ${gate.score}/100`,
      category: 'agent',
      accent: 'lime',
      iconType: 'agent',
      companyId: env.companyId,
    });

    this.emitEvent({
      type: 'agent_executed',
      timestamp: new Date().toISOString(),
      companyId: env.companyId,
      model: input.model,
      recordId: resolvedRecordId,
    });

    return {
      agent: {
        id: persistedAgent.id,
        name: persistedAgent.name,
        status: persistedAgent.status,
        department: persistedAgent.department,
        role: persistedAgent.role,
        accent: persistedAgent.accent,
        isLead: persistedAgent.isLead,
        sparkline: parseSparkline(persistedAgent.sparklineJson),
        tasksCompleted: persistedAgent.tasksCompleted,
        currentTask: persistedAgent.currentTask,
      },
      auditRecord,
      model: input.model,
      recordId: resolvedRecordId,
      result,
    };
  }

  // -------------------- Administration & ir.* Management --------------------

  private assertAdmin(env: CraftEnv): void {
    if (!env.isAdmin()) {
      throw new AccessDeniedError('Administrator security group (group_admin) is required.');
    }
  }

  async listUsers(env: CraftEnv): Promise<ResUserDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const users = await em.find(ResUserSchema, {});
    return users.map(toResUserDto);
  }

  async listGroups(env: CraftEnv): Promise<ResGroupDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const rows = await em.find(ResGroupSchema, {});
    return rows.map((g) => ({ ...g }));
  }

  async createUser(
    env: CraftEnv,
    input: {
      login: string;
      name: string;
      email: string;
      password?: string;
      companyId: string;
      allowedCompanyIds: string[];
      groupXmlIds: string[];
    },
  ): Promise<ResUserDto> {
    this.assertAdmin(env);
    const em = this.getEm();
    const normalizedLogin = input.login.trim().toLowerCase();
    const existing = await em.findOne(ResUserSchema, { login: normalizedLogin });
    if (existing) {
      throw new Error(`User login "${normalizedLogin}" already exists.`);
    }

    const groups = await em.find(ResGroupSchema, {});
    const groupIds = groups
      .filter((g) => input.groupXmlIds.includes(g.xmlId))
      .map((g) => g.id);

    const nowIso = new Date().toISOString();
    const hasPass = Boolean(input.password && input.password.trim().length >= 8);
    const record = em.create(ResUserSchema, {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      login: normalizedLogin,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash: hasPass ? hashPassword(input.password!.trim()) : '',
      loginEnabled: hasPass,
      companyId: input.companyId,
      allowedCompanyIdsJson: JSON.stringify(input.allowedCompanyIds),
      groupIdsJson: JSON.stringify(groupIds),
      groupXmlIdsJson: JSON.stringify(input.groupXmlIds),
      active: true,
      createDate: nowIso,
      writeDate: nowIso,
    });
    em.persist(record);
    await em.flush();
    return toResUserDto(record);
  }

  async updateUser(
    env: CraftEnv,
    input: {
      id: string;
      name?: string;
      companyId?: string;
      allowedCompanyIds?: string[];
      groupXmlIds?: string[];
      active?: boolean;
      password?: string;
    },
  ): Promise<ResUserDto> {
    this.assertAdmin(env);
    const em = this.getEm();
    const user = await em.findOne(ResUserSchema, { id: input.id });
    if (!user) throw new Error(`Unknown user: ${input.id}`);

    if (input.name !== undefined) user.name = input.name.trim();
    if (input.companyId !== undefined) user.companyId = input.companyId;
    if (input.allowedCompanyIds !== undefined) {
      user.allowedCompanyIdsJson = JSON.stringify(input.allowedCompanyIds);
    }
    if (input.groupXmlIds !== undefined) {
      const groups = await em.find(ResGroupSchema, {});
      const gIds = groups
        .filter((g) => input.groupXmlIds!.includes(g.xmlId))
        .map((g) => g.id);
      user.groupXmlIdsJson = JSON.stringify(input.groupXmlIds);
      user.groupIdsJson = JSON.stringify(gIds);
    }
    if (input.active !== undefined) user.active = input.active;
    if (input.password && input.password.trim().length >= 8) {
      user.passwordHash = hashPassword(input.password.trim());
      user.loginEnabled = true;
    }
    user.writeDate = new Date().toISOString();
    await em.flush();
    return toResUserDto(user);
  }

  async listAccessControls(env: CraftEnv): Promise<IrModelAccessDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const rows = await em.find(IrModelAccessSchema, {});
    return rows.map((r) => ({ ...r }));
  }

  async updateAccessControl(
    env: CraftEnv,
    input: {
      id: string;
      permRead: boolean;
      permWrite: boolean;
      permCreate: boolean;
      permUnlink: boolean;
    },
  ): Promise<IrModelAccessDto> {
    this.assertAdmin(env);
    const em = this.getEm();
    const acl = await em.findOne(IrModelAccessSchema, { id: input.id });
    if (!acl) throw new Error(`Unknown ACL rule: ${input.id}`);
    acl.permRead = input.permRead;
    acl.permWrite = input.permWrite;
    acl.permCreate = input.permCreate;
    acl.permUnlink = input.permUnlink;
    await em.flush();
    return { ...acl };
  }

  async listRules(env: CraftEnv): Promise<IrRuleDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const rows = await em.find(IrRuleSchema, {});
    return rows.map((r) => ({ ...r }));
  }

  async listSequences(env: CraftEnv): Promise<IrSequenceDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const rows = await em.find(IrSequenceSchema, {});
    return rows.map((s) => ({ ...s }));
  }

  async updateSequence(
    env: CraftEnv,
    input: {
      id: string;
      prefix?: string;
      padding?: number;
      numberNext?: number;
      active?: boolean;
    },
  ): Promise<IrSequenceDto> {
    this.assertAdmin(env);
    const em = this.getEm();
    const seq = await em.findOne(IrSequenceSchema, { id: input.id });
    if (!seq) throw new Error(`Unknown sequence: ${input.id}`);
    if (input.prefix !== undefined) seq.prefix = input.prefix;
    if (input.padding !== undefined) seq.padding = input.padding;
    if (input.numberNext !== undefined) seq.numberNext = input.numberNext;
    if (input.active !== undefined) seq.active = input.active;
    await em.flush();
    return { ...seq };
  }

  async listCrons(env: CraftEnv): Promise<IrCronDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const rows = await em.find(IrCronSchema, {});
    return rows.map((c) => ({ ...c }));
  }

  async runCronJob(env: CraftEnv, id: string): Promise<IrCronDto> {
    this.assertAdmin(env);
    const em = this.getEm();
    const cron = await em.findOne(IrCronSchema, { id });
    if (!cron) throw new Error(`Unknown cron job: ${id}`);

    const nowIso = new Date().toISOString();
    cron.lastRunAt = nowIso;
    cron.lastStatus = `Executed manually by ${env.userName} · OK`;
    await em.flush();

    await this.logActivity({
      title: `Cron: ${cron.name}`,
      detail: `${cron.model}.${cron.methodName}() executed cleanly`,
      category: 'system',
      accent: 'lime',
      iconType: 'system',
      companyId: env.companyId,
    });

    return { ...cron };
  }

  async listModules(env: CraftEnv): Promise<IrModuleDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const rows = await em.find(IrModuleSchema, {});
    return rows.map((m) => ({
      id: m.id,
      name: m.name,
      displayName: m.displayName,
      version: m.version,
      category: m.category,
      state: m.state,
      depends: parseJsonList(m.dependsJson),
      models: parseJsonList(m.modelsJson),
      extensions: (() => {
        try {
          return JSON.parse(m.extensionsJson);
        } catch {
          return [];
        }
      })(),
    }));
  }

  async listIrModels(env: CraftEnv): Promise<IrModelSummaryDto[]> {
    this.assertAdmin(env);
    const em = this.getEm();
    const rows = await em.find(IrModelSchema, {});
    return rows.map((r) => ({
      id: r.id,
      model: r.model,
      name: r.name,
      addonName: r.addonName,
      archetype: r.archetype,
      inheritsFrom: parseJsonList(r.inheritsFromJson),
      fieldCount: r.fieldCount,
      hasThread: r.hasThread,
    }));
  }

  // -------------------- Workspaces, Providers, Notifications & Dashboard --------------------

  async createWorkspace(
    name: string,
    icon: WorkspaceDto['icon'],
    env: CraftEnv = CraftEnv.system(),
  ): Promise<WorkspaceDto> {
    const em = this.getEm();
    const record: WorkspaceRecord = {
      id: `ws-${crypto.randomUUID().slice(0, 8)}`,
      name,
      icon,
      memberCount: 4,
      activeTasks: 2,
      companyId: env.companyId,
    };
    em.persist(em.create(WorkspaceSchema, record));
    await em.flush();
    await this.logActivity({
      title: `Workspace: ${name}`,
      detail: 'Provisioned new department workspace',
      category: 'system',
      accent: 'lime',
      iconType: 'system',
      companyId: env.companyId,
    });
    return { ...record };
  }

  async toggleEngineeringProvider(id: string): Promise<EngineeringProviderDto[]> {
    const em = this.getEm();
    const providers = await em.find(EngineeringProviderSchema, {});
    const target = providers.find((p) => p.id === id);
    if (!target) {
      throw new Error(`Unknown provider: ${id}`);
    }
    const activeCount = providers.filter((p) => p.active).length;
    if (!target.active || activeCount > 1) {
      target.active = !target.active;
      await em.flush();
    }
    return providers.map((p) => ({ ...p }));
  }

  async markAllNotificationsRead(): Promise<NotificationDto[]> {
    const em = this.getEm();
    const list = await em.find(NotificationSchema, {});
    list.forEach((n) => {
      n.read = true;
    });
    await em.flush();
    return list.map((n) => ({ ...n }));
  }

  async getDashboardSnapshot(
    env: CraftEnv = CraftEnv.system(),
  ): Promise<DashboardSnapshotResponse> {
    const em = this.getEm();

    const [
      organizations,
      workspaces,
      allWorkflows,
      healthSubsystems,
      agentRows,
      allActivities,
      engineeringProviders,
      notifications,
      allInvoices,
      allOpsItems,
      auditRows,
      orgUnits,
    ] = await Promise.all([
      em.find(OrganizationSchema, {}),
      em.find(WorkspaceSchema, {}),
      em.find(this.entityFor('workflow.pipeline'), {}) as Promise<any[]>,
      em.find(this.entityFor('observability.health'), {}) as Promise<any[]>,
      em.find(this.entityFor('intelligence.agent'), {}) as Promise<any[]>,
      em.find(ActivityEventSchema, {}, { orderBy: { createdAt: 'DESC' } }),
      em.find(EngineeringProviderSchema, {}),
      em.find(NotificationSchema, {}),
      em.find(this.entityFor('finance.invoice'), {}) as Promise<any[]>,
      em.find(OperationalItemSchema, {}),
      em.find(DecisionAuditSchema, {}, { orderBy: { createdAt: 'DESC' }, limit: 8 }),
      em.find(this.entityFor('organization.unit'), {}) as Promise<any[]>,
    ]);

    const companyId = env.companyId;
    const allowedOrgs = env.isAdmin()
      ? organizations
      : organizations.filter((o) => env.allowedCompanyIds.includes(o.id));

    const invoices = allInvoices.filter(
      (i) => (i.companyId ?? 'rocksoul-dx') === companyId && i.active !== false,
    );
    const opsItems = allOpsItems.filter(
      (i) => (i.companyId ?? 'rocksoul-dx') === companyId && i.active !== false,
    );
    const workflows = allWorkflows.filter(
      (w) => (w.companyId ?? 'rocksoul-dx') === companyId && w.active !== false,
    );
    const activities = allActivities
      .filter((a) => !a.companyId || a.companyId === companyId)
      .slice(0, 25);

    const agents: AiAgentDto[] = agentRows.map((a) => ({
      id: a.id,
      name: a.name,
      status: a.status,
      department: a.department,
      role: a.role,
      accent: a.accent,
      isLead: a.isLead,
      sparkline: parseSparkline(a.sparklineJson),
      tasksCompleted: a.tasksCompleted,
      currentTask: a.currentTask,
    }));

    const isRevenueEntry = (cat: string) =>
      cat === 'Invoice' || cat === 'Subscription';
    const isExpenseEntry = (cat: string) =>
      cat === 'Infrastructure' || cat === 'Procurement';

    const settledRevenue = invoices
      .filter((i) => isRevenueEntry(i.category) && i.status === 'Paid')
      .reduce((sum, i) => sum + i.amount, 0);
    const approvedRevenue = invoices
      .filter((i) => isRevenueEntry(i.category) && i.status === 'Approved')
      .reduce((sum, i) => sum + i.amount, 0);
    const pendingReceivables = invoices
      .filter((i) => isRevenueEntry(i.category) && (i.status === 'Pending' || i.status === 'Draft'))
      .reduce((sum, i) => sum + i.amount, 0);
    const operatingExpenses = invoices
      .filter((i) => isExpenseEntry(i.category))
      .reduce((sum, i) => sum + i.amount, 0);
    const netTreasury = settledRevenue + approvedRevenue - operatingExpenses;

    const relationshipItems = opsItems.filter((i) => i.domain === 'relationships');
    const resourceItems = opsItems.filter((i) => i.domain === 'resources');
    const parsedLoads = resourceItems
      .map((r) => {
        const match = r.metric.match(/(\d+)\s*%/);
        return match ? Number(match[1]) : null;
      })
      .filter((n): n is number => n !== null && Number.isFinite(n));
    const avgResourceUtilization =
      parsedLoads.length > 0
        ? Math.round(parsedLoads.reduce((a, b) => a + b, 0) / parsedLoads.length)
        : 68;

    const workflowThroughput =
      workflows.length > 0
        ? Math.round(
            workflows.reduce(
              (acc, wf) => acc + (wf.status === 'Completed' ? 100 : wf.progress),
              0,
            ) / workflows.length,
          )
        : 100;

    const liveKpis: LiveFinancialKpiDto = {
      settledRevenue,
      approvedRevenue,
      pendingReceivables,
      operatingExpenses,
      netTreasury,
      paidInvoiceCount: invoices.filter((i) => i.status === 'Paid').length,
      totalInvoiceCount: invoices.length,
      activeCustomersCount: relationshipItems.length,
      avgResourceUtilization,
      workflowThroughput,
      ledgerDerived: true,
    };

    const healthySubsystems = healthSubsystems.filter((h) => h.status === 'healthy').length;
    const totalRecognized = settledRevenue + approvedRevenue;
    const revenueK = `$${(totalRecognized / 1000).toFixed(1)}k`;
    const activeMembers = orgUnits
      .filter((u) => (u.companyId ?? 'rocksoul-dx') === companyId && u.active !== false)
      .reduce((s, u) => s + u.headcount, 0);

    return {
      organizations: allowedOrgs.map((o): OrganizationDto => ({ ...o })),
      workspaces: workspaces.map((w): WorkspaceDto => ({ ...w })),
      workflows: workflows.map((wf): WorkflowDto => ({ ...wf })),
      healthSubsystems: healthSubsystems.map((h): HealthSubsystemDto => ({ ...h })),
      agents,
      activities: activities.map(
        (ev): ActivityEventDto => ({
          id: ev.id,
          title: ev.title,
          detail: ev.detail,
          timestamp: ev.timestamp,
          category: ev.category,
          accent: ev.accent,
          iconType: ev.iconType,
        }),
      ),
      engineeringProviders: engineeringProviders.map(
        (p): EngineeringProviderDto => ({ ...p }),
      ),
      notifications: notifications.map((n): NotificationDto => ({ ...n })),
      moduleMetrics: {
        organization: {
          metric: String(activeMembers || workspaces.reduce((s, w) => s + w.memberCount, 0)),
          label: 'Active Members',
        },
        resources: { metric: `${avgResourceUtilization}%`, label: 'Avg Load' },
        workflow: { metric: String(workflows.length), label: 'Live Pipelines' },
        intelligence: { metric: String(agents.length), label: 'Active Agents' },
        relationships: { metric: String(relationshipItems.length), label: 'Accounts' },
        finance: { metric: revenueK, label: 'Recognized Rev' },
        communication: { metric: String(notifications.length), label: 'Active Threads' },
        observability: {
          metric: `${healthySubsystems}/${healthSubsystems.length}`,
          label: 'Healthy Nodes',
        },
        integrations: {
          metric: `${engineeringProviders.filter((p) => p.active).length}/${engineeringProviders.length}`,
          label: 'Providers Live',
        },
      },
      liveKpis,
      recentDecisions: auditRows.map(toDecisionAuditDto),
    };
  }
}
