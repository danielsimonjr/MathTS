#!/usr/bin/env node
/**
 * Regenerate the native-parity baselines in `tests/native-parity/baseline/`.
 *
 * Runs the native-parity suites with `NATIVE_PARITY_WRITE=1`, one file at a time (the three
 * signature shards merge their entries into one file), on the runtime that starts this
 * script. Review the diff: an entry that disappears is a fixed gap; a new `value-differs` or
 * `kind-differs` entry needs a verdict in `tests/native-parity/verdicts.ts` before the gate
 * passes again.
 *
 * With arguments, only the named suites run, so only their baselines are rewritten:
 *
 *   node scripts/write-native-parity-baseline.mjs docs-examples config-sweep options
 *
 * Each argument is a test-file prefix under `tests/native-parity/` (`config-sweep` runs both
 * `config-sweep-*.test.ts` shards). `--pass2` names the five pass-2 suites (docs-examples,
 * config-sweep, class-behaviour, options, syntax), whose baselines are separate files, so the
 * pass-1 baselines (`signatures.json`, `surface.json`, `features.json`) are left alone. Run it
 * with plain `node` from `functions/`.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(pkgDir, 'package.json'));
const vitest = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs');

const PASS2 = ['docs-examples', 'config-sweep', 'class-behaviour', 'options', 'syntax'];
const names = process.argv.slice(2).flatMap((a) => (a === '--pass2' ? PASS2 : [a]));
const filters =
  names.length === 0 ? ['tests/native-parity'] : names.map((n) => `tests/native-parity/${n}`);

const result = spawnSync(process.execPath, [vitest, 'run', ...filters, '--fileParallelism=false'], {
  cwd: pkgDir,
  stdio: 'inherit',
  env: { ...process.env, NATIVE_PARITY_WRITE: '1' },
});
process.exit(result.status ?? 1);
