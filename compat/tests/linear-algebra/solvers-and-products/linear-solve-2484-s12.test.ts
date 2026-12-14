import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

// Slice 12 (Refs #2484, Refs #1855): the lsolve/usolve/lusolve declarations
// claim the container that both runtimes return.
const invalid = fileURLToPath(new URL('./linear-solve-2484-s12-invalid.mts', import.meta.url));

function tscErrors(file: string): string[] {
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
      file,
    ],
    { encoding: 'utf8', timeout: 300_000 }
  );
  return run.stdout.split('\n').filter((l) => l.includes('error TS'));
}

function containers(m: object): string[] {
  const call = (name: string, ...args: unknown[]): unknown => {
    const fn: unknown = Reflect.get(m, name);
    if (typeof fn !== 'function') throw new Error(`missing ${name}`);
    return fn(...args);
  };
  const typeOf = (x: unknown): unknown => call('typeOf', x);
  const A = [
    [1, 2],
    [3, 4],
  ];
  const U = [
    [1, 2],
    [0, 4],
  ];
  const M = call('matrix', A);
  const b = call('matrix', [1, 2]);
  return [
    call('lsolve', A, [1, 2]),
    call('lsolve', A, b),
    call('lsolve', M, [1, 2]),
    call('usolve', U, b),
    call('usolve', call('matrix', U), [1, 2]),
    call('lusolve', A, [1, 2]),
    call('lusolve', A, b),
    call('lusolve', M, [1, 2]),
    call('lusolve', call('lup', A), [1, 2]),
  ].map((x) => String(typeOf(x)));
}

describe('lsolve/usolve/lusolve declarations match mathjs 15.3.0 (Refs #2484)', () => {
  it('returns the declared container in both runtimes', () => {
    const expected = [
      'Array',
      'Array',
      'DenseMatrix',
      'Array',
      'DenseMatrix',
      'Array',
      'Array',
      'DenseMatrix',
      'DenseMatrix',
    ];
    expect(containers(mathjs.create(mathjs.all))).toEqual(expected);
    expect(containers(create(all))).toEqual(expected);
  });

  it('rejects containers and calls that neither runtime gives', () => {
    const lines = readFileSync(invalid, 'utf8').split('\n');
    const expected = lines.flatMap((l, i) => (l.includes('// INVALID') ? [i + 1] : []));
    const errored = new Set(tscErrors(invalid).map((l) => Number(/\((\d+),/.exec(l)?.[1])));
    expect(expected.filter((line) => !errored.has(line))).toEqual([]);
  }, 300_000);
});
