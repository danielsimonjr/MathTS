import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

// Slice 15 challenge (Refs #2484, Refs #1855): pins mathjs 15.3.0 result types for
// SparseMatrix, Matrix-by-Unit and Complex element-wise operands.
const fixture = fileURLToPath(
  new URL('../../divide-elementwise-2484-s15-challenge-type-consumer.mts', import.meta.url)
);

function kinds(m: object): string[] {
  const call = (name: string, ...args: unknown[]): unknown => {
    const fn: unknown = Reflect.get(m, name);
    if (typeof fn !== 'function') throw new Error(`missing ${name}`);
    return fn(...args);
  };
  return [
    call('dotMultiply', call('sparse', [[1, 0]]), 2),
    call('dotDivide', call('matrix', [[1, 2]]), call('unit', '1 m')),
    call('dotPow', call('complex', 1, 1), 2),
  ].map((v) => String(call('typeOf', v)));
}

describe('element-wise declarations, challenge (Refs #2484)', () => {
  it('both runtimes return the operand kind', () => {
    const expected = ['SparseMatrix', 'DenseMatrix', 'Complex'];
    expect(kinds(mathjs.create(mathjs.all))).toEqual(expected);
    expect(kinds(create(all))).toEqual(expected);
  });

  it('declares the operand kind, as mathjs does', () => {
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
