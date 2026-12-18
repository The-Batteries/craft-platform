import { lintColorTokens } from './lib/tokenLint';

const result = lintColorTokens(process.cwd());

console.log(
  `[token-lint] ${result.hexLiterals}/${result.baseline.hexLiterals} hex literals, ` +
    `${result.arbitraryColorUtilities}/${result.baseline.arbitraryColorUtilities} arbitrary color utilities ` +
    `(${result.scannedFiles} files with findings)`,
);

if (!result.passed) {
  result.violations.forEach((violation) => console.error(`  - ${violation}`));
  console.error('[token-lint] FAILED');
  process.exit(1);
}

console.log('[token-lint] OK - no color-token regression against the ratchet baseline.');

