import { z } from 'zod';

export const STUDIO_COMPONENT_TYPES = [
  'container',
  'flex',
  'grid',
  'card',
  'section',
  'text',
  'heading',
  'button',
  'link',
  'input',
  'textarea',
  'select',
  'checkbox',
  'radio',
  'switch',
  'slider',
  'datePicker',
  'table',
  'list',
  'tabs',
  'accordion',
  'dialog',
  'dropdown',
  'tooltip',
  'avatar',
  'badge',
  'progress',
  'separator',
  'spacer',
  'image',
  'icon',
  'chart',
  'kanban',
  'calendar',
  'form',
  'fieldset',
] as const;

export type StudioComponentType = (typeof STUDIO_COMPONENT_TYPES)[number];

export interface StudioComponentSchema {
  type: StudioComponentType;
  id?: string;
  props?: Record<string, unknown>;
  children?: StudioComponentSchema[];
  bind?: string;
  condition?: string;
}

export const StudioComponentSchema: z.ZodType<StudioComponentSchema> = z.object({
  type: z.enum(STUDIO_COMPONENT_TYPES),
  id: z.string().optional(),
  props: z.record(z.string(), z.unknown()).optional(),
  children: z.lazy(() => z.array(StudioComponentSchema)).optional(),
  bind: z.string().optional(),
  condition: z.string().optional(),
});

export interface StudioScreenSchema {
  id: string;
  title: string;
  description?: string;
  version: string;
  root: StudioComponentSchema;
  metadata?: Record<string, unknown>;
}

export const StudioScreenSchema: z.ZodType<StudioScreenSchema> = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  root: StudioComponentSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export interface StudioAddonSchema {
  id: string;
  displayName: string;
  version: string;
  category: string;
  summary: string;
  depends?: string[];
  models?: string[];
  navigation?: Array<{
    id: string;
    label: string;
    icon: string;
    order: number;
  }>;
  commands?: Array<{
    name: string;
    label: string;
    scope: 'row' | 'list' | 'global';
    variant?: 'primary' | 'secondary' | 'accent' | 'destructive';
  }>;
  views?: Array<{
    model: string;
    mode: 'list' | 'form' | 'kanban' | 'pivot' | 'graph' | 'schema';
    config?: Record<string, unknown>;
  }>;
}

export const StudioAddonSchema: z.ZodType<StudioAddonSchema> = z.object({
  id: z.string().min(1).max(120).regex(/^[a-z-]+$/),
  displayName: z.string().min(1).max(200),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  category: z.enum(['core', 'operations', 'finance', 'intelligence', 'engineering', 'integration']),
  summary: z.string().max(500),
  depends: z.array(z.string()).optional(),
  models: z.array(z.string()).optional(),
  navigation: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        label: z.string().min(1).max(80),
        icon: z.string().min(1).max(40),
        order: z.number().int().nonnegative(),
      }),
    )
    .optional(),
  commands: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        label: z.string().min(1).max(80),
        scope: z.enum(['row', 'list', 'global']),
        variant: z.enum(['primary', 'secondary', 'accent', 'destructive']).optional(),
      }),
    )
    .optional(),
  views: z
    .array(
      z.object({
        model: z.string().min(1).max(120),
        mode: z.enum(['list', 'form', 'kanban', 'pivot', 'graph', 'schema']),
        config: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .optional(),
});

export interface StudioAgentSchema {
  id: string;
  name: string;
  role: string;
  description: string;
  tools: string[];
  guardrails: string[];
  budget?: { maxTokens: number; maxCostUsd: number; maxLatencyMs: number };
  evaluation?: { prompt: string; expectedGrade: 'S' | 'A' | 'B' | 'C' | 'D' };
}

export const StudioAgentSchema: z.ZodType<StudioAgentSchema> = z.object({
  id: z.string().min(1).max(120).regex(/^[a-z-]+$/),
  name: z.string().min(1).max(200),
  role: z.string().min(1).max(200),
  description: z.string().max(1000),
  tools: z.array(z.string()),
  guardrails: z.array(z.string()),
  budget: z
    .object({
      maxTokens: z.number().int().positive(),
      maxCostUsd: z.number().positive(),
      maxLatencyMs: z.number().int().positive(),
    })
    .optional(),
  evaluation: z
    .object({
      prompt: z.string().min(10).max(5000),
      expectedGrade: z.enum(['S', 'A', 'B', 'C', 'D']),
    })
    .optional(),
});

export type StudioArtifactType = 'screen' | 'addon' | 'agent';

export interface StudioArtifact<T extends StudioArtifactType = StudioArtifactType> {
  type: T;
  payload: T extends 'screen'
    ? StudioScreenSchema
    : T extends 'addon'
    ? StudioAddonSchema
    : StudioAgentSchema;
  createdAt: string;
  createdBy: string;
  status: 'draft' | 'review' | 'approved' | 'rejected';
  reviewNotes?: string;
}

export function validateStudioArtifact<T extends StudioArtifactType>(
  type: T,
  payload: unknown,
): { ok: true; data: StudioArtifact<T> } | { ok: false; errors: string[] } {
  switch (type) {
    case 'screen': {
      const result = StudioScreenSchema.safeParse(payload);
      if (!result.success) {
        return { ok: false, errors: result.error.issues.map((i) => i.message) };
      }
      const data: StudioArtifact<'screen'> = { type: 'screen', payload: result.data, createdAt: new Date().toISOString(), createdBy: 'studio', status: 'draft' };
      return { ok: true, data: data as StudioArtifact<T> };
    }
    case 'addon': {
      const result = StudioAddonSchema.safeParse(payload);
      if (!result.success) {
        return { ok: false, errors: result.error.issues.map((i) => i.message) };
      }
      const data: StudioArtifact<'addon'> = { type: 'addon', payload: result.data, createdAt: new Date().toISOString(), createdBy: 'studio', status: 'draft' };
      return { ok: true, data: data as StudioArtifact<T> };
    }
    case 'agent': {
      const result = StudioAgentSchema.safeParse(payload);
      if (!result.success) {
        return { ok: false, errors: result.error.issues.map((i) => i.message) };
      }
      const data: StudioArtifact<'agent'> = { type: 'agent', payload: result.data, createdAt: new Date().toISOString(), createdBy: 'studio', status: 'draft' };
      return { ok: true, data: data as StudioArtifact<T> };
    }
  }
}
