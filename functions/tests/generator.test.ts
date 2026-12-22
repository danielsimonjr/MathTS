/**
 * Public-surface & NumPy 2.5.5 reference stream tests for `@danielsimonjr/mathts-functions`
 * random Generator API (GitHub issue #1682 / STAT-3).
 *
 * Verifies every new export is reachable from the `@danielsimonjr/mathts-functions` barrel,
 * pins the first 10 outputs of `defaultRng(0)`, `SeedSequence(0).generateState`, and `spawn`
 * from `statistics/tests/random-gen-1682-ref.json`, and asserts strict isolation from the
 * mathjs-pinned `random` / `randomInt` / `pickRandom` stream.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  SeedSequence,
  BitGenerator,
  PCG64,
  PCG64DXSM,
  MT19937,
  Philox,
  SFC64,
  MRG32k3a,
  Generator,
  defaultRng,
  RandStream,
  rng,
  rand,
  randn,
  randi,
  randperm,
  randomVariate,
  randomComplex,
  randomGeneratorState,
  randomPermutation,
  randomSeeding,
  randomInstance,
  randomWord,
  normalDist,
  seedProbabilityRng,
  random,
  randomInt,
  pickRandom,
} from '../src/index.js';

interface GeneratorRef {
  meta: { numpy: string; scipy: string };
  seedSequence: {
    s0_u32_8: number[];
    s0_u64_4: string[];
    s0_spawn3: Array<{ spawnKey: number[]; u32_4: number[] }>;
  };
  generatorCore: {
    random_f64_10: number[];
    standard_normal_10: number[];
    standard_exponential_10: number[];
    spawn3_random5: number[][];
  };
  matlab: {
    twister_default_6: number[];
  };
}

const REF: GeneratorRef = JSON.parse(
  readFileSync(
    new URL('../../statistics/tests/random-generators/random-gen-1682-ref.json', import.meta.url),
    'utf8'
  )
);

describe('@danielsimonjr/mathts-functions Generator API (#1682)', () => {
  it('re-exports all 23 random-generator symbols from the functions barrel', () => {
    expect(typeof SeedSequence).toBe('function');
    expect(typeof BitGenerator).toBe('function');
    expect(typeof PCG64).toBe('function');
    expect(typeof PCG64DXSM).toBe('function');
    expect(typeof MT19937).toBe('function');
    expect(typeof Philox).toBe('function');
    expect(typeof SFC64).toBe('function');
    expect(typeof MRG32k3a).toBe('function');
    expect(typeof Generator).toBe('function');
    expect(typeof defaultRng).toBe('function');
    expect(typeof RandStream).toBe('function');
    expect(typeof rng).toBe('function');
    expect(typeof rand).toBe('function');
    expect(typeof randn).toBe('function');
    expect(typeof randi).toBe('function');
    expect(typeof randperm).toBe('function');
    expect(typeof randomVariate).toBe('function');
    expect(typeof randomComplex).toBe('function');
    expect(typeof randomGeneratorState).toBe('function');
    expect(typeof randomPermutation).toBe('function');
    expect(typeof randomSeeding).toBe('function');
    expect(typeof randomInstance).toBe('function');
    expect(typeof randomWord).toBe('function');
  });

  it('pins NumPy 2.5.5 defaultRng(0), SeedSequence(0).generateState, and spawn streams', () => {
    expect(REF.meta.numpy).toBe('2.5.5');
    expect(Array.from(new SeedSequence(0).generateState(8, 'uint32'))).toEqual(
      REF.seedSequence.s0_u32_8
    );
    expect(Array.from(new SeedSequence(0).generateState(4, 'uint64')).map(String)).toEqual(
      REF.seedSequence.s0_u64_4
    );
    expect(Array.from(defaultRng(0).random(10))).toEqual(REF.generatorCore.random_f64_10);

    const children = defaultRng(0).spawn(3);
    expect(children.map((c) => Array.from(c.random(5)))).toEqual(REF.generatorCore.spawn3_random5);

    const sn = defaultRng(0).standardNormal(10);
    expect(sn).toBeInstanceOf(Float64Array);
    if (sn instanceof Float64Array) {
      for (let i = 0; i < 10; i++) {
        expect(Math.abs(sn[i] - REF.generatorCore.standard_normal_10[i])).toBeLessThan(1e-14);
      }
    }
    const se = defaultRng(0).standardExponential(10);
    expect(se).toBeInstanceOf(Float64Array);
    if (se instanceof Float64Array) {
      for (let i = 0; i < 10; i++) {
        expect(Math.abs(se[i] - REF.generatorCore.standard_exponential_10[i])).toBeLessThan(1e-14);
      }
    }
  });

  it('supports MATLAB rng/rand/randn/randi/randperm and Wolfram wrappers without altering mathjs random', () => {
    const saved = rng('default');
    try {
      expect(rand(1, 6)).toEqual([REF.matlab.twister_default_6]);
      expect(Array.isArray(randn(2, 2))).toBe(true);
      expect(randperm(6).length).toBe(6);
      const rInt = randi(10);
      expect(typeof rInt).toBe('number');
      expect(Number(rInt)).toBeGreaterThanOrEqual(1);
      expect(Number(rInt)).toBeLessThanOrEqual(10);
    } finally {
      rng(saved);
    }

    // Wolfram wrappers
    const draw = randomVariate(normalDist(10, 2), 4, { seed: 42 });
    expect(draw).toBeInstanceOf(Float64Array);
    expect(randomComplex(undefined, undefined, { seed: 1 })).toBeDefined();
    expect(randomPermutation(5, { seed: 1 }).degree).toBe(5);
    expect(typeof randomWord({ seed: 1 })).toBe('string');
    expect(
      randomInstance({ variables: { x: [0, 1] }, constraints: [(v) => v.x > 0.5] }, { seed: 1 })
        .values.x
    ).toBeGreaterThan(0.5);
    const st = randomGeneratorState(defaultRng(0));
    expect(st.method).toBe('PCG64');
    expect(randomSeeding(7, (g) => g.random())).toBe(defaultRng(7).random());

    // Isolation from mathjs-pinned seedProbabilityRng
    seedProbabilityRng('mathjs-pin-1682');
    const pinA = [random(), randomInt(1000), pickRandom(['x', 'y', 'z'])];
    seedProbabilityRng('mathjs-pin-1682');
    defaultRng(99).random(20);
    rng(99, 'combRecursive');
    rand(4, 4);
    expect([random(), randomInt(1000), pickRandom(['x', 'y', 'z'])]).toEqual(pinA);
  });
});
