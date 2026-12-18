import { EntitySchema } from '@mikro-orm/core';
import {
  AddonModule,
  compileEntitySchema,
  DEFAULT_COMPANY_ID,
  defineModel,
  fields,
  MAGIC_PROPERTY_DEFS,
  type MagicAuditFields,
} from '@craft/orm-engine';

/** Competitor benchmark row sourced from docs/competitive-and-opportunity-radar.md. */
export interface StrategyCompetitorRecord extends Partial<MagicAuditFields> {
  id: string;
  name: string;
  category: string;
  players: string;
  strength: string;
  blindSpot: string;
  craftAdvantage: string;
  threatLevel: string;
  signalIdsJson: string | null;
}

export const StrategyCompetitorSchema = new EntitySchema<StrategyCompetitorRecord>({
  name: 'StrategyCompetitor',
  tableName: 'craft_strategy_competitor',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    category: { type: 'string' },
    players: { type: 'string' },
    strength: { type: 'string' },
    blindSpot: { type: 'string' },
    craftAdvantage: { type: 'string' },
    threatLevel: { type: 'string' },
    signalIdsJson: { type: 'string', nullable: true },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export const strategyCompetitorModel = defineModel({
  model: 'strategy.competitor',
  addonName: 'addon-radar',
  tableName: 'craft_strategy_competitor',
  entityName: 'StrategyCompetitor',
  navId: 'strategy',
  title: 'Strategic Radar',
  singularTitle: 'Competitor Benchmark',
  subtitle: 'Competitor matrices, 6-source research signals & Blue Ocean wedges (Addon: addon-radar)',
  layer: 'intelligence',
  accent: 'magenta',
  icon: 'radar',
  hasThread: true,
  supportsArchive: true,
  fields: {
    name: fields.char('Competitor', { required: true, tracking: true, placeholder: 'e.g. Odoo' }),
    category: fields.select(
      'Category',
      [
        { value: 'open-source-erp', label: 'Modular Open-Source ERP' },
        { value: 'control-tower', label: 'Enterprise Control Tower' },
        { value: 'agent-orchestration', label: 'Agent Orchestration Framework' },
      ],
      { defaultValue: 'open-source-erp', tracking: true },
    ),
    players: fields.char('Representative Players', { tracking: true, placeholder: 'e.g. Odoo, ERPNext' }),
    strength: fields.text('Core Strength', { tracking: true }),
    blindSpot: fields.text('Structural Blind Spot', { tracking: true }),
    craftAdvantage: fields.text('CRAFT Advantage', { tracking: true }),
    threatLevel: fields.status(
      'Threat Level',
      [
        { value: 'Low', label: 'Low' },
        { value: 'Medium', label: 'Medium' },
        { value: 'High', label: 'High' },
        { value: 'Critical', label: 'Critical' },
      ],
      { defaultValue: 'Medium', tracking: true, showInList: true },
    ),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'category',
    pivotRowBy: 'category',
    pivotColBy: 'threatLevel',
    pivotMeasure: 'threatLevel',
    searchFields: ['name', 'players', 'category', 'threatLevel'],
    searchFilters: [
      { name: 'openSourceErp', label: 'Open-Source ERP', domain: [['category', '=', 'open-source-erp']] },
      { name: 'controlTower', label: 'Control Tower', domain: [['category', '=', 'control-tower']] },
      { name: 'agentOrch', label: 'Agent Orchestration', domain: [['category', '=', 'agent-orchestration']] },
      { name: 'critical', label: 'Critical Threat', domain: [['threatLevel', '=', 'Critical']] },
    ],
    groupByOptions: ['category', 'threatLevel'],
    emptyTitle: 'No competitors tracked yet',
    emptyDescription: 'Add a competitor benchmark or run a 6-source research sweep to populate the radar.',
  },
  actions: [{ name: 'promote_threat', label: 'Raise Threat Level', scope: 'row', variant: 'accent' }],
  methods: {
    async promote_threat(self) {
      const [row] = await self.read();
      if (!row) return null;
      const next =
        row.threatLevel === 'Low'
          ? 'Medium'
          : row.threatLevel === 'Medium'
          ? 'High'
          : row.threatLevel === 'High'
          ? 'Critical'
          : 'Critical';
      await self.write({ threatLevel: next });
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: `Radar: ${row.name}`,
          detail: `Threat raised to ${next}.`,
          category: 'agent',
          accent: 'magenta',
          iconType: 'agent',
          companyId: String(row.companyId ?? self.env.companyId),
        });
      }
      return (await self.browse(self.ids).read())[0] ?? null;
    },
  },
});

export const StrategyCompetitorModelSchema = compileEntitySchema(strategyCompetitorModel);

