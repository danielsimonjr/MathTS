import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

// Slice 18 (Refs #2484, Refs #1855): `fraction(string, number)`, `rationalize`
// and `splitUnit` declare the results that both runtimes return.
const fixtures = [
  '../reflection-and-types/symbolic-unit-chain-2484-s18-type-consumer.mts',
  '../reflection-and-types/symbolic-unit-chain-2484-s18-invalid.mts',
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
  const chain = (value: unknown): Record<string, (...args: unknown[]) => unknown> => {
    const c: unknown = call('chain', value);
    if (typeof c !== 'object' || c === null) throw new Error('chain');
    return new Proxy(
      {},
      {
        get: (_t, key) => {
          const f: unknown = Reflect.get(c, key);
          if (typeof f !== 'function') throw new Error(`missing chain ${String(key)}`);
          return (...args: unknown[]) => Reflect.apply(f, c, args);
        },
      }
    );
  };
  const kind = (v: unknown): string => String(call('typeOf', v));
  const done = (v: unknown): unknown => {
    if (typeof v !== 'object' || v === null) throw new Error('chain result');
    const f: unknown = Reflect.get(v, 'done');
    if (typeof f !== 'function') throw new Error('done');
    return Reflect.apply(f, v, []);
  };
  const ctor = (v: unknown): string =>
    typeof v === 'object' && v !== null ? v.constructor.name : typeof v;
  const unit = call('unit', '1.5 ft');
  const details = call('rationalize', 'x/2+1', true);
  return [
    [kind(call('fraction', '3', 2)), kind(done(chain('123').fraction(2)))],
    [ctor(done(chain('1.23').rationalize())), ctor(call('rationalize', 'x/2+1', {}, false))],
    [ctor(details), String(Array.isArray(Reflect.get(Object(details), 'variables')))],
    [kind(call('splitUnit', unit, ['ft', 'inch'])), kind(done(chain(unit).splitUnit([])))],
  ];
}

describe('fraction, rationalize and splitUnit declarations match mathjs 15.3.0 (Refs #2484)', () => {
  it('gives the declared kinds in both runtimes', () => {
    const expected = [
      ['Fraction', 'Fraction'],
      ['ConstantNode', 'OperatorNode'],
      ['Object', 'true'],
      ['Array', 'Array'],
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
