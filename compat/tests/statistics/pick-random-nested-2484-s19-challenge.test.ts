import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as mathjs from 'mathjs';
import { all, create } from '../../src/index.js';

// Slice 19 challenge F1 (Refs #2484, Refs #1855): `chain(nested).pickRandom()`
// holds a scalar in both runtimes; compat types it as the row array.
const fixture = fileURLToPath(
  new URL('./pick-random-nested-2484-s19-challenge-type-consumer.mts', import.meta.url)
);

function pick(m: object): unknown {
  const chain: unknown = Reflect.get(m, 'chain');
  if (typeof chain !== 'function') throw new Error('chain');
  const c: unknown = chain([
    [1, 2],
    [3, 4],
  ]);
  if (typeof c !== 'object' || c === null) throw new Error('chain value');
  const f: unknown = Reflect.get(c, 'pickRandom');
  if (typeof f !== 'function') throw new Error('pickRandom');
  const next: unknown = Reflect.apply(f, c, []);
  if (typeof next !== 'object' || next === null) throw new Error('next');
  const done: unknown = Reflect.get(next, 'done');
  if (typeof done !== 'function') throw new Error('done');
  return Reflect.apply(done, next, []);
}

describe('chain pickRandom of a nested array (Refs #2484)', () => {
  it('holds a number in both runtimes', () => {
    expect(typeof pick(mathjs.create(mathjs.all))).toBe('number');
    expect(typeof pick(create(all))).toBe('number');
  });

  it('is typed as the held scalar', () => {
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
