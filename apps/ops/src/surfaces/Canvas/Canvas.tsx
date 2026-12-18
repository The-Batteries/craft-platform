import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { CanvasGraphId, CanvasGraphDto, CanvasNodeDto, CanvasEdgeDto } from '@craft/contract';
import { apiClient } from '../../lib/apiClient';
import { useOpsLocation } from '../../routing/useOpsLocation';
import { useWorkspace } from '../../workspace/WorkspaceProvider';
import { CanvasGraphList } from '@craft/ui';

/**
 * Canvas surface entry point. The heavy @xyflow/react is split into its own
 * chunk so it only loads when the user navigates to /canvas/:kind.
 * A keyboard-accessible list equivalent is always available.
 */

function CanvasLoading() {
  return (
    <div className="flex items-center justify-center h-64 text-slate-400 font-mono text-xs">
      Loading Canvas graph…
    </div>
  );
}

const CanvasChunk = React.lazy(() =>
  import('./CanvasGraph').then((mod) => ({ default: mod.CanvasGraph })),
);

interface CanvasSurfaceProps {
  kind: CanvasGraphId;
  activeNav: string;
  onSelectModule: (id: string) => void;
  onMascotClick: () => void;
}

export const Canvas: React.FC<CanvasSurfaceProps> = ({
  kind,
  activeNav,
  onSelectModule,
  onMascotClick,
}) => {
  const { state: location, navigate } = useOpsLocation();
  const { activeWorkspaceId } = useWorkspace();
  const [graph, setGraph] = useState<CanvasGraphDto | null>(null);
  const [graphLoading, setGraphLoading] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showListView, setShowListView] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadGraph = async () => {
      try {
        const data = await apiClient.loadCanvasGraph(kind);
        if (!cancelled) {
          setGraph(data);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('[Canvas] Failed to load graph:', err);
        }
      } finally {
        if (!cancelled) setGraphLoading(false);
      }
    };
    loadGraph();
    return () => {
      cancelled = true;
    };
  }, [kind]);

  const saveGraph = useCallback(async () => {
    if (!graph) return;
    try {
      await apiClient.saveCanvasGraph(kind, { nodes: graph.nodes, edges: graph.edges });
    } catch (err) {
      console.error('[Canvas] Failed to save graph:', err);
    }
  }, [graph, kind]);

  const handleNodeSelect = useCallback(
    (nodeId: string) => {
      setSelectedNodeId(nodeId);
      navigate({ dock: 'open' }, { replace: true });
    },
    [navigate],
  );

  const handleNodeRename = useCallback(
    (nodeId: string, label: string) => {
      if (!graph) return;
      const updated = {
        ...graph,
        nodes: graph.nodes.map((n) =>
          n.id === nodeId ? { ...n, label } : n,
        ),
      };
      setGraph(updated);
      saveGraph();
    },
    [graph, saveGraph],
  );

  const handleOnNodesChange = useCallback(
    (changes: any[]) => {
      if (!graph) return;
      let needsSave = false;
      const updatedNodes = graph.nodes.map((node) => {
        const change = changes.find((c) => c.id === node.id);
        if (change?.position) {
          needsSave = true;
          return { ...node, position: change.position };
        }
        if (change?.selected !== undefined) {
          setSelectedNodeId(change.selected ? node.id : null);
        }
        return node;
      });
      if (needsSave) {
        setGraph({ ...graph, nodes: updatedNodes });
      }
    },
    [graph],
  );

  const handleOnEdgesChange = useCallback(
    (changes: any[]) => {
      if (!graph) return;
      let needsSave = false;
      const updatedEdges = graph.edges.map((edge) => {
        const change = changes.find((c) => c.id === edge.id);
        if (change) {
          needsSave = true;
          return { ...edge, ...change };
        }
        return edge;
      });
      if (needsSave) setGraph({ ...graph, edges: updatedEdges });
    },
    [graph],
  );

  const handleOnConnect = useCallback(
    (params: any) => {
      if (!graph) return;
      const newEdge: CanvasEdgeDto = {
        id: `edge-${Date.now()}`,
        source: params.source,
        target: params.target,
        kind: 'sequence',
      };
      setGraph({ ...graph, edges: [...graph.edges, newEdge] });
      saveGraph();
    },
    [graph, saveGraph],
  );

  const handlePaneClick = useCallback(() => {
    setSelectedNodeId(null);
    navigate({ dock: 'closed' }, { replace: true });
  }, [navigate]);

  if (graphLoading) return <CanvasLoading />;

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      {/* Canvas toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-hairline bg-surface-base">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectModule('command-center')}
            className="inline-flex items-center gap-1.5 text-xs text-signal-info hover:text-signal-primary font-medium transition-colors"
          >
            <span>Canvas /</span>
            <span className="font-semibold text-signal-primary">{kind}</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowListView(!showListView)}
            className="px-2.5 py-1 rounded border border-hairline bg-surface-panel text-xs font-semibold text-secondary hover:text-primary hover:border-border-focus transition-colors"
          >
            {showListView ? 'Graph View' : 'List View'}
          </button>
          <button
            type="button"
            onClick={saveGraph}
            className="px-3 py-1.5 chamfer-sm bg-signal-primary text-inverse text-xs font-bold"
          >
            Save
          </button>
        </div>
      </div>

      {/* Main canvas area */}
      <div className="flex-1 relative overflow-hidden" onClick={handlePaneClick}>
        {showListView ? (
          graph && (
            <CanvasGraphList
              graph={graph}
              selectedNodeId={selectedNodeId}
              onSelectNode={handleNodeSelect}
              onRenameNode={handleNodeRename}
            />
          )
        ) : (
          <Suspense fallback={<CanvasLoading />}>
            <CanvasChunk
              graph={graph}
              selectedNodeId={selectedNodeId}
              onNodeSelect={handleNodeSelect}
              onNodesChange={handleOnNodesChange}
              onEdgesChange={handleOnEdgesChange}
              onConnect={handleOnConnect}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
};

export default Canvas;
