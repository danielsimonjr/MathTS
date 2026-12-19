/**
 * Native-parity work package 8 (#1860): `config({ randomSeed })` reseeds the native generator.
 *
 * Before, `random`, `randomInt` and `pickRandom` drew from one module-level generator seeded
 * from the clock, and nothing connected it to the config: `config({ randomSeed: 'a' })` left
 * the sequence where it was, and `runWithConfig({ randomSeed }, fn)` had no effect.
 *
 * Now the generator follows the live config. `config({ randomSeed })` restarts the
 * process-wide sequence (also when the seed is the one already set), `null` returns to an
 * unseeded generator, and a `runWithConfig` overlay that sets `randomSeed` draws from its own
 * generator, fresh on every entry, without moving the process-wide sequence.
 */
import { invokeRuntime } from '../helpers/runtime-call.js';
import { afterEach, describe, it, expect } from 'vitest';
import {
  chain,
  config,
  evaluate,
  matrix,
  pickRandom,
  random,
  randomInt,
  runWithConfig,
  seedProbabilityRng,
} from '../../src/index.js';

afterEach(() => {
  config({ randomSeed: null });
});

/** One draw of every form: scalar, ranged, sized (Array and Matrix), integer, picks. */
function draws(): unknown[] {
  return [
    random(),
    random(5),
    random(2, 3),
    random([2, 3]),
    (random(matrix([2, 2])) as { toArray(): unknown }).toArray(),
    random([2], 10, 20),
    randomInt(10),
    randomInt(-5, 5),
    randomInt([3], 0, 100),
    pickRandom([1, 2, 3, 4, 5, 6, 7, 8]),
    pickRandom([1, 2, 3, 4, 5, 6, 7, 8], 4),
    pickRandom(['a', 'b', 'c'], 5, [1, 2, 3]),
    // The declared overloads take a core `Matrix`; `matrix()` declares its own Matrix type.
    (pickRandom as (values: unknown) => unknown)(
      matrix([
        [1, 2],
        [3, 4],
      ])
    ),
    evaluate('random()'),
    evaluate('randomInt(1, 1000)'),
    // `chain` declares no method list; this is the one call through it.
    (invokeRuntime(chain, [3]) as { random(): { done(): unknown } }).random().done(),
  ];
}

function scalars(n: number): number[] {
  return Array.from({ length: n }, () => random() as number);
}

describe('config({ randomSeed }) makes the native generator reproducible', () => {
  it('the same seed gives the same sequence in every form', () => {
    config({ randomSeed: 'seed-a' });
    const a = draws();
    config({ randomSeed: 'seed-b' });
    const b = draws();
    config({ randomSeed: 'seed-a' });
    expect(draws()).toEqual(a);
    expect(b).not.toEqual(a);
  });

  it('setting the seed that is already set restarts the sequence', () => {
    config({ randomSeed: 'again' });
    const first = scalars(5);
    expect(scalars(5)).not.toEqual(first);
    config({ randomSeed: 'again' });
    expect(scalars(5)).toEqual(first);
  });

  it('a number seed is the seed of its string', () => {
    config({ randomSeed: '42' });
    const text = scalars(3);
    invokeRuntime(config, { randomSeed: 42 });
    expect(scalars(3)).toEqual(text);
  });

  it('null returns to an unseeded generator', () => {
    config({ randomSeed: null });
    const a = scalars(8);
    config({ randomSeed: null });
    expect(scalars(8)).not.toEqual(a);
    expect(config().randomSeed).toBeNull();
  });

  it('draws are in their documented ranges', () => {
    config({ randomSeed: 'ranges' });
    let outside = 0;
    for (let i = 0; i < 2000; i++) {
      const r = random() as number;
      const s = random(2, 3) as number;
      if (!(r >= 0 && r < 1 && s >= 2 && s < 3)) outside++;
    }
    expect(outside).toBe(0);
  });

  it('a large sized draw is reproducible (no worker path is taken)', () => {
    config({ randomSeed: 'large' });
    const a = random([200, 300]) as number[][];
    config({ randomSeed: 'large' });
    expect(random([200, 300])).toEqual(a);
  });

  it('seedProbabilityRng still seeds the process-wide generator', () => {
    config({ randomSeed: 'cfg' });
    seedProbabilityRng('direct');
    const a = scalars(4);
    seedProbabilityRng('direct');
    expect(scalars(4)).toEqual(a);
    // The config seed was not changed by seedProbabilityRng, so it does not take over.
    config({ randomSeed: 'direct' });
    expect(scalars(4)).toEqual(a);
  });
});

