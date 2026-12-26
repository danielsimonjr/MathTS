/**
 * Differential tests of the wavelet rows of #1699: 6 BattleLemarieWavelet, 7
 * BiorthogonalSplineWavelet, 9 CDFWavelet, 11 CoifletWavelet, 12 DGaussianWavelet, 15
 * GaborWavelet, 17 LiftingWaveletTransform, 18 MexicanHatWavelet, 19 MeyerWavelet, 20
 * MorletWavelet, 22 PaulWavelet, 25 ReverseBiorthogonalSplineWavelet, 26 ShannonWavelet, 28
 * StationaryWaveletPacketTransform, 29 StationaryWaveletTransform, 30 SymletWavelet, 32
 * WaveletBestBasis, 33 WaveletMapIndexed, 34 WaveletPhi, 35 WaveletPsi and 36 WaveletThreshold.
 *
 * No Wolfram kernel is on the build machine. PyWavelets gives the filters and the transforms (its
 * bands are rotated, and its details can have the other sign), mpmath the closed forms and the
 * Fourier integrals, and plain Python the documented definitions of thresholds and bases.
 */
import { describe, it, expect } from 'vitest';
import {
  BattleLemarieWavelet,
  BiorthogonalSplineWavelet,
  CDFWavelet,
  CoifletWavelet,
  DGaussianWavelet,
  DiscreteWaveletPacketTransform,
  DiscreteWaveletTransform,
  GaborWavelet,
  InverseWaveletTransform,
  LiftingWaveletTransform,
  MexicanHatWavelet,
  MeyerWavelet,
  MorletWavelet,
  PaulWavelet,
  ReverseBiorthogonalSplineWavelet,
  ShannonWavelet,
  StationaryWaveletPacketTransform,
  StationaryWaveletTransform,
  SymletWavelet,
  WaveletBestBasis,
  WaveletFilterCoefficients,
  WaveletMapIndexed,
  WaveletPhi,
  WaveletPsi,
  WaveletThreshold,
  type BestBasisCost,
  type Wavelet,
  type WaveletData,
  type WaveletThresholdSpec,
} from '../../src/index.js';
import {
  expectClose,
  expectRangeError,
  expectTypeError,
  waveletReference,
  type Cx,
} from './oracle-1698.js';

const taps = (wave: Wavelet, kind: 'PrimalLowpass' | 'DualLowpass' = 'PrimalLowpass'): number[] =>
  WaveletFilterCoefficients(wave, kind).map(([, v]) => v);
const tapAt = (wave: Wavelet, k: number): number | undefined =>
  WaveletFilterCoefficients(wave).find(([i]) => i === k)?.[1];

