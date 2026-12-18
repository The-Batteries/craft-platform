import { z } from 'zod';

export const CANVAS_NODE_TYPES = [
  'record',
  'workflow',
  'agent',
  'ontology',
  'decision',
  'note',
] as const;

export type CanvasNodeType = (typeof CANVAS_NODE_TYPES)[number];

export const CANVAS_GRAPH_IDS = ['workflow', 'agent', 'ontology', 'architecture'] as const;

export type CanvasGraphId = (typeof CANVAS_GRAPH_IDS)[number];

export interface CanvasNodePosition {
  x: number;
  y: number;
}

export interface CanvasNodeDto {
  id: string;
  type: CanvasNodeType;
  label: string;
  /** Model + record this node points at, when the node is record-backed. */
  targetModel?: string;
  targetRecordId?: string;
  position: CanvasNodePosition;
  metadata?: Record<string, unknown>;
}

export interface CanvasEdgeDto {
  id: string;
  source: string;
  target: string;
  label?: string;
  kind?: 'sequence' | 'dependency' | 'governance' | 'data';
}

export interface CanvasGraphDto {
  id: string;
  kind: CanvasGraphId;
  title: string;
  nodes: CanvasNodeDto[];
  edges: CanvasEdgeDto[];
  updatedAt: string;
}

export interface CanvasGraphSaveInput {
  nodes: CanvasNodeDto[];
  edges: CanvasEdgeDto[];
}

export const CanvasNodeSchema = z.object({
  id: z.string().min(1).max(120),
  type: z.enum(CANVAS_NODE_TYPES),
  label: z.string().min(1).max(200),
  targetModel: z.string().max(120).optional(),
  targetRecordId: z.string().max(120).optional(),
  position: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
  }),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const CanvasEdgeSchema = z.object({
  id: z.string().min(1).max(120),
  source: z.string().min(1).max(120),
  target: z.string().min(1).max(120),
  label: z.string().max(120).optional(),
  kind: z.enum(['sequence', 'dependency', 'governance', 'data']).optional(),
});

export const CanvasGraphSaveInputSchema = z.object({
  nodes: z.array(CanvasNodeSchema).max(500),
  edges: z.array(CanvasEdgeSchema).max(1000),
});

export type CanvasGraphSaveInputDto = z.infer<typeof CanvasGraphSaveInputSchema>;
