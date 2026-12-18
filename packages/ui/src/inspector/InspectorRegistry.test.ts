import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getInspectorTabs,
  registerInspectorTab,
  type InspectorContext,
} from './InspectorRegistry';

const ctx: InspectorContext = {
  model: 'finance.invoice',
  recordId: 'inv-1',
  record: { id: 'inv-1', amount: 100 },
  permissions: { read: true, write: true, create: true, unlink: true },
  relations: {},
};

test('registered tabs are ordered by priority', () => {
  registerInspectorTab({
    id: 'zz-late',
    label: 'Late',
    priority: 90,
    render: () => null,
  });
  registerInspectorTab({
    id: 'aa-early',
    label: 'Early',
    priority: 10,
    render: () => null,
  });

  const tabs = getInspectorTabs(ctx);
  const earlyIndex = tabs.findIndex((t) => t.id === 'aa-early');
  const lateIndex = tabs.findIndex((t) => t.id === 'zz-late');
  assert.ok(earlyIndex >= 0 && lateIndex >= 0);
  assert.ok(earlyIndex < lateIndex, 'lower priority number sorts first');
});

test('condition gates which tabs appear for a context', () => {
  registerInspectorTab({
    id: 'only-invoice',
    label: 'Invoice only',
    priority: 50,
    condition: (c) => c.model === 'finance.invoice',
    render: () => null,
  });
  registerInspectorTab({
    id: 'never',
    label: 'Never',
    priority: 51,
    condition: () => false,
    render: () => null,
  });

  const tabs = getInspectorTabs(ctx).map((t) => t.id);
  assert.ok(tabs.includes('only-invoice'));
  assert.ok(!tabs.includes('never'));
});
