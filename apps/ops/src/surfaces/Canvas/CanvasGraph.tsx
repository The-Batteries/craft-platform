import React, { useCallback, useMemo } from 'react';
import { CanvasGraphId, CanvasNodeDto, CanvasEdgeDto, CanvasGraphDto } from '@craft/contract';
import {
  CanvasNodeRenderProps,
  getCanvasNodeContribution,
  listCanvasNodeTypes,
  registerDefaultCanvasNodeTypes,
} from '@craft/ui';
import {
  ReactFlow,
  StraightEdge,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  NodeTypes,
  EdgeTypes,
  OnSelectionChangeFunc,
  NodeProps,
  Node,
  Edge as EdgeType,
  ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

/**
 * Canvas graph rendered with @xyflow/react. Lazy-loaded so the main bundle
 * stays small. Nodes are extensible via the addon node registry.
 */

interface CanvasGraphProps {
  graph: CanvasGraphDto | null;
  selectedNodeId: string | null;
  onNodeSelect: (nodeId: string) => void;
  onNodesChange: (changes: any[]) => void;
  onEdgesChange: (changes: any[]) => void;
  onConnect: (params: Connection) => void;
}

function CanvasNodeWrapper({ data, selected, id }: { data: CanvasNodeDto; selected: boolean; id: string }) {
  const contribution = getCanvasNodeContribution(data.type as CanvasNodeDto['type']);
  return (
    <div
      className={`flex flex-col items-center gap-1 px-2 py-1.5 rounded-lg border-2 transition-colors ${
        selected ? 'border-signal-primary bg-surface-raised' : 'border-hairline bg-surface-panel'
      } min-w-[140px] max-w-[200px]`}
    >
      {contribution && contribution.render({ node: data, selected })}
    </div>
  );
}

function toReactFlowNodes(nodes: CanvasNodeDto[]): Node<Record<string, unknown>>[] {
  return nodes.map((n) => ({
    id: n.id,
    type: n.type,
    position: { x: n.position.x, y: n.position.y },
    data: { ...n, _originalType: n.type },
  }));
}

function toReactFlowEdges(edges: CanvasEdgeDto[]): EdgeType[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    data: { kind: e.kind },
    type: 'default',
  }));
}

function fromReactFlowNodes(nodes: Node<Record<string, unknown>>[]): CanvasNodeDto[] {
  return nodes.map((n) => ({
    id: n.id,
    type: (n.data._originalType as CanvasNodeDto['type']) ?? 'record',
    label: String(n.data.label ?? ''),
    targetModel: n.data.targetModel as string | undefined,
    targetRecordId: n.data.targetRecordId as string | undefined,
    position: n.position,
    metadata: n.data.metadata as Record<string, unknown> | undefined,
  }));
}

function fromReactFlowEdges(edges: EdgeType[]): CanvasEdgeDto[] {
  return edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label as string | undefined,
    kind: (e.data?.kind as CanvasEdgeDto['kind']) ?? 'sequence',
  }));
}

export const CanvasGraph: React.FC<CanvasGraphProps> = ({
  graph,
  selectedNodeId,
  onNodeSelect,
  onNodesChange,
  onEdgesChange,
  onConnect,
}) => {
  const nodeTypes = useMemo<NodeTypes>(() => {
    registerDefaultCanvasNodeTypes();
    const contributions = listCanvasNodeTypes();
    const types: NodeTypes = {};
    for (const c of contributions) {
      types[c.type] = (props: NodeProps & { data: CanvasNodeDto }) => <CanvasNodeWrapper data={props.data} selected={props.selected} id={props.id} />;
    }
    return types;
  }, []);

  const edgeTypes: EdgeTypes = {
    default: (props) => <StraightEdge {...props} />,
  };

  const initialNodes = useMemo(() => toReactFlowNodes(graph?.nodes ?? []), [graph?.nodes]);
  const initialEdges = useMemo(() => toReactFlowEdges(graph?.edges ?? []), [graph?.edges]);

  const [nodes, setNodes, onNodesChangeInternal] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChangeInternal] = useEdgesState(initialEdges);

  const onSelectionChange: OnSelectionChangeFunc<Node, EdgeType> = useCallback(
    (params: { nodes: Node[]; edges: EdgeType[] }) => {
      const selected = params.nodes[0]?.id ?? null;
      onNodeSelect(selected);
    },
    [onNodeSelect],
  );

  const handleNodesChange = useCallback(
    (changes: any) => {
      onNodesChangeInternal(changes);
      onNodesChange(changes);
    },
    [onNodesChangeInternal, onNodesChange],
  );

  const handleEdgesChange = useCallback(
    (changes: any) => {
      onEdgesChangeInternal(changes);
      onEdgesChange(changes);
    },
    [onEdgesChangeInternal, onEdgesChange],
  );

  const handleConnect = useCallback(
    (params: Connection) => {
      onConnect(params);
    },
    [onConnect],
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={handleNodesChange}
      onEdgesChange={handleEdgesChange}
      onConnect={handleConnect}
      onSelectionChange={onSelectionChange}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      fitView
      minZoom={0.2}
      maxZoom={1.5}
      snapToGrid
      snapGrid={[15, 15]}
      onlyRenderVisibleElements
      connectionMode={undefined}
    />
  );
};

export default CanvasGraph;