/** 6-source research signal captured into the radar (see .agents/rules/05 pillars). */
export interface StrategySignalRecord extends Partial<MagicAuditFields> {
  id: string;
  source: string;
  title: string;
  summary: string;
  competitorId: string | null;
  relevance: number | null;
  status: string;
}

export const StrategySignalSchema = new EntitySchema<StrategySignalRecord>({
  name: 'StrategySignal',
  tableName: 'craft_strategy_signal',
  properties: {
    id: { type: 'string', primary: true },
    source: { type: 'string' },
    title: { type: 'string' },
    summary: { type: 'string' },
    competitorId: { type: 'string', nullable: true },
    relevance: { type: 'number', nullable: true },
    status: { type: 'string' },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export const strategySignalModel = defineModel({
  model: 'strategy.signal',
  addonName: 'addon-radar',
  tableName: 'craft_strategy_signal',
  entityName: 'StrategySignal',
  navId: 'strategy',
  title: 'Research Signals',
  singularTitle: 'Research Signal',
  subtitle: '6-source strategic intelligence snapshots (Addon: addon-radar)',
  layer: 'intelligence',
  accent: 'cyan',
  icon: 'signal',
  hasThread: false,
  supportsArchive: true,
  fields: {
    source: fields.select(
      'Source',
      [
        { value: 'github-trending', label: 'GitHub Trending' },
        { value: 'al-quran', label: "Al-Qur'an Corpus" },
        { value: 'world-news', label: 'Worldwide News & Regulations' },
        { value: 'research-papers', label: 'Research Papers' },
        { value: 'competitors', label: 'Competitor Landscape' },
        { value: 'opportunities', label: 'New Opportunity Discovery' },
      ],
      { required: true, tracking: true, showInList: true },
    ),
    title: fields.char('Signal Title', { required: true, tracking: true }),
    summary: fields.textarea('Summary', { tracking: true }),
    competitorId: fields.many2one('Related Competitor', 'strategy.competitor', {
      required: false,
      tracking: true,
      showInList: true,
    }),
    relevance: fields.percentage('Relevance', { defaultValue: 50, tracking: true }),
    status: fields.status(
      'Status',
      [
        { value: 'New', label: 'New' },
        { value: 'Triaged', label: 'Triaged' },
        { value: 'Applied', label: 'Applied' },
      ],
      { defaultValue: 'New', tracking: true },
    ),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'source',
    pivotRowBy: 'source',
    pivotColBy: 'status',
    pivotMeasure: 'relevance',
    searchFields: ['title', 'summary', 'source', 'status'],
    searchFilters: [
      { name: 'github', label: 'GitHub Trending', domain: [['source', '=', 'github-trending']] },
      { name: 'quran', label: "Al-Qur'an", domain: [['source', '=', 'al-quran']] },
      { name: 'news', label: 'World News', domain: [['source', '=', 'world-news']] },
      { name: 'papers', label: 'Research Papers', domain: [['source', '=', 'research-papers']] },
    ],
    groupByOptions: ['source', 'status'],
    emptyTitle: 'No research signals captured',
    emptyDescription: 'Run a 6-source strategic sweep (Rule 05) to surface new competitor and opportunity signals.',
  },
  actions: [{ name: 'mark_triaged', label: 'Mark Triaged', scope: 'row', variant: 'secondary' }],
  methods: {
    async mark_triaged(self) {
      const [row] = await self.read();
      if (!row) return null;
      await self.write({ status: 'Triaged' });
      return (await self.browse(self.ids).read())[0] ?? null;
    },
  },
});

export const StrategySignalModelSchema = compileEntitySchema(strategySignalModel);

/** Scored Blue Ocean opportunity wedge (see radar doc section 2). */
export interface StrategyOpportunityRecord extends Partial<MagicAuditFields> {
  id: string;
  name: string;
  rank: number;
  targetSegment: string;
  rubricScore: number;
  execution: string;
  status: string;
  signalIdsJson: string | null;
}

export const StrategyOpportunitySchema = new EntitySchema<StrategyOpportunityRecord>({
  name: 'StrategyOpportunity',
  tableName: 'craft_strategy_opportunity',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    rank: { type: 'number' },
    targetSegment: { type: 'string' },
    rubricScore: { type: 'number' },
    execution: { type: 'string' },
    status: { type: 'string' },
    signalIdsJson: { type: 'string', nullable: true },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export const strategyOpportunityModel = defineModel({
  model: 'strategy.opportunity',
  addonName: 'addon-radar',
  tableName: 'craft_strategy_opportunity',
  entityName: 'StrategyOpportunity',
  navId: 'strategy',
  title: 'Blue Ocean Opportunities',
  singularTitle: 'Opportunity Wedge',
  subtitle: 'Scored Blue Ocean market wedges (Addon: addon-radar)',
  layer: 'intelligence',
  accent: 'lime',
  icon: 'target',
  hasThread: true,
  supportsArchive: true,
  fields: {
    name: fields.char('Opportunity Wedge', { required: true, tracking: true, placeholder: 'e.g. Sovereign Ethical Agentic ERP' }),
    rank: fields.number('Rank', { defaultValue: 1, tracking: true, showInList: true }),
    targetSegment: fields.text('Target Segment', { tracking: true }),
    rubricScore: fields.percentage('Rubric Score (x/20)', { defaultValue: 10, tracking: true }),
    execution: fields.textarea('Concrete Product Execution', { tracking: true }),
    signalIds: fields.many2many(
      'Signals',
      'strategy.signal',
      { tracking: true, showInList: true },
    ),
    status: fields.status(
      'Status',
      [
        { value: 'Scouting', label: 'Scouting' },
        { value: 'Validating', label: 'Validating' },
        { value: 'Executing', label: 'Executing' },
        { value: 'Live', label: 'Live' },
      ],
      { defaultValue: 'Scouting', tracking: true },
    ),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    pivotRowBy: 'status',
    pivotColBy: 'rank',
    pivotMeasure: 'rubricScore',
    searchFields: ['name', 'targetSegment', 'status'],
    searchFilters: [
      { name: 'scouting', label: 'Scouting', domain: [['status', '=', 'Scouting']] },
      { name: 'executing', label: 'Executing', domain: [['status', '=', 'Executing']] },
      { name: 'live', label: 'Live', domain: [['status', '=', 'Live']] },
    ],
    groupByOptions: ['status'],
    emptyTitle: 'No opportunity wedges scored yet',
    emptyDescription: 'Score competitor blind spots into Blue Ocean wedges to grow the roadmap.',
  },
  actions: [{ name: 'advance_status', label: 'Advance Status', scope: 'row', variant: 'accent' }],
  methods: {
    async advance_status(self) {
      const [row] = await self.read();
      if (!row) return null;
      const next =
        row.status === 'Scouting'
          ? 'Validating'
          : row.status === 'Validating'
          ? 'Executing'
          : row.status === 'Executing'
          ? 'Live'
          : 'Live';
      await self.write({ status: next });
      return (await self.browse(self.ids).read())[0] ?? null;
    },
  },
});

export const StrategyOpportunityModelSchema = compileEntitySchema(strategyOpportunityModel);

export const addonRadar: AddonModule = {
  manifest: {
    name: 'addon-radar',
    displayName: 'Strategic Radar',
    version: '1.0.0',
    category: 'intelligence',
    summary: 'Competitor benchmarks, 6-source research signals, and scored Blue Ocean opportunities.',
    depends: ['addon-base'],
    autoInstall: true,
    models: ['strategy.competitor', 'strategy.signal', 'strategy.opportunity'],
  },
  models: [strategyCompetitorModel, strategySignalModel, strategyOpportunityModel],
  navigation: [
    { id: 'strategy', label: 'Strategy Radar', icon: 'radar', order: 12, addonName: 'addon-radar' },
  ],
  async seed(em, env) {
    const CompetitorEntity =
      env?.registry?.get('strategy.competitor')?.entity ?? StrategyCompetitorModelSchema;
    const SignalEntity = env?.registry?.get('strategy.signal')?.entity ?? StrategySignalModelSchema;
    const OpportunityEntity =
      env?.registry?.get('strategy.opportunity')?.entity ?? StrategyOpportunityModelSchema;

    if ((await em.count(CompetitorEntity)) === 0) {
      const competitors: StrategyCompetitorRecord[] = [
        {
          id: 'radar-odo',
          companyId: DEFAULT_COMPANY_ID,
          name: 'Odoo',
          category: 'open-source-erp',
          players: 'Odoo, ERPNext (Frappe)',
          strength: 'Mature business ledgers, rich app store, unified DB',
          blindSpot: 'AI is bolt-on (XML-RPC / sidebar chat); Community vs. Enterprise split',
          craftAdvantage: 'Native AIOS kernel + metadata UI + Odoo-style TS addons, zero lock-in',
          threatLevel: 'High',
          signalIdsJson: null,
        },
        {
          id: 'radar-pal',
          companyId: DEFAULT_COMPANY_ID,
          name: 'Palantir Foundry / AIP',
          category: 'control-tower',
          players: 'ServiceNow, Palantir',
          strength: 'Deep ontology, strict RBAC, human-in-the-loop governance',
          blindSpot: 'Prohibitively expensive ($250k+ ACV), long consulting, closed lock-in',
          craftAdvantage: 'Palantir-grade governance accessible to SMB/Mid-Market (50–500 seats)',
          threatLevel: 'Medium',
          signalIdsJson: null,
        },
        {
          id: 'radar-crew',
          companyId: DEFAULT_COMPANY_ID,
          name: 'CrewAI',
          category: 'agent-orchestration',
          players: 'CrewAI, LangGraph, OpenHands',
          strength: 'Fast multi-agent role swarms & coding loops',
          blindSpot: '"Brains without governed arms" — no native ledger, RBAC, or compliance trail',
          craftAdvantage: 'Unified System of Record + Execution + Intelligence with audit receipts',
          threatLevel: 'High',
          signalIdsJson: null,
        },
      ];
      competitors.forEach((c) => em.persist(em.create(CompetitorEntity, c)));
    }

    if ((await em.count(SignalEntity)) === 0) {
      const signals: StrategySignalRecord[] = [
        { id: 'sig-1', companyId: DEFAULT_COMPANY_ID, source: 'github-trending', title: 'Agent OS kernels are trending on GitHub', summary: 'AIOS-inspired kernel architectures attract stars across orchestration repos.', competitorId: 'radar-crew', relevance: 85, status: 'Triaged' },
        { id: 'sig-2', companyId: DEFAULT_COMPANY_ID, source: 'al-quran', title: 'Amanah & Shura governance signals', summary: 'Rule 05 corpus sweep reinforces ethical-by-design guardrails for autonomous agents.', competitorId: null, relevance: 90, status: 'Applied' },
        { id: 'sig-3', companyId: DEFAULT_COMPANY_ID, source: 'world-news', title: 'EU AI Act compliance demand is rising', summary: 'Regulated mid-market seeks sovereign, audit-trailed agentic ERP deployments.', competitorId: 'radar-pal', relevance: 80, status: 'Triaged' },
        { id: 'sig-4', companyId: DEFAULT_COMPANY_ID, source: 'research-papers', title: 'Multi-agent memory & verification research', summary: 'Recent papers validate deterministic trace replay and formal guardrails.', competitorId: null, relevance: 70, status: 'New' },
        { id: 'sig-5', companyId: DEFAULT_COMPANY_ID, source: 'competitors', title: 'Legacy ERPs lack native agent control planes', summary: 'Odoo/ERPNext own System of Record without an agent control plane.', competitorId: 'radar-odo', relevance: 88, status: 'Applied' },
        { id: 'sig-6', companyId: DEFAULT_COMPANY_ID, source: 'opportunities', title: 'Blue Ocean: Sovereign Ethical Agentic ERP', summary: 'Self-hostable ethical Agentic Company OS wins the uncontested center.', competitorId: null, relevance: 95, status: 'Applied' },
      ];
      signals.forEach((s) => em.persist(em.create(SignalEntity, s)));
    }

    if ((await em.count(OpportunityEntity)) === 0) {
      const opportunities: StrategyOpportunityRecord[] = [
        { id: 'opp-1', companyId: DEFAULT_COMPANY_ID, name: 'Sovereign Ethical Agentic ERP', rank: 1, targetSegment: 'Regulated Mid-Market in SEA, MENA, EU', rubricScore: 20, execution: 'Local/sovereign-cloud deployment with cryptographic audit receipts, ethical/Shariah/ESG guardrails, zero third-party LLM training leakage.', status: 'Validating', signalIdsJson: JSON.stringify(['sig-6']) },
        { id: 'opp-2', companyId: DEFAULT_COMPANY_ID, name: 'Legacy ERP Agent Overlay', rank: 2, targetSegment: 'SMBs on QuickBooks, Odoo, SAP B1, legacy SQL', rubricScore: 19, execution: 'Non-invasive MCP & REST bridge addons that read legacy ledgers and propose one-click human-approved actions.', status: 'Scouting', signalIdsJson: JSON.stringify(['sig-5']) },
        { id: 'opp-3', companyId: DEFAULT_COMPANY_ID, name: 'Autonomous Working Capital Guardian', rank: 3, targetSegment: 'Agencies & distributors ($5M–$100M rev)', rubricScore: 18, execution: 'Continuous AR/AP anomaly triage, vendor ethical screening, cash-flow alerts, Shura-approved settlements.', status: 'Scouting', signalIdsJson: JSON.stringify(['sig-2']) },
        { id: 'opp-4', companyId: DEFAULT_COMPANY_ID, name: 'Certified Partner Addon Marketplace', rank: 4, targetSegment: 'Regional accounting firms & MSPs', rubricScore: 17, execution: 'Channel advisors scaffold, audit, and certify industry-specific packages/addon-* modules via Local & CI Gates.', status: 'Scouting', signalIdsJson: JSON.stringify(['sig-3']) },
      ];
      opportunities.forEach((o) => em.persist(em.create(OpportunityEntity, o)));
    }

    await em.flush();
  },
};

export default addonRadar;