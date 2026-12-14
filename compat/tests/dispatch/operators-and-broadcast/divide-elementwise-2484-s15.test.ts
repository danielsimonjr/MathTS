import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

// Slice 15 (Refs #2484, Refs #1855): `divide`, `dotDivide`, `dotMultiply` and
// `dotPow` declare the results that both runtimes return, instead of `unknown`.
const fixtures = [
  '../../divide-elementwise-2484-s15-type-consumer.mts',
  '../../divide-elementwise-2484-s15-invalid.mts',
].map((file) => fileURLToPath(new URL(file, import.meta.url)));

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

function results(m: object): string[] {
  const call = (name: string, ...args: unknown[]): unknown => {
    const fn: unknown = Reflect.get(m, name);
    if (typeof fn !== 'function') throw new Error(`missing ${name}`);
    return fn(...args);
  };
  const kind = (v: unknown): string => String(call('typeOf', v));
  const matrix = call('matrix', [
    [1, 2],
    [3, 4],
  ]);
  return [
    kind(call('divide', call('unit', '3 m'), call('unit', '1 s'))),
    kind(call('divide', call('unit', '3 m'), call('unit', '1 m'))),
    kind(call('divide', call('unit', '3 m'), 6)),
    kind(call('divide', 6, call('unit', '2 s'))),
    kind(call('divide', [1, 2, 3], 6)),
    kind(call('dotDivide', 1, 2)),
    kind(call('dotMultiply', 2, call('unit', '2 m'))),
    kind(call('dotPow', -8, 1 / 3)),
    kind(call('dotDivide', matrix, 2)),
    kind(call('dotPow', 2, matrix)),
    kind(call('dotMultiply', [[1, 2]], matrix)),
  ];
}

describe('divide and element-wise declarations match mathjs 15.3.0 (Refs #2484)', () => {
  it('gives the declared result kinds in both runtimes', () => {
    const expected = [
      'Unit',
      'number',
      'Unit',
      'Unit',
      'Array',
      'number',
      'Unit',
      'Complex',
      'DenseMatrix',
      'DenseMatrix',
      'DenseMatrix',
    ];
    expect(results(mathjs.create(mathjs.all))).toEqual(expected);
    expect(results(create(all))).toEqual(expected);
  });

  it('accepts the mathjs forms', () => {
    expect(tscErrors(fixtures[0])).toEqual([]);
  }, 300_000);

  it('rejects results and arguments that neither runtime gives', () => {
    const lines = readFileSync(fixtures[1], 'utf8').split('\n');
    const expected = lines.flatMap((l, i) => (l.includes('// INVALID') ? [i + 1] : []));
    const errored = new Set(tscErrors(fixtures[1]).map((l) => Number(/\((\d+),/.exec(l)?.[1])));
    expect(expected.filter((line) => !errored.has(line))).toEqual([]);
  }, 300_000);
});
