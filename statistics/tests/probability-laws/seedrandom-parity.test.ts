import { afterEach, describe, expect, it } from 'vitest';
import { createArc4Rng, createUnseededArc4Rng } from '../../src/probability-laws/arc4.js';
import {
  activeRng,
  enterSeedFrame,
  exitSeedFrame,
  seedProcessRng,
} from '../../src/probability-laws/live.js';
import { createRng } from '../../src/probability-laws/seeded.js';

/**
 * First 32 outputs captured directly from `seedrandom@3.0.5` default export (`seedrandom(seed)`,
 * which uses ARC4-drop[256] from `seedrandom.js`) for five canonical seeds.
 * Checked with `Object.is` for bit-for-bit IEEE 754 parity without importing `seedrandom`.
 */
const GOLDEN_SEEDRANDOM_3_0_5: Readonly<Record<string, readonly number[]>> = {
  '': [
    0.23144008215179881, 0.27404636548159655, 0.7901279251811976, 0.40384160557189036,
    0.1321140086237582, 0.6182831712505996, 0.9154111225454327, 0.1502617438764764,
    0.9706087980957805, 0.4651304822486096, 0.12403221073239988, 0.7087741887844979,
    0.6065093878642396, 0.9782609320561011, 0.57107509186781, 0.9260272718433484,
    0.3454269899936045, 0.6816042690503482, 0.20205227108801005, 0.8044949112362052,
    0.09341214342695207, 0.7853532555939289, 0.8831973640539925, 0.3530402669782277,
    0.9322652013290992, 0.4580670050496284, 0.6036683732168965, 0.07845232365340832,
    0.3082264216784215, 0.11160955555544073, 0.10560422554600954, 0.27369717762709583,
  ],
  '0': [
    0.7803563384230067, 0.05144520047760746, 0.5317574394273067, 0.4885194745974366,
    0.8764000274360477, 0.7467466967539371, 0.7317929172654256, 0.054310377919145406,
    0.7148596772003355, 0.5458888111266181, 0.04109147766999848, 0.04426269622526206,
    0.3659888930418408, 0.5915508518310371, 0.4817905008402337, 0.7015819232412086,
    0.5723868624202563, 0.23395353584903597, 0.6207488758862496, 0.15512115804784182,
    0.6683186277686015, 0.8720552070691467, 0.09552385778204023, 0.8250621624261418,
    0.3747248044058267, 0.19669918913509785, 0.43826803400002695, 0.5808932216315896,
    0.46845030551971034, 0.873375105095035, 0.41700432816829053, 0.6910888426186425,
  ],
  '7': [
    0.27925298591418535, 0.034632836188531295, 0.8516417818016774, 0.3748186804298174,
    0.004589807158782051, 0.4871722265793837, 0.7674417028105386, 0.746124986802155,
    0.27032422931504413, 0.07411833177611574, 0.44375735143641676, 0.1811141167128646,
    0.5268680076235283, 0.8223480251877813, 0.5961190734055254, 0.37370157623879996,
    0.3609085995098453, 0.4928316890376943, 0.4648787485847918, 0.6530663550825395,
    0.4313273564866838, 0.6017404906513282, 0.3787872279938263, 0.20605880526538992,
    0.898769481433337, 0.9196982045435284, 0.8994205234640194, 0.18091476752479732,
    0.44798136924690457, 0.36741073716147477, 0.9812818456240737, 0.053658281713402915,
  ],
  hello: [
    0.5463663768140734, 0.4397379377059223, 0.554769432473455, 0.7627046759719986,
    0.4805307030523447, 0.9729326172968012, 0.92403798206558, 0.6684094552225839,
    0.9782811118900929, 0.4846980885530663, 0.6151119931966604, 0.23079158923818519,
    0.06524674312107269, 0.9845504147019434, 0.6623767463198407, 0.8629263044557318,
    0.3684589274859717, 0.9639677016008695, 0.1140794640788207, 0.6308486976522896,
    0.6489814693448989, 0.6944175286870083, 0.5973517917989614, 0.48864519543454094,
    0.5532000062951371, 0.5161352379803197, 0.10297535105774391, 0.24863735315432442,
    0.8495529891295742, 0.3582846580552726, 0.5402034758311367, 0.4500439270199593,
  ],
  MathTS: [
    0.7274091360472763, 0.6472751411706664, 0.11543932547633684, 0.7720416134949696,
    0.24019058538184038, 0.15804841798289285, 0.01936074924887143, 0.6988716575475391,
    0.3345064804698145, 0.9643917939783754, 0.4031861256005355, 0.8737280417163845,
    0.14400895418158052, 0.9400069966242174, 0.76850698307245, 0.2850421960570862,
    0.18655800816582843, 0.4779539663031659, 0.39996843175765784, 0.8950874706276287,
    0.35358910238628183, 0.8055160310652617, 0.5207336387447838, 0.4049253075639676,
    0.7272466934552271, 0.5687331167429099, 0.46705966277825167, 0.4169158312428689,
    0.3571736746104227, 0.2009862752582086, 0.06129921919015616, 0.005784850313718878,
  ],
};

