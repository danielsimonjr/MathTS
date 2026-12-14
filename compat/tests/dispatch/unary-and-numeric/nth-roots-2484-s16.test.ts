import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

// Slice 16 (Refs #2484, Refs #1855): `nthRoots` declares the Complex array that
// both runtimes return, instead of `unknown`.
const fixtures = [
  '../../nth-roots-2484-s16-type-consumer.mts',
  '../../nth-roots-2484-s16-invalid.mts',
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

function results(m: object): string[][] {
  const call = (name: string, ...args: unknown[]): unknown => {
    const fn: unknown = Reflect.get(m, name);
    if (typeof fn !== 'function') throw new Error(`missing ${name}`);
    return fn(...args);
  };
  const kinds = (v: unknown): string[] =>
    Array.isArray(v) ? v.map((x) => String(call('typeOf', x))) : [String(call('typeOf', v))];
  return [
    kinds(call('nthRoots', 8, 3)),
    kinds(call('nthRoots', call('bignumber', 8), 3)),
    kinds(call('nthRoots', call('fraction', 1, 4), 2)),
    kinds(call('nthRoots', '16', 4)),
    kinds(call('nthRoots', call('complex', 1, 1))),
  ];
}

describe('nthRoots declaration matches mathjs 15.3.0 (Refs #2484)', () => {
  it('returns a Complex array in both runtimes', () => {
    const expected = [
      ['Complex', 'Complex', 'Complex'],
      ['Complex', 'Complex', 'Complex'],
      ['Complex', 'Complex'],
      ['Complex', 'Complex', 'Complex', 'Complex'],
      ['Complex', 'Complex'],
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
