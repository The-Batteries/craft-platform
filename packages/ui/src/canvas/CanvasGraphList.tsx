import React from 'react';
import type { CanvasGraphDto } from '@craft/contract';

export interface CanvasGraphListProps {
  graph: CanvasGraphDto;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onRenameNode?: (nodeId: string, label: string) => void;
}

/**
 * Keyboard-accessible equivalent of the canvas: every node is a button in a
 * list, edges are listed as readable rows. Arrow keys move selection, Enter
 * starts renaming a node when renaming is allowed.
 */
export const CanvasGraphList: React.FC<CanvasGraphListProps> = ({
  graph,
  selectedNodeId,
  onSelectNode,
  onRenameNode,
}) => {
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState('');

  const move = (delta: number) => {
    if (graph.nodes.length === 0) return;
    const current = graph.nodes.findIndex((n) => n.id === selectedNodeId);
    const next = Math.min(
      graph.nodes.length - 1,
      Math.max(0, (current < 0 ? 0 : current) + delta),
    );
    onSelectNode(graph.nodes[next].id);
  };

  return (
    <div className="rounded-lg border border-hairline bg-surface-panel">
      <div className="px-3 py-2 border-b border-hairline flex items-center justify-between">
        <h3 className="font-[var(--font-display)] text-xs font-bold uppercase tracking-wider text-secondary">
          Graph as list ({graph.nodes.length} nodes · {graph.edges.length} edges)
        </h3>
        <span className="font-mono text-[10px] text-muted">
          Arrow keys move · Enter renames
        </span>
      </div>
      <ul
        aria-label={`${graph.title} nodes`}
        className="divide-y divide-hairline max-h-72 overflow-y-auto"
        onKeyDown={(event) => {
          if (renamingId) return;
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            move(1);
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            move(-1);
          }
        }}
      >
        {graph.nodes.map((node) => {
          const selected = node.id === selectedNodeId;
          const renaming = node.id === renamingId;
          return (
            <li key={node.id}>
              {renaming ? (
                <form
                  className="flex items-center gap-2 px-3 py-1.5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const label = draft.trim();
                    if (label) onRenameNode?.(node.id, label);
                    setRenamingId(null);
                  }}
                >
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    aria-label={`Rename ${node.label}`}
                    className="flex-1 rounded bg-surface-base border border-hairline px-2 py-1 text-xs text-primary focus:outline-none focus:border-border-focus"
                  />
                  <button type="submit" className="text-[11px] font-semibold text-signal-primary">
                    Save
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => onSelectNode(node.id)}
                  onDoubleClick={() => {
                    if (!onRenameNode) return;
                    setRenamingId(node.id);
                    setDraft(node.label);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && onRenameNode) {
                      event.preventDefault();
                      setRenamingId(node.id);
                      setDraft(node.label);
                    }
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-surface-raised text-primary'
                      : 'text-secondary hover:bg-surface-base'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[9px] uppercase text-muted shrink-0">
                      {node.type}
                    </span>
                    <span className="truncate">{node.label}</span>
                  </span>
                  <span className="font-mono text-[9px] text-muted shrink-0">
                    {Math.round(node.position.x)},{Math.round(node.position.y)}
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {graph.edges.length > 0 && (
        <div className="border-t border-hairline px-3 py-2">
          <h4 className="text-[10px] font-mono uppercase tracking-wider text-muted mb-1">
            Connections
          </h4>
          <ul className="space-y-0.5 max-h-32 overflow-y-auto">
            {graph.edges.map((edge) => (
              <li key={edge.id} className="text-[11px] text-secondary">
                {edge.source} → {edge.target}
                {edge.label ? ` (${edge.label})` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CanvasGraphList;