describe('discrete families: filters', () => {
  it('has the Symlet and Coiflet filters of PyWavelets', () => {
    const ref = waveletReference<Record<string, number[]>>('orthogonal');
    const families: Record<string, Wavelet> = {
      sym4: SymletWavelet(),
      sym7: SymletWavelet(7),
      sym20: SymletWavelet(20),
      coif1: CoifletWavelet(1),
      coif2: CoifletWavelet(),
      coif5: CoifletWavelet(5),
    };
    // 1e-10: PyWavelets tabulates sym16 to sym20 with errors of about 1e-11.
    for (const [name, wave] of Object.entries(families)) expectClose(taps(wave), ref[name], 1e-10);
  });

  it('has the spline filters of PyWavelets', () => {
    const ref =
      waveletReference<Record<string, { primal: number[]; dual: number[] }>>('biorthogonal');
    for (const [name, { primal, dual }] of Object.entries(ref)) {
      if (name === 'bior4.4') continue;
      const [n, m] = name.slice(4).split('.').map(Number);
      expectClose(taps(BiorthogonalSplineWavelet(n, m)), primal);
      expectClose(taps(BiorthogonalSplineWavelet(n, m), 'DualLowpass'), dual);
      expectClose(taps(ReverseBiorthogonalSplineWavelet(n, m)), dual);
      expectClose(taps(ReverseBiorthogonalSplineWavelet(n, m), 'DualLowpass'), primal);
    }
    expectClose(taps(CDFWavelet()), ref['bior4.4'].primal);
    expectClose(taps(CDFWavelet('9/7'), 'DualLowpass'), ref['bior4.4'].dual);
    expectClose(taps(CDFWavelet('5/3')), ref['bior2.2'].primal);
    expect(BiorthogonalSplineWavelet()).toEqual(BiorthogonalSplineWavelet(4, 2));
  });

  it('has the Fourier integrals of the band-limited filters', () => {
    const battle = waveletReference<Record<string, [number, number][]>>('battle');
    for (const [degree, values] of Object.entries(battle)) {
      const wave = BattleLemarieWavelet(Number(degree));
      expectClose(
        values.map(([k]) => tapAt(wave, k)),
        values.map(([, v]) => v),
        1e-11
      );
    }
    const meyer = waveletReference<{ filter: [number, number][] }>('meyer').filter;
    expectClose(
      meyer.map(([k]) => tapAt(MeyerWavelet(), k)),
      meyer.map(([, v]) => v),
      1e-11
    );
    // sin(pi k / 2) / (pi k)
    expectClose(
      [0, 1, 2, 3].map((k) => tapAt(ShannonWavelet(), k) ?? 0),
      [0.5, 1 / Math.PI, 0, -1 / (3 * Math.PI)]
    );
    expect(taps(ShannonWavelet(4)).length).toBeLessThan(taps(ShannonWavelet()).length);
  });

  it('rejects wrong parameters', () => {
    expectRangeError(SymletWavelet, 21);
    expectRangeError(CoifletWavelet, 6);
    expectRangeError(CoifletWavelet, 1.5);
    expectRangeError(BiorthogonalSplineWavelet, 2, 3);
    expectRangeError(ReverseBiorthogonalSplineWavelet, 0, 2);
    expectRangeError(CDFWavelet, '7/9');
    expectRangeError(BattleLemarieWavelet, 15);
    expectRangeError(MeyerWavelet, 0);
    expectRangeError(ShannonWavelet, 0);
    expectTypeError(SymletWavelet, '4');
  });
});

