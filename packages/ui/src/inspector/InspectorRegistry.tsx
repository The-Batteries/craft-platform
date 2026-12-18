import React from 'react';
import type {
  ModelPermissionsDto,
  RecordChatterDto,
  SmartButtonCountDto,
  IrAttachmentDto,
  RelationOptionDto,
} from '@craft/contract';

export interface InspectorContributionTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  priority: number;
  condition?: (ctx: InspectorContext) => boolean;
  render: (ctx: InspectorContext) => React.ReactNode;
}

export interface InspectorContext {
  model: string;
  recordId: string | null;
  record: Record<string, unknown> | null;
  permissions?: ModelPermissionsDto | Record<string, unknown>;
  relations?: Record<string, RelationOptionDto[]> | Record<string, unknown>;
  chatter?: RecordChatterDto | {
    messages: unknown[];
    activities: unknown[];
    fieldAudits: unknown[];
  };
  smartButtons?: SmartButtonCountDto[];
  attachments?: IrAttachmentDto[];
}

const registry: InspectorContributionTab[] = [];

export function registerInspectorTab(tab: InspectorContributionTab): void {
  registry.push(tab);
  registry.sort((a, b) => a.priority - b.priority);
}

export function getInspectorTabs(ctx: InspectorContext): InspectorContributionTab[] {
  return registry.filter((tab) => !tab.condition || tab.condition(ctx));
}

export function InspectorTabsComponent({ ctx }: { ctx: InspectorContext }) {
  const tabs = getInspectorTabs(ctx);
  const [activeTab, setActiveTab] = React.useState<string | null>(
    tabs[0]?.id ?? null,
  );

  if (tabs.length === 0) {
    return (
      <div className="p-4 text-xs text-slate-500 text-center font-mono">
        No inspector tabs available for {ctx.model}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--craft-border-subtle)] bg-[var(--craft-surface-panel)] overflow-hidden">
      <div className="flex border-b border-[var(--craft-border-subtle)] bg-[var(--craft-surface-base)]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'text-[var(--craft-text-primary)] bg-[var(--craft-surface-raised)] border-b-2 border-[var(--craft-signal-primary)]'
                : 'text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)]'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      <div className="p-3" role="tabpanel">
        {activeTab && tabs.find((t) => t.id === activeTab)?.render(ctx)}
      </div>
    </div>
  );
}
