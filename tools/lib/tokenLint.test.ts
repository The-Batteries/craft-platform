import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { countColorLiterals, lintColorTokens } from './tokenLint';

test('countColorLiterals counts hex literals and arbitrary color utilities', () => {
  const sample = [
    '<div className="bg-[#0D1019] text-[var(--craft-text-primary)]" />;',
    "const stroke = '#D4FF00';",
    '<span className="border-slate-800 text-white" />',
  ].join('\n');

  const counts = countColorLiterals(sample);
  assert.equal(counts.hexLiterals, 2);
  assert.equal(counts.arbitraryColorUtilities, 2);
});

test('lintColorTokens passes when the workspace is at or below baseline', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-token-lint-'));
  fs.mkdirSync(path.join(tmp, 'apps/ops/src'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'apps/ops/src/Example.tsx'),
    'export const Example = () => <div className="text-[var(--craft-text-primary)]" />;\n',
  );

  const result = lintColorTokens(tmp, {
    hexLiterals: 0,
    arbitraryColorUtilities: 1,
    measuredAt: '2026-12-18T00:00:00Z',
    note: 'test baseline',
  });
  assert.equal(result.passed, true);
  assert.equal(result.hexLiterals, 0);
  assert.equal(result.arbitraryColorUtilities, 1);
  assert.deepEqual(result.violations, []);
});

test('lintColorTokens fails when counts exceed the baseline', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-token-lint-'));
  fs.mkdirSync(path.join(tmp, 'apps/ops/src'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'apps/ops/src/Example.tsx'),
    'export const Example = () => <div style={{ color: "#FF0000" }} className="bg-[#123456]" />;\n',
  );

  const result = lintColorTokens(tmp, {
    hexLiterals: 0,
    arbitraryColorUtilities: 0,
    measuredAt: '2026-12-18T00:00:00Z',
    note: 'test baseline',
  });
  assert.equal(result.passed, false);
  assert.equal(result.violations.length, 2);
  assert.match(result.violations[0], /hex literals/i);
  assert.match(result.violations[1], /arbitrary color utilities/i);
});

test('lintColorTokens does not count non-color arbitrary utilities', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-token-lint-'));
  fs.mkdirSync(path.join(tmp, 'apps/ops/src'), { recursive: true });
  fs.writeFileSync(
    path.join(tmp, 'apps/ops/src/Example.tsx'),
    'export const Example = () => <div className="w-[296px] text-[11px] rounded-[2px]" />;\n',
  );

  const result = lintColorTokens(tmp, {
    hexLiterals: 0,
    arbitraryColorUtilities: 0,
    measuredAt: '2026-12-18T00:00:00Z',
    note: 'test baseline',
  });
  assert.equal(result.passed, true);
  assert.equal(result.hexLiterals, 0);
  assert.equal(result.arbitraryColorUtilities, 0);
});

test('countColorLiterals ignores token-backed non-color var() references', () => {
  const counts = countColorLiterals(
    '<div className="w-[var(--craft-row-comfortable)] text-[var(--craft-text-muted)]" />',
  );
  assert.equal(counts.arbitraryColorUtilities, 1);
});

