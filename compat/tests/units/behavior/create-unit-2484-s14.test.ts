import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../src/index.js';

// Slice 14 (Refs #2484, Refs #1855): instance `createUnit` declares the `Unit`
// that both runtimes return, instead of `unknown`.
const fixtures = [
  '../reflection-and-types/create-unit-2484-s14-type-consumer.mts',
  '../reflection-and-types/create-unit-2484-s14-invalid.mts',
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

function units(m: object): boolean[] {
  const call = (name: string, ...args: unknown[]): unknown => {
    const fn: unknown = Reflect.get(m, name);
    if (typeof fn !== 'function') throw new Error(`missing ${name}`);
    return fn(...args);
  };
  return [
    call('createUnit', 's14a'),
    call('createUnit', 's14b', '2 m', { override: false }),
    call('createUnit', 's14c', { definition: '3 m', aliases: ['s14cs'] }),
    call('createUnit', { s14d: '4 m', s14e: { definition: '5 m' } }),
    call('createUnit', 's14f', call('unit', '6 m')),
  ].map((u) => call('isUnit', u) === true);
}

describe('createUnit declarations match mathjs 15.3.0 (Refs #2484)', () => {
  it('returns a Unit in both runtimes', () => {
    const expected = [true, true, true, true, true];
    expect(units(mathjs.create(mathjs.all))).toEqual(expected);
    expect(units(create(all))).toEqual(expected);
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
