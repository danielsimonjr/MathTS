import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../../../src/index.js';

// Slice 17 challenge F1 (Refs #2484, Refs #1855): chain `index` takes no
// arguments in the mathjs 15.3.0 declaration, and both runtimes throw when
// one is given; compat declares `(...ranges: unknown[])`.
const fixture = fileURLToPath(
  new URL('./conversion-chain-2484-s17-challenge-invalid.mts', import.meta.url)
);

function message(m: object): string {
  const chainFn: unknown = Reflect.get(m, 'chain');
  if (typeof chainFn !== 'function') throw new Error('chain');
  const c: unknown = chainFn([1, 2]);
  if (typeof c !== 'object' || c === null) throw new Error('chain value');
  const index: unknown = Reflect.get(c, 'index');
  if (typeof index !== 'function') throw new Error('index');
  try {
    Reflect.apply(index, c, [0]);
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  return 'no error';
}

describe('chain index with arguments (Refs #2484)', () => {
  it('throws the same error in both runtimes', () => {
    const expected =
      'chain function index cannot match rest parameter between chain value and additional arguments.';
    expect(message(mathjs.create(mathjs.all))).toBe(expected);
    expect(message(create(all))).toBe(expected);
  });

  it('rejects arguments at the type level', () => {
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
    const errored = new Set(
      run.stdout
        .split('\n')
        .filter((l) => l.includes('error TS'))
        .map((l) => Number(/\((\d+),/.exec(l)?.[1]))
    );
    const lines = readFileSync(fixture, 'utf8').split('\n');
    const expected = lines.flatMap((l, i) => (l.includes('// INVALID') ? [i + 1] : []));
    expect(expected.filter((line) => !errored.has(line))).toEqual([]);
  }, 300_000);
});
