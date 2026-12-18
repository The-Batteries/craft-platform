import fs from 'node:fs';
import path from 'node:path';
import { resolveConfinedPath } from './governanceEngine';

export interface TokenLintBaseline {
  hexLiterals: number;
  arbitraryColorUtilities: number;
  measuredAt: string;
  note: string;
}

export interface TokenLintFileFinding {
  path: string;
  hexLiterals: number;
  arbitraryColorUtilities: number;
}

export interface TokenLintResult {
  passed: boolean;
  scannedFiles: number;
  hexLiterals: number;
  arbitraryColorUtilities: number;
  baseline: TokenLintBaseline;
  files: TokenLintFileFinding[];
  violations: string[];
}

/**
 * Ratchet baseline: the measured debt at the start of M0. Counts may go down
 * but never up. Lower this file's baseline values whenever migration reduces
 * the real count, and delete them once the count reaches zero.
 */
export const TOKEN_LINT_BASELINE: TokenLintBaseline = {
  hexLiterals: 614,
  arbitraryColorUtilities: 636,
  measuredAt: '2026-12-18T15:10:00Z',
  note: 'Re-measured after M2/M3: CommandDeck and MetadataListView now use token-backed Tailwind utilities from @theme; ratchet only downward.',
};

const SCAN_DIRS = ['apps/ops/src', 'packages/ui/src'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx']);

const HEX_LITERAL = /#[0-9A-Fa-f]{3,8}\b/g;

/**
 * Matches arbitrary Tailwind utilities only when the bracketed value is a
 * color: a color function/literal, or a var() reference to a token whose name
 * carries a color role (bg, surface, text, border, accent, signal, status).
 * Non-color arbitrary values such as `text-[11px]` or `w-[296px]` are ignored.
 */
const ARBITRARY_COLOR_UTILITY =
  /(?:text|bg|border|ring|stroke|fill|from|to|via|shadow|outline|decoration|divide|accent|caret)-\[(?:#[0-9A-Fa-f]{3,8}\b|(?:rgb|rgba|hsl|hsla|oklch|color)\([^\]]*|var\(--[a-z0-9-]*(?:bg|surface|text|border|accent|signal|status)[a-z0-9-]*\))[^\]]*\]/g;

function walkSourceFiles(rootDir: string, relDir: string): string[] {
  const absDir = resolveConfinedPath(rootDir, relDir);
  if (!fs.existsSync(absDir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const full = path.join(absDir, entry.name);
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      results.push(...walkSourceFiles(rootDir, rel));
    } else if (
      entry.isFile() &&
      SOURCE_EXTENSIONS.has(path.extname(entry.name)) &&
      !entry.name.endsWith('.test.ts')
    ) {
      results.push(rel);
    }
  }
  return results.sort();
}

export function countColorLiterals(content: string): {
  hexLiterals: number;
  arbitraryColorUtilities: number;
} {
  return {
    hexLiterals: (content.match(HEX_LITERAL) ?? []).length,
    arbitraryColorUtilities: (content.match(ARBITRARY_COLOR_UTILITY) ?? []).length,
  };
}

export function lintColorTokens(
  rootDir: string,
  baseline: TokenLintBaseline = TOKEN_LINT_BASELINE,
): TokenLintResult {
  const files: TokenLintFileFinding[] = [];
  let hexLiterals = 0;
  let arbitraryColorUtilities = 0;

  for (const dir of SCAN_DIRS) {
    for (const rel of walkSourceFiles(rootDir, dir)) {
      const content = fs.readFileSync(resolveConfinedPath(rootDir, rel), 'utf8');
      const counts = countColorLiterals(content);
      hexLiterals += counts.hexLiterals;
      arbitraryColorUtilities += counts.arbitraryColorUtilities;
      if (counts.hexLiterals > 0 || counts.arbitraryColorUtilities > 0) {
        files.push({ path: rel, ...counts });
      }
    }
  }

  files.sort(
    (a, b) =>
      b.hexLiterals + b.arbitraryColorUtilities - (a.hexLiterals + a.arbitraryColorUtilities),
  );

  const violations: string[] = [];
  if (hexLiterals > baseline.hexLiterals) {
    violations.push(
      `Raw hex literals increased: ${hexLiterals} > baseline ${baseline.hexLiterals} (migrate to @craft/design-tokens).`,
    );
  }
  if (arbitraryColorUtilities > baseline.arbitraryColorUtilities) {
    violations.push(
      `Arbitrary color utilities increased: ${arbitraryColorUtilities} > baseline ${baseline.arbitraryColorUtilities} (migrate to token-backed utilities).`,
    );
  }

  return {
    passed: violations.length === 0,
    scannedFiles: files.length,
    hexLiterals,
    arbitraryColorUtilities,
    baseline,
    files,
    violations,
  };
}