describe('WaveletPhi and WaveletPsi (rows 34, 35)', () => {
  type Values = { phi: number[]; psi: number[] };
  const ref = waveletReference<{ x: number[] } & Record<string, Values>>('functions');

  it('solve the refinement equation at dyadic points', () => {
    const families: [string, string | Wavelet][] = [
      ['db2', 'db2'],
      ['sym4', SymletWavelet(4)],
      ['coif2', CoifletWavelet(2)],
      ['bior2.2', BiorthogonalSplineWavelet(2, 2)],
      ['bior3.5', BiorthogonalSplineWavelet(3, 5)],
      ['bior2.4', BiorthogonalSplineWavelet(2, 4)],
      ['bior4.4', CDFWavelet()],
      ['rbior2.4', ReverseBiorthogonalSplineWavelet(2, 4)],
      ['rbior4.4', ReverseBiorthogonalSplineWavelet(4, 4)],
    ];
    for (const [name, wave] of families) {
      if (name === 'rbior4.4') continue;
      const expected = ref[name];
      // 1e-9: the exact values are products of up to 50 matrices.
      expectClose(WaveletPhi(wave, ref.x), expected.phi, 1e-9);
      expectClose(WaveletPsi(wave, ref.x), expected.psi, 1e-9);
    }
    const dual = { form: 'Dual' } as const;
    expectClose(
      WaveletPhi(BiorthogonalSplineWavelet(2, 4), ref.x, dual),
      ref['rbior2.4'].phi,
      1e-9
    );
    expectClose(
      WaveletPsi(BiorthogonalSplineWavelet(2, 4), ref.x, dual),
      ref['rbior2.4'].psi,
      1e-9
    );
    expectClose(WaveletPsi(CDFWavelet(), ref.x, dual), ref['rbior4.4'].psi, 1e-9);
  });

  it('match the closed forms of the continuous families', () => {
    const c = waveletReference<
      Record<'x' | 'mexican' | 'morlet' | 'shannonPhi' | 'shannonPsi', number[]> & {
        gabor: Cx[];
        dgauss: Record<string, number[]>;
        paul: Record<string, Cx[]>;
      }
    >('closed');
    for (const [n, values] of Object.entries(c.dgauss)) {
      expectClose(WaveletPsi(DGaussianWavelet(Number(n)), c.x), values, 1e-11);
    }
    for (const [n, values] of Object.entries(c.paul)) {
      expectClose(WaveletPsi(PaulWavelet(Number(n)), c.x), values);
    }
    expectClose(WaveletPsi(GaborWavelet(), c.x), c.gabor);
    expectClose(WaveletPsi(MexicanHatWavelet(1.5), c.x), c.mexican);
    expectClose(WaveletPsi(MorletWavelet(), c.x), c.morlet);
    expectClose(WaveletPhi(ShannonWavelet(), c.x), c.shannonPhi);
    expectClose(WaveletPsi(ShannonWavelet(), c.x), c.shannonPsi);
    expectClose(WaveletPsi(DGaussianWavelet(), 0.7), c.dgauss['2'][3], 1e-11);
  });

  it('match the Fourier integrals of Meyer and Battle-Lemarie', () => {
    const m = waveletReference<{
      x: number[];
      phi: Record<string, number[]>;
      psi: Record<string, number[]>;
    }>('meyer');
    for (const n of ['1', '3']) {
      expectClose(WaveletPhi(MeyerWavelet(Number(n)), m.x), m.phi[n], 1e-11);
      expectClose(WaveletPsi(MeyerWavelet(Number(n)), m.x), m.psi[n], 1e-11);
    }
    const b = waveletReference<{ x: number[]; 3: number[] }>('battlePhi');
    // 1e-6: the tail of the reference integral beyond 40 pi.
    expectClose(WaveletPhi(BattleLemarieWavelet(3), b.x), b[3], 1e-6);
  });

  it('reject wrong input', () => {
    expectRangeError(WaveletPhi, GaborWavelet(), 0);
    expectTypeError(WaveletPsi, 7, 0);
    expectRangeError(WaveletPsi, 'db99', 0);
    expectRangeError(WaveletPsi, SymletWavelet(), NaN);
    expectTypeError(WaveletPsi, SymletWavelet(), 'a');
    expectRangeError(WaveletPsi, SymletWavelet(), 0, { form: 'Both' });
    expectRangeError(DGaussianWavelet, 0);
    expectRangeError(PaulWavelet, 0);
    expectRangeError(MexicanHatWavelet, 0);
    expectRangeError(GaborWavelet, -1);
  });
});

const T = waveletReference<{
  x: number[];
  grid: number[][];
  db2: number[][];
  cdf53: number[][];
  swt: number[][];
  swpt: number[][];
  dwpt: number[][];
  pywt: { a: number[]; d: number[] };
  pywtSwt: { a: number[]; d: number[] };
  haar2d: number[][][];
  integer: { z: number[]; haar: number[][]; jpeg53: number[][] };
}>('transforms');
const x24 = T.x.slice(0, 24);
const arrays = (d: WaveletData): unknown[] => d.coefficients.map(([, v]) => v);
const keys = (d: WaveletData): string[] => d.coefficients.map(([i]) => i.join(''));

/** Whether `a` is `b` after a rotation and an optional change of sign. */
function expectRotation(a: readonly number[], b: readonly number[]): void {
  const best = b.flatMap((_, shift) =>
    [1, -1].map((s) => Math.max(...b.map((_, i) => Math.abs(s * a[(i + shift) % a.length] - b[i]))))
  );
  expect(Math.min(...best)).toBeLessThan(1e-12);
}

