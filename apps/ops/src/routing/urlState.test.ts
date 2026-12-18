import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_OPS_URL_STATE,
  mergeOpsUrlState,
  opsUrlEquals,
  parseOpsUrl,
  serializeOpsUrl,
} from './urlState';

test('empty URL resolves to the default Deck state', () => {
  assert.deepEqual(parseOpsUrl('/'), DEFAULT_OPS_URL_STATE);
});

test('unknown module falls back to the command center', () => {
  assert.equal(parseOpsUrl('/not-a-module').navId, 'command-center');
});

test('known module and record are read from the path', () => {
  const state = parseOpsUrl('/finance/inv-001');
  assert.equal(state.navId, 'finance');
  assert.equal(state.recordId, 'inv-001');
});

test('record identifiers are decoded and re-encoded safely', () => {
  const state = parseOpsUrl(`/finance/${encodeURIComponent('inv 001/x')}`);
  assert.equal(state.recordId, 'inv 001/x');
  assert.match(serializeOpsUrl(state), /inv%20001%2Fx/);
});

test('workspace, view, search and dock are parsed from the query', () => {
  const state = parseOpsUrl('/finance?ws=engineering&view=kanban&q=acme&dock=closed');
  assert.equal(state.workspaceId, 'engineering');
  assert.equal(state.view, 'kanban');
  assert.equal(state.search, 'acme');
  assert.equal(state.dock, 'closed');
});

test('invalid workspace, view and dock values fall back safely', () => {
  const state = parseOpsUrl('/finance?ws=../etc&view=teleport&dock=half');
  assert.equal(state.workspaceId, 'company');
  assert.equal(state.view, null);
  assert.equal(state.dock, 'open');
});

test('serialize then parse round-trips a full state', () => {
  const state = {
    navId: 'relationships' as const,
    recordId: 'acc-9',
    workspaceId: 'growth',
    view: 'pivot' as const,
    search: 'enterprise accounts',
    dock: 'closed' as const,
  };
  assert.deepEqual(parseOpsUrl(serializeOpsUrl(state)), state);
});

test('merge applies only the patch and equality compares serialized form', () => {
  const base = parseOpsUrl('/finance?ws=finance');
  const next = mergeOpsUrlState(base, { recordId: 'inv-2' });
  assert.equal(next.navId, 'finance');
  assert.equal(next.workspaceId, 'finance');
  assert.equal(next.recordId, 'inv-2');
  assert.equal(opsUrlEquals(base, next), false);
  assert.equal(opsUrlEquals(next, parseOpsUrl(serializeOpsUrl(next))), true);
});

