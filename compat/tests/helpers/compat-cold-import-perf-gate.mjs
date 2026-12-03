/** Compare cold imports of the compatibility entry and its native functions backend. */
import { spawnSync } from 'node:child_process';
import { isolatedPerfGateChildEnv } from '../../../tools/test/perf-gate-spawn.mjs';
import {
  loadGateConfig,
  reportGate,
  wallClockAbGate,
} from '../../../tools/test/wall-clock-perf-gate.mjs';

const gate = loadGateConfig('compat-cold-import');
const env = isolatedPerfGateChildEnv();
const importEntry = (entry) => () => {
  const child = spawnSync(
    process.execPath,
    ['--input-type=module', '--eval', 'await import(process.argv[1])', entry.href],
    { env, encoding: 'utf8', timeout: 15_000 }
  );
  if (child.error) throw child.error;
  if (child.status !== 0) {
    throw new Error(`Cold import of ${entry.href} failed: ${child.stderr}`);
  }
};

const native = new URL('../../../functions/dist/index.js', import.meta.url);
const compat = new URL('../../dist/index.js', import.meta.url);
// Each arm is a fresh Node process. One pair warms the filesystem cache.
const result = wallClockAbGate(importEntry(native), importEntry(compat), {
  ...gate,
  skipSymmetricWarmup: true,
  fullWarmupPairs: 1,
});
reportGate(gate, result);
