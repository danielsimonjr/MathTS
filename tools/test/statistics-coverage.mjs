#!/usr/bin/env node
/**
 * Coverage run of `@danielsimonjr/mathts-statistics` after it absorbed the statistics kernels.
 *
 * The package facade and the kernels were measured by two runners before the merge: `bun test
 * --coverage` for the facade (statistics) and vitest with v8 coverage for the kernels. Bun and
 * vitest line numbers are not comparable, so each suite keeps its own runner here, and the two
 * lcov reports are merged into `statistics/coverage/lcov.info` for the coverage-floor gate.
 * A line counts as hit when either report hits it. The floor check keeps the original
 * kernels and facade separate from the analysis modules moved from functions.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pkgDir = join(repoRoot, 'statistics');
const coverageDir = join(pkgDir, 'coverage');

function run(command, args) {
  const result = spawnSync(command, args, { cwd: pkgDir, stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`statistics-coverage: ${command} ${args.join(' ')} exited with ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

/** Parse an lcov file into Map<file, Map<line, hits>> plus the raw records per file. */
function parseLcov(text) {
  const files = new Map();
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('SF:')) {
      current = { lines: new Map(), fn: [] };
      files.set(line.slice(3), current);
    } else if (current && line.startsWith('DA:')) {
      const [ln, hits] = line.slice(3).split(',');
      current.lines.set(Number(ln), (current.lines.get(Number(ln)) ?? 0) + Number(hits));
    }
  }
  return files;
}

rmSync(coverageDir, { recursive: true, force: true });
mkdirSync(coverageDir, { recursive: true });

// Facade: bun test over the package's own tests, without the vitest kernel suites.
run('bun', [
  'test',
  '--coverage',
  './tests/statistics.test.ts',
  './tests/upt-d7-statistics-owner.test.ts',
]);
const bunLcov = readFileSync(join(coverageDir, 'lcov.info'), 'utf8');

// Kernels: vitest over the kernel suites and the functions statistics suite.
run('bunx', ['vitest', 'run', '--config', 'vitest.kernels.config.ts', '--coverage']);
const vitestLcov = readFileSync(join(coverageDir, 'lcov.info'), 'utf8');

const merged = parseLcov(bunLcov);
for (const [file, record] of parseLcov(vitestLcov)) {
  if (!merged.has(file)) {
    merged.set(file, record);
    continue;
  }
  const target = merged.get(file).lines;
  for (const [ln, hits] of record.lines) target.set(ln, (target.get(ln) ?? 0) + hits);
}

const out = [];
for (const [file, record] of [...merged].sort(([a], [b]) => a.localeCompare(b))) {
  out.push(`SF:${file}`);
  let lh = 0;
  for (const [ln, hits] of [...record.lines].sort(([a], [b]) => a - b)) {
    out.push(`DA:${ln},${hits}`);
    if (hits > 0) lh++;
  }
  out.push(`LF:${record.lines.size}`, `LH:${lh}`, 'end_of_record');
}
writeFileSync(join(coverageDir, 'lcov.info'), out.join('\n') + '\n');
writeFileSync(join(coverageDir, 'lcov.bun.info'), bunLcov);
writeFileSync(join(coverageDir, 'lcov.vitest.info'), vitestLcov);
if (!existsSync(join(coverageDir, 'lcov.info'))) process.exit(1);
