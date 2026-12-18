import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isRovingKey, nextRovingIndex } from './keyboard';

test('ArrowRight moves forward and wraps at the end', () => {
  assert.equal(nextRovingIndex(0, 3, 'ArrowRight'), 1);
  assert.equal(nextRovingIndex(2, 3, 'ArrowRight'), 0);
});

test('ArrowLeft moves backward and wraps at the start', () => {
  assert.equal(nextRovingIndex(1, 3, 'ArrowLeft'), 0);
  assert.equal(nextRovingIndex(0, 3, 'ArrowLeft'), 2);
});

test('Home and End jump to the boundaries', () => {
  assert.equal(nextRovingIndex(2, 5, 'Home'), 0);
  assert.equal(nextRovingIndex(0, 5, 'End'), 4);
});

test('out-of-range indexes are clamped before moving', () => {
  assert.equal(nextRovingIndex(-4, 3, 'ArrowRight'), 1);
  assert.equal(nextRovingIndex(99, 3, 'ArrowLeft'), 1);
});

test('empty collections yield no target', () => {
  assert.equal(nextRovingIndex(0, 0, 'Home'), -1);
});

test('isRovingKey recognizes only the roving keys', () => {
  assert.equal(isRovingKey('ArrowRight'), true);
  assert.equal(isRovingKey('Tab'), false);
});