describe('runWithConfig({ randomSeed }, fn)', () => {
  it('gives the same sequence on every entry and leaves the process-wide sequence alone', () => {
    config({ randomSeed: 'process' });
    const reference = scalars(4);
    config({ randomSeed: 'overlay' });
    const overlayReference = scalars(3);

    config({ randomSeed: 'process' });
    const p1 = random();
    const o1 = runWithConfig({ randomSeed: 'overlay' }, () => scalars(3));
    const p2 = random();
    const o2 = runWithConfig({ randomSeed: 'overlay' }, () => scalars(3));
    const p34 = scalars(2);

    expect(o1).toEqual(overlayReference);
    expect(o2).toEqual(overlayReference);
    expect([p1, p2, ...p34]).toEqual(reference);
  });

  it('every form of draw uses the overlay generator', () => {
    const a = runWithConfig({ randomSeed: 'forms' }, draws);
    expect(runWithConfig({ randomSeed: 'forms' }, draws)).toEqual(a);
    config({ randomSeed: 'forms' });
    expect(draws()).toEqual(a);
  });

  it('an overlay without randomSeed draws from the process-wide generator', () => {
    config({ randomSeed: 'shared' });
    const reference = scalars(3);
    config({ randomSeed: 'shared' });
    const a = random();
    const b = runWithConfig({ number: 'number' }, () => random());
    const c = random();
    expect([a, b, c]).toEqual(reference);
  });

  it('an overlay with randomSeed null is unseeded and does not move the process sequence', () => {
    config({ randomSeed: 'outer' });
    const reference = scalars(2);
    config({ randomSeed: 'outer' });
    const a = random();
    const o1 = runWithConfig({ randomSeed: null }, () => scalars(4));
    const o2 = runWithConfig({ randomSeed: null }, () => scalars(4));
    const b = random();
    expect(o1).not.toEqual(o2);
    expect([a, b]).toEqual(reference);
  });

  it('a nested overlay with its own seed starts fresh and the outer one resumes', () => {
    const outerAlone = runWithConfig({ randomSeed: 'outer' }, () => scalars(2));
    const innerAlone = runWithConfig({ randomSeed: 'inner' }, () => scalars(2));
    const [x, inner, y] = runWithConfig({ randomSeed: 'outer' }, () => [
      random(),
      runWithConfig({ randomSeed: 'inner' }, () => scalars(2)),
      random(),
    ]);
    expect([x, y]).toEqual(outerAlone);
    expect(inner).toEqual(innerAlone);
  });

  it('the overlay generator is released when fn throws', () => {
    config({ randomSeed: 'throws' });
    const reference = scalars(2);
    config({ randomSeed: 'throws' });
    const a = random();
    expect(() =>
      runWithConfig({ randomSeed: 'x' }, () => {
        random();
        throw new Error('boom');
      })
    ).toThrow('boom');
    expect([a, random()]).toEqual(reference);
  });
});

describe('statistical sanity of the seeded generator', () => {
  it('random() is uniform on [0, 1) (chi-square, 20 bins, 100k draws)', () => {
    config({ randomSeed: 'uniformity' });
    const n = 100_000;
    const bins = new Array<number>(20).fill(0);
    let sum = 0;
    let outside = 0;
    for (let i = 0; i < n; i++) {
      const r = random() as number;
      if (!(r >= 0 && r < 1)) outside++;
      bins[Math.floor(r * 20)]++;
      sum += r;
    }
    expect(outside).toBe(0);
    const expected = n / 20;
    const chi2 = bins.reduce((acc, o) => acc + (o - expected) ** 2 / expected, 0);
    // 19 degrees of freedom: the 0.999 quantile is 43.82.
    expect(chi2).toBeLessThan(43.82);
    // Mean 1/2 with standard error sqrt(1/12/n) = 9.1e-4; allow 5 standard errors.
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(5 * Math.sqrt(1 / 12 / n));
  });

  it('randomInt(min, max) covers min..max-1 and never max', () => {
    config({ randomSeed: 'ints' });
    const seen = new Map<number, number>();
    for (let i = 0; i < 20_000; i++) {
      const k = randomInt(3, 7) as number;
      seen.set(k, (seen.get(k) ?? 0) + 1);
    }
    expect([...seen.keys()].sort()).toEqual([3, 4, 5, 6]);
    for (const count of seen.values()) expect(Math.abs(count - 5000)).toBeLessThan(400);
    let outside = 0;
    for (let i = 0; i < 2000; i++) {
      const k = randomInt(5) as number;
      if (!(Number.isInteger(k) && k >= 0 && k < 5)) outside++;
    }
    expect(outside).toBe(0);
  });

  it('pickRandom respects the weights', () => {
    config({ randomSeed: 'weights' });
    const picks = pickRandom(['a', 'b', 'c'], 30_000, [1, 0, 3]) as string[];
    const count = (v: string): number => picks.filter((p) => p === v).length;
    expect(count('b')).toBe(0);
    // P(c) = 3/4: standard error sqrt(0.75 * 0.25 / 30000) = 0.0025; allow 5.
    expect(Math.abs(count('c') / 30_000 - 0.75)).toBeLessThan(0.0125);
  });
});