describe('transforms (rows 17, 28, 29)', () => {
  it('splits a vector with the two-scale relation', () => {
    const d = DiscreteWaveletTransform(T.x, 'db2', 3);
    expect(keys(d)).toEqual(['0', '1', '00', '01', '000', '001']);
    expectClose(arrays(d), T.db2);
    expect(d.basis.map((i) => i.join('')).sort()).toEqual(['000', '001', '01', '1']);
    expectClose(arrays(DiscreteWaveletTransform(T.x, CDFWavelet('5/3'), 1)), T.cdf53);
    const p = DiscreteWaveletPacketTransform(T.x, 'db2', 2);
    expect(keys(p)).toEqual(['0', '1', '00', '01', '10', '11']);
    expectClose(arrays(p), T.dwpt);
  });

  it('gives the stationary transforms', () => {
    const s = StationaryWaveletTransform(x24, 'db2', 3);
    expect(keys(s)).toEqual(['0', '1', '00', '01', '000', '001']);
    expectClose(arrays(s), T.swt);
    const p = StationaryWaveletPacketTransform(x24, 'db2', 2);
    expect(keys(p)).toEqual(['0', '1', '00', '01', '10', '11']);
    expectClose(arrays(p), T.swpt);
  });

  it('has the bands of PyWavelets up to a rotation and a sign', () => {
    const [a, d] = arrays(DiscreteWaveletTransform(T.x, 'db2', 1)) as number[][];
    expectRotation(a, T.pywt.a);
    expectRotation(d, T.pywt.d);
    const [sa, sd] = arrays(StationaryWaveletTransform(x24, 'db2', 1)) as number[][];
    expectRotation(sa, T.pywtSwt.a);
    expectRotation(sd, T.pywtSwt.d);
  });

  it('splits a matrix along both dimensions', () => {
    expectClose(arrays(DiscreteWaveletTransform(T.grid, 'haar', 1)), T.haar2d);
  });

  it('inverts every transform', () => {
    const waves = ['haar', 'db3', SymletWavelet(5), CDFWavelet(), BiorthogonalSplineWavelet(3, 3)];
    const kinds = [
      DiscreteWaveletTransform,
      DiscreteWaveletPacketTransform,
      StationaryWaveletTransform,
      StationaryWaveletPacketTransform,
      LiftingWaveletTransform,
    ];
    for (const transform of kinds) {
      for (const wave of waves) {
        expectClose(InverseWaveletTransform(transform(x24, wave, 2)), x24, 1e-11);
        expectClose(InverseWaveletTransform(transform(T.grid, wave, 1)), T.grid, 1e-11);
      }
    }
  });

  it('gives the same coefficients by lifting', () => {
    for (const wave of ['haar', 'db2', CDFWavelet('5/3'), CDFWavelet(), SymletWavelet(4)]) {
      expectClose(
        arrays(LiftingWaveletTransform(T.x, wave, 2)),
        arrays(DiscreteWaveletTransform(T.x, wave, 2)),
        1e-10
      );
    }
  });

  it('lifts integers to integers', () => {
    const options = { method: 'IntegerLifting' } as const;
    const { z, haar, jpeg53 } = T.integer;
    const h = LiftingWaveletTransform(z, 'haar', 1, options);
    expect(arrays(h)).toEqual(haar);
    const five = LiftingWaveletTransform(z, CDFWavelet('5/3'), 1, options);
    expect(arrays(five)).toEqual(jpeg53);
    for (const wave of ['haar', 'db2', CDFWavelet('5/3'), CDFWavelet()]) {
      const d = LiftingWaveletTransform(z, wave, 2, options);
      expect((arrays(d).flat() as number[]).every(Number.isInteger)).toBe(true);
      expect(InverseWaveletTransform(d)).toEqual(z);
    }
  });

  it('rejects wrong input', () => {
    expectRangeError(DiscreteWaveletTransform, []);
    expectRangeError(DiscreteWaveletTransform, [1, NaN]);
    expectTypeError(DiscreteWaveletTransform, 'abc');
    expectRangeError(DiscreteWaveletTransform, T.x, 'haar', 9);
    expectRangeError(DiscreteWaveletTransform, T.x, GaborWavelet());
    expectRangeError(LiftingWaveletTransform, [0.5, 1], 'haar', 1, { method: 'IntegerLifting' });
    expectTypeError(StationaryWaveletTransform, T.x, 5);
    expectTypeError(InverseWaveletTransform, [1, 2]);
  });
});

