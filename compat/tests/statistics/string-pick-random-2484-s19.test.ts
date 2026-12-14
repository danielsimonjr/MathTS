import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../src/index.js';

// Slice 19 (Refs #2484, Refs #1855): `string` of an array and the chain
// `pickRandom(count)` declare the results that both runtimes return.
const fixtures = [
  './string-pick-random-2484-s19-type-consumer.mts',
  './string-pick-random-2484-s19-invalid.mts',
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
  const chained = (value: unknown, method: string, ...args: unknown[]): unknown => {
    const c: unknown = call('chain', value);
    if (typeof c !== 'object' || c === null) throw new Error('chain');
    const f: unknown = Reflect.get(c, method);
    if (typeof f !== 'function') throw new Error(`missing chain ${method}`);
    const next: unknown = Reflect.apply(f, c, args);
    if (typeof next !== 'object' || next === null) throw new Error('chain result');
    const done: unknown = Reflect.get(next, 'done');
    if (typeof done !== 'function') throw new Error('done');
    return Reflect.apply(done, next, []);
  };
  const shape = (v: unknown): string =>
    Array.isArray(v) ? `[${v.map(shape).join(',')}]` : typeof v;
  return [
    shape(call('string', [1, 2, 3])),
    shape(call('string', [[1, 2]])),
    shape(call('string', 1)),
    shape(chained([1, 2, 3], 'string')),
    shape(chained([1, 2, 3], 'pickRandom', 2)),
    shape(chained([1, 2, 3], 'pickRandom')),
  ];
}

describe('string and chain pickRandom declarations match mathjs 15.3.0 (Refs #2484)', () => {
  it('gives the declared shapes in both runtimes', () => {
    const expected = [
      '[string,string,string]',
      '[[string,string]]',
      'string',
      '[string,string,string]',
      '[number,number]',
      'number',
    ];
    expect(results(mathjs.create(mathjs.all))).toEqual(expected);
    expect(results(create(all))).toEqual(expected);
  });

  it('accepts the mathjs forms', () => {
    expect(tscErrors(fixtures[0])).toEqual([]);
  }, 300_000);

  it('rejects results that neither runtime gives', () => {
    const lines = readFileSync(fixtures[1], 'utf8').split('\n');
    const expected = lines.flatMap((l, i) => (l.includes('// INVALID') ? [i + 1] : []));
    const errored = new Set(tscErrors(fixtures[1]).map((l) => Number(/\((\d+),/.exec(l)?.[1])));
    expect(expected.filter((line) => !errored.has(line))).toEqual([]);
  }, 300_000);
});
