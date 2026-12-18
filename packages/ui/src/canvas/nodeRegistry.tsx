import React from 'react';
import type { CanvasNodeDto, CanvasNodeType } from '@craft/contract';

export interface CanvasNodeRenderProps {
  node: CanvasNodeDto;
  selected: boolean;
}

export interface CanvasNodeContribution {
  type: CanvasNodeType;
  label: string;
  accent: string;
  render: (props: CanvasNodeRenderProps) => React.ReactNode;
}

const registry = new Map<CanvasNodeType, CanvasNodeContribution>();

/**
 * Addons contribute canvas node renderers here instead of editing apps/ops.
 * Registering a type twice keeps the first registration so host defaults
 * cannot be silently replaced by load order.
 */
export function registerCanvasNodeType(contribution: CanvasNodeContribution): void {
  if (registry.has(contribution.type)) return;
  registry.set(contribution.type, contribution);
}

export function getCanvasNodeContribution(
  type: CanvasNodeType,
): CanvasNodeContribution | null {
  return registry.get(type) ?? null;
}

export function listCanvasNodeTypes(): CanvasNodeContribution[] {
  return [...registry.values()];
}

function DefaultNodeBody({ node }: CanvasNodeRenderProps) {
  return (
    <div className="px-2 py-1.5 text-center">
      <div className="text-[11px] font-semibold text-primary truncate max-w-[160px]">
        {node.label}
      </div>
      <div className="text-[9px] font-mono text-muted">{node.type}</div>
    </div>
  );
}

/** Registers the host's built-in node types. Call once at app start. */
export function registerDefaultCanvasNodeTypes(): void {
  const defaults: Array<Omit<CanvasNodeContribution, 'render'>> = [
    { type: 'record', label: 'Record', accent: 'lime' },
    { type: 'workflow', label: 'Workflow', accent: 'cyan' },
    { type: 'agent', label: 'Agent', accent: 'magenta' },
    { type: 'ontology', label: 'Ontology', accent: 'amber' },
    { type: 'decision', label: 'Decision', accent: 'emerald' },
    { type: 'note', label: 'Note', accent: 'muted' },
  ];
  for (const def of defaults) {
    registerCanvasNodeType({ ...def, render: (props) => <DefaultNodeBody {...props} /> });
  }
}
