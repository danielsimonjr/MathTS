import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

// Slice 12 challenge (Refs #2484, Refs #1855): F1 of
// compat/docs/baseline/1855-07-issue-2484-s12-challenge.md.
const fixture = fileURLToPath(
  new URL('./linear-solve-all-2484-s12-challenge.mts', import.meta.url)
);

function containers(m: object): string[] {
  const call = (name: string, ...args: unknown[]): unknown => {
    const fn: unknown = Reflect.get(m, name);
    if (typeof fn !== 'function') throw new Error(`missing ${name}`);
    return fn(...args);
  };
  const A = [
    [4, 0],
    [1, 2],
  ];
  const out: unknown[] = [
    call('lsolveAll', call('matrix', A), [1, 2]),
    call('lsolveAll', A, [1, 2]),
    call('usolveAll', call('matrix', A), [1, 2]),
    call('usolveAll', A, [1, 2]),
  ];
  return out.map((r) => (Array.isArray(r) ? r.map((x) => String(call('typeOf', x))).join() : 'x'));
}

describe('lsolveAll/usolveAll declarations match mathjs 15.3.0 (Refs #2484)', () => {
  it('both runtimes return Matrix[] for a matrix system and Array[] for an array system', () => {
    const expected = ['DenseMatrix', 'Array', 'DenseMatrix', 'Array'];
    expect(containers(mathjs.create(mathjs.all))).toEqual(expected);
    expect(containers(create(all))).toEqual(expected);
  });

  it('the compat declarations accept the mathjs-declared containers', () => {
    const run = spawnSync(
      'bunx',
      [
        'tsc',
        '--ignoreConfig',
        '--noEmit',
        '--strict',
        '--module',
        'nodenext',
        '--moduleResolution',
        'nodenext',
        '--skipLibCheck',
        fixture,
      ],
      { encoding: 'utf8', timeout: 300_000 }
    );
    expect(run.stdout.split('\n').filter((l) => l.includes('error TS'))).toEqual([]);
  }, 300_000);
});
