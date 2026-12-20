#!/usr/bin/env node
/**
 * Build of `@danielsimonjr/mathts-statistics`: the facade (`index`), the compat entry
 * (`internal`) and the native statistics kernels (`native`), then their declarations.
 * The facade declarations resolve the `@danielsimonjr/mathts-functions` peer through
 * `src/functions-peer-stub.d.ts` (see `tsconfig.dts.json`), because this package builds first.
 *
 *   node scripts/build.mjs          build
 *   node scripts/build.mjs --prod   build with minified bundles
 */
import { spawnSync } from 'node:child_process';

const prod = process.argv.includes('--prod');
const entries = ['src/index.ts', 'src/internal.ts', 'src/native.ts'];
const steps = [
  ['bunx', ['tsdown', ...entries, '--format', 'esm', ...(prod ? ['--minify'] : [])]],
  ['bunx', ['tsc', '-p', 'tsconfig.dts.json']],
  ['bunx', ['tsc', '-p', 'tsconfig.kernels-dts.json']],
  ['node', ['../tools/ensure-js-sourcemaps.mjs']],
];
for (const [command, args] of steps) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
