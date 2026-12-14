import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, bignumber, create } from '../../../src/index.js';

// Slice 16 challenge (Refs #2484, Refs #1855): CompatNthRoots intersects the
// precise signature with `typeof nthRoots`, so the native overloads still accept
// arguments that mathjs 15.3.0 declares invalid and both runtimes throw on.
const fixture = fileURLToPath(
  new URL('../../nth-roots-2484-s16-challenge-invalid.mts', import.meta.url)
);

function tscErrorLines(file: string): Set<number> {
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
  return new Set(
    run.stdout
      .split('\n')
      .filter((l) => l.includes('error TS'))
      .map((l) => Number(/\((\d+),/.exec(l)?.[1]))
  );
}

describe('nthRoots argument types match mathjs 15.3.0 (Refs #2484)', () => {
  it('both runtimes throw for array, bigint and BigNumber-root arguments', () => {
    const call = (m: object, ...args: unknown[]): unknown => {
      const fn: unknown = Reflect.get(m, 'nthRoots');
      if (typeof fn !== 'function') throw new Error('missing nthRoots');
      return fn(...args);
    };
    const mj = mathjs.create(mathjs.all);
    const cm = create(all);
    for (const [lib, big] of [
      [mj, mathjs.bignumber(2)],
      [cm, bignumber(2)],
    ] as const) {
      expect(() => call(lib, [4, 9], 2)).toThrow(/Unexpected type of argument/);
      expect(() => call(lib, 4n, 2)).toThrow(/Unexpected type of argument/);
      expect(() => call(lib, 4, big)).toThrow(/Unexpected type of argument/);
    }
  });

  it('rejects the invalid arguments at type level', () => {
    const lines = readFileSync(fixture, 'utf8').split('\n');
    const expected = lines.flatMap((l, i) => (l.includes('// INVALID') ? [i + 1] : []));
    const errored = tscErrorLines(fixture);
    expect(expected.filter((line) => !errored.has(line))).toEqual([]);
  }, 300_000);
});
