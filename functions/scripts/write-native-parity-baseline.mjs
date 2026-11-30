#!/usr/bin/env node
/**
 * Regenerate the native-parity baselines in `tests/native-parity/baseline/`.
 *
 * Runs the native-parity suites with `NATIVE_PARITY_WRITE=1`, one file at a time (the three
 * signature shards merge their entries into one file), on the runtime that starts this
 * script. Review the diff: an entry that disappears is a fixed gap; a new `value-differs` or
 * `kind-differs` entry needs a verdict in `tests/native-parity/verdicts.ts` before the gate
 * passes again.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(pkgDir, 'package.json'));
const vitest = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs');

const result = spawnSync(
  process.execPath,
  [vitest, 'run', 'tests/native-parity', '--fileParallelism=false'],
  { cwd: pkgDir, stdio: 'inherit', env: { ...process.env, NATIVE_PARITY_WRITE: '1' } }
);
process.exit(result.status ?? 1);