describe('WaveletMapIndexed (row 33)', () => {
  const data = DiscreteWaveletTransform(T.x, 'haar', 2);

  it('changes the chosen arrays', () => {
    const seen: string[] = [];
    const mapped = WaveletMapIndexed(
      (c, index) => {
        seen.push(index.join(''));
        return (c as number[]).map((v) => 2 * v);
      },
      data,
      [[1], [0, 0]]
    );
    expect(seen.sort()).toEqual(['00', '1']);
    // Linear: twice every array gives twice the signal.
    const all = WaveletMapIndexed((c) => (c as number[]).map((v) => 2 * v), data);
    expectClose(
      InverseWaveletTransform(all),
      T.x.map((v) => 2 * v)
    );
    // Without details a Haar level 2 signal is the mean of each block of four samples.
    const smooth = WaveletMapIndexed((c) => (c as number[]).map(() => 0), data, [[1], [0, 1]]);
    expectClose(
      InverseWaveletTransform(smooth),
      T.x.map((_, i) => {
        const k = i - (i % 4);
        return (T.x[k] + T.x[k + 1] + T.x[k + 2] + T.x[k + 3]) / 4;
      })
    );
    expect(mapped.coefficients).toHaveLength(3);
  });

  it('rejects wrong input', () => {
    expectTypeError(WaveletMapIndexed, 3, data);
    expectRangeError(WaveletMapIndexed, (c: unknown) => c, data, [[1, 1]]);
    expectRangeError(WaveletMapIndexed, () => [1], data);
    expectTypeError(WaveletMapIndexed, (c: unknown) => c, { coefficients: 3 });
  });
});