/** First 8 outputs for `'a'.repeat(300)` to cover `mixkey` smear wrap-around past 256 bytes. */
const GOLDEN_LONG_SEED_300: readonly number[] = [
  0.7896636759683583, 0.46838180524185613, 0.23467569070185423, 0.16372236556346192,
  0.07711726641093321, 0.4738620243517629, 0.306537471157538, 0.8333775101302876,
];

afterEach(() => {
  seedProcessRng(null);
});

describe('inlined ARC4 PRNG parity with seedrandom@3.0.5', () => {
  it('matches all 160 golden outputs (32 draws x 5 seeds) bit-for-bit with Object.is', () => {
    for (const [seed, expected] of Object.entries(GOLDEN_SEEDRANDOM_3_0_5)) {
      const rng = createArc4Rng(seed);
      expect(expected).toHaveLength(32);
      for (let i = 0; i < expected.length; i++) {
        const actual = rng();
        expect(Object.is(actual, expected[i]), `seed=${JSON.stringify(seed)} index=${i}`).toBe(
          true
        );
      }
    }
  });

  it('matches seedrandom@3.0.5 for seeds longer than 256 characters (mixkey smear wrap)', () => {
    const rng = createArc4Rng('a'.repeat(300));
    for (let i = 0; i < GOLDEN_LONG_SEED_300.length; i++) {
      expect(Object.is(rng(), GOLDEN_LONG_SEED_300[i]), `long seed index=${i}`).toBe(true);
    }
  });

  it('produces values strictly within [0, 1)', () => {
    const rng = createArc4Rng('bounds-check');
    for (let i = 0; i < 10_000; i++) {
      const v = rng();
      expect(v >= 0 && v < 1).toBe(true);
    }
  });

  it('is reproducible for identical seeds and keeps instances independent', () => {
    const a = createArc4Rng('independent');
    const b = createArc4Rng('independent');

    // Advance `a` first; `b` must still start at index 0.
    const seqA = Array.from({ length: 16 }, () => a());
    const seqB = Array.from({ length: 16 }, () => b());

    for (let i = 0; i < seqA.length; i++) {
      expect(Object.is(seqA[i], seqB[i])).toBe(true);
    }
  });
});

describe('createRng (seeded.ts) contract', () => {
  it('matches createArc4Rng for string and number seeds (`createRng("7")` === `createRng(7)`)', () => {
    const expected = GOLDEN_SEEDRANDOM_3_0_5['7'];
    const fromString = createRng('7');
    const fromNumber = createRng(7);

    for (let i = 0; i < expected.length; i++) {
      const sVal = fromString();
      const nVal = fromNumber();
      expect(Object.is(sVal, expected[i])).toBe(true);
      expect(Object.is(nVal, sVal)).toBe(true);
    }
  });

  it('shares one Date.now()-initialized singleton state across createRng(null) calls', () => {
    const r1 = createRng(null);
    const first = r1();
    expect(first >= 0 && first < 1).toBe(true);

    // Calling createRng(null) again must draw from the same advanced singleton, not restart.
    const r2 = createRng(null);
    const second = r2();
    expect(second >= 0 && second < 1).toBe(true);
    expect(Object.is(first, second)).toBe(false);

    // Must not fall back to the empty-string golden seed.
    const emptyGolden = GOLDEN_SEEDRANDOM_3_0_5[''];
    const seq = [first, second, r1(), r2()];
    expect(seq).not.toEqual(emptyGolden.slice(0, 4));
  });
});

describe('live.ts and unseeded entropy RNG contract', () => {
  it('createUnseededArc4Rng produces uniform [0, 1) draws and does not use empty-string seed', () => {
    const rng = createUnseededArc4Rng();
    const draws = Array.from({ length: 16 }, () => rng());
    for (const v of draws) {
      expect(v >= 0 && v < 1).toBe(true);
    }
    expect(draws.slice(0, 8)).not.toEqual(GOLDEN_SEEDRANDOM_3_0_5[''].slice(0, 8));
  });

  it('seedProcessRng and null-seed overlay frames return values in [0, 1) without using seed ""', () => {
    seedProcessRng('7');
    const seeded7 = Array.from({ length: 8 }, () => activeRng()());
    for (let i = 0; i < 8; i++) {
      expect(Object.is(seeded7[i], GOLDEN_SEEDRANDOM_3_0_5['7'][i])).toBe(true);
    }

    seedProcessRng(null);
    const unseededDraws = Array.from({ length: 16 }, () => activeRng()());
    for (const v of unseededDraws) {
      expect(v >= 0 && v < 1).toBe(true);
    }
    expect(unseededDraws.slice(0, 8)).not.toEqual(GOLDEN_SEEDRANDOM_3_0_5[''].slice(0, 8));

    // Null overlay frame produces values in [0, 1) without clobbering seeded process state.
    seedProcessRng('MathTS');
    const first = activeRng()();
    expect(Object.is(first, GOLDEN_SEEDRANDOM_3_0_5.MathTS[0])).toBe(true);

    enterSeedFrame({ randomSeed: null });
    try {
      for (let i = 0; i < 8; i++) {
        const v = activeRng()();
        expect(v >= 0 && v < 1).toBe(true);
      }
    } finally {
      exitSeedFrame();
    }

    const second = activeRng()();
    expect(Object.is(second, GOLDEN_SEEDRANDOM_3_0_5.MathTS[1])).toBe(true);
  });
});