describe('WaveletThreshold (row 36)', () => {
  const ref = waveletReference<
    Record<'universal' | 'sure' | 'gcv', number> &
      Record<'x' | 'hard' | 'soft' | 'piecewise' | 'smooth' | 'firm', number[]> & {
        levels: { universal: number; sure: number; gcv: number }[];
      }
  >('thresholds');

  it('applies the threshold functions', () => {
    // One level of Haar data whose details are the values of the reference.
    const made: WaveletData = {
      ...DiscreteWaveletTransform(new Array<number>(22).fill(0), 'haar', 1),
      coefficients: [
        [[0], new Array<number>(11).fill(5)],
        [[1], ref.x],
      ],
    };
    const cases: [WaveletThresholdSpec, number[]][] = [
      [['Hard', 1], ref.hard],
      [['Soft', 1], ref.soft],
      [['PiecewiseGarrote', 1], ref.piecewise],
      [['SmoothGarrote', 1, 2], ref.smooth],
      [['Firm', 1, 1.5, 0.4], ref.firm],
    ];
    for (const [spec, expected] of cases) {
      const [approx, details] = arrays(WaveletThreshold(made, spec));
      expectClose(details, expected);
      expect(approx).toEqual(new Array<number>(11).fill(5));
    }
  });

  it('computes the global and the level thresholds', () => {
    const data = DiscreteWaveletTransform(T.x, 'haar');
    const finer = data.basis.filter((index) => index.includes(1));
    const cases = [
      ['Universal', 'Hard', ref.universal],
      ['VisuShrink', 'Soft', ref.universal],
      ['SURE', 'Hard', ref.sure],
      ['SUREShrink', 'Soft', ref.sure],
      ['GCV', 'Soft', ref.gcv],
    ] as const;
    for (const [name, kind, value] of cases) {
      // The threshold is itself a coefficient for SURE and GCV: compare the arrays.
      const expected = arrays(WaveletThreshold(data, [kind, value * (1 + 1e-12)]));
      expectClose(arrays(WaveletThreshold(data, name)), expected, 1e-10);
    }
    expect(ref.levels).toHaveLength(finer.length);
    for (const [name, kind, key] of [
      ['UniversalLevel', 'Hard', 'universal'],
      ['SURELevel', 'Hard', 'sure'],
      ['GCVLevel', 'Soft', 'gcv'],
    ] as const) {
      const actual = WaveletThreshold(data, name);
      finer.forEach((index, k) => {
        const spec = [kind, ref.levels[k][key] * (1 + 1e-12)] as const;
        const single = WaveletThreshold(data, spec, [index]);
        const pick = (d: WaveletData): unknown =>
          d.coefficients.find(([i]) => i.join() === index.join())?.[1];
        const difference = (pick(actual) as number[]).map(
          (v, i) => v - (pick(single) as number[])[i]
        );
        for (const v of difference) expect(Math.abs(v)).toBeLessThan(1e-10);
      });
    }
  });

  it('rejects wrong thresholds', () => {
    const data = DiscreteWaveletTransform(T.x, 'haar', 1);
    expectRangeError(WaveletThreshold, data, 'Best');
    expectRangeError(WaveletThreshold, data, ['Hard', -1]);
    expectRangeError(WaveletThreshold, data, ['Medium', 1]);
    expectTypeError(WaveletThreshold, data, 3);
    expectTypeError(WaveletThreshold, [1, 2, 3]);
  });
});

describe('WaveletBestBasis (row 32)', () => {
  const ref = waveletReference<
    { x: number[] } & Record<
      'entropy' | 'log' | 'norm' | 'threshold',
      { basis: number[][]; cost: number }
    >
  >('best');
  const packets = DiscreteWaveletPacketTransform(ref.x, 'haar', 3);

  it('finds the cheapest of all bases', () => {
    const entropy = WaveletBestBasis(packets);
    expect(new Set(entropy.basis.map(String))).toEqual(new Set(ref.entropy.basis.map(String)));
    const cost = (b: WaveletData, f: (v: number) => number): number => {
      const stored = new Map(b.coefficients.map(([i, v]) => [i.join(), v as number[]]));
      return b.basis.reduce(
        (s, i) => s + (stored.get(i.join()) ?? []).reduce((t, v) => t + f(v), 0),
        0
      );
    };
    const cases: [BestBasisCost, 'log' | 'norm' | 'threshold', (v: number) => number][] = [
      ['LogEnergy', 'log', (v) => (v === 0 ? 0 : Math.log(v * v))],
      [['Norm', 1], 'norm', Math.abs],
      [['Threshold', 0.3], 'threshold', (v) => (Math.abs(v) > 0.3 ? 1 : 0)],
      [(v) => v.reduce((s, e) => s + Math.abs(e), 0), 'norm', Math.abs],
    ];
    // Two bases can have equal costs, so compare the costs.
    for (const [spec, name, f] of cases) {
      const best = WaveletBestBasis(packets, spec);
      expectClose(cost(best, f), ref[name].cost, 1e-11);
      expectClose(InverseWaveletTransform(best), ref.x);
    }
  });

  it('rejects data without packets', () => {
    expectRangeError(WaveletBestBasis, DiscreteWaveletTransform(ref.x));
    expectRangeError(WaveletBestBasis, packets, 'Entropy');
    expectTypeError(WaveletBestBasis, packets, () => NaN);
  });
});
