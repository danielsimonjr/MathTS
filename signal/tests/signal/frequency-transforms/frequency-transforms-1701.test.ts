/**
 * Frequency transformations of #1701 and #1702.
 *
 * SciPy designs the same Butterworth and Chebyshev filters directly for the target band, and the
 * transformed prototype must be that filter. SciPy and Octave have no complex or multipoint mapping,
 * so these are checked by the defining identity: the response of the new filter at `f` is that of the
 * prototype at the frequency that the mapping assigns to `f`.
 */
import { describe, expect, it } from 'vitest';
import {
  allpassbpc2bpc,
  allpasslp2bp,
  allpasslp2bpc,
  allpasslp2bs,
  allpasslp2bsc,
  allpasslp2hp,
  allpasslp2lp,
  allpasslp2mb,
  allpasslp2mbc,
  allpasslp2xc,
  allpasslp2xn,
  allpassrateup,
  allpassshift,
  allpassshiftc,
  iirbpc2bpc,
  iirftransf,
  iirlp2bp,
  iirlp2bpc,
  iirlp2bs,
  iirlp2bsc,
  iirlp2hp,
  iirlp2lp,
  iirlp2mb,
  iirlp2mbc,
  iirlp2xc,
  iirlp2xn,
  iirrateup,
  iirshift,
  iirshiftc,
  zpkbpc2bpc,
  zpkftransf,
  zpklp2bp,
  zpklp2bpc,
  zpklp2bs,
  zpklp2bsc,
  zpklp2hp,
  zpklp2lp,
  zpklp2mb,
  zpklp2mbc,
  zpklp2xc,
  zpklp2xn,
  zpkrateup,
  zpkshift,
  zpkshiftc,
  type AllpassMapping,
} from '../../../src/index.js';
import {
  evaluate,
  expectClose,
  expectRangeError,
  expectRootSet,
  expectTypeError,
  gain,
  reference,
  type Ba,
  type Cx,
} from '../oracle-1701.js';

type Pair = [number, number];
interface ZpkPairs {
  z: Pair[];
  p: Pair[];
  k: number;
}
type Coefficients = readonly (number | Cx)[];
type Mapping = { num: Coefficients; den: Coefficients };

const ref = reference<Record<string, Ba>>('filters', 'transforms');
const roots = reference<Record<string, ZpkPairs>>('filters', 'transforms');
const cx = (v: readonly Pair[]): Cx[] => v.map(([re, im]) => ({ re, im }));
const { b: bb, a: ab } = ref.butter;
const { b: bc, a: ac } = ref.cheby;
const proto = roots.chebyZpk;
const [z0, p0, k0] = [cx(proto.z), cx(proto.p), proto.k];

/** Frequency of the prototype that a mapping filter assigns to `f`. */
function mappedFrequency({ num, den }: Mapping, f: number): number {
  const [nr, ni] = evaluate(num, f);
  const [dr, di] = evaluate(den, f);
  // Every mapping is an allpass filter.
  expect(Math.hypot(nr, ni) / Math.hypot(dr, di)).toBeCloseTo(1, 12);
  return Math.atan2(ni * dr - nr * di, nr * dr + ni * di) / Math.PI;
}

/** Distance of two frequencies modulo 2. */
const apart = (a: number, b: number): number => Math.abs(((a - b + 5) % 2) - 1);

/** Gain of zeros, poles and `k` at `f`. */
function zpkGain({ z, p, k }: { z: Cx[]; p: Cx[]; k: number | Cx }, f: number): number {
  const at = (r: Cx): number =>
    Math.hypot(Math.cos(Math.PI * f) - r.re, Math.sin(Math.PI * f) - r.im);
  const size = typeof k === 'number' ? Math.abs(k) : Math.hypot(k.re, k.im);
  return (size * z.reduce((s, r) => s * at(r), 1)) / p.reduce((s, r) => s * at(r), 1);
}

const samples = Array.from({ length: 57 }, (_, i) => -0.993 + i * 0.0354);

/** The defining identity, for the transfer function and for the zeros and poles. */
function checkTransform(
  map: Mapping,
  filter: { b: Coefficients; a: Coefficients },
  zpk: { z: Cx[]; p: Cx[]; k: number | Cx },
  order: number
): void {
  expect(filter.a).toHaveLength(3 * order + 1);
  expect(zpk.p).toHaveLength(3 * order);
  for (const p of zpk.p) expect(Math.hypot(p.re, p.im)).toBeLessThan(1);
  for (const f of samples) {
    const expected = gain(bc, ac, mappedFrequency(map, f));
    expect(Math.abs(gain(filter.b, filter.a, f) - expected)).toBeLessThan(1e-9);
    expect(Math.abs(zpkGain(zpk, f) - expected)).toBeLessThan(1e-9);
  }
}

describe('real mappings against the direct designs of SciPy', () => {
  it('transfer functions', () => {
    const check = (got: Ba, want: Ba): void => {
      expectClose(got.b, want.b, 1e-11);
      expectClose(got.a, want.a, 1e-11);
    };
    check(iirlp2lp(bb, ab, 0.4, 0.22), ref.lp2lp);
    check(iirlp2hp(bb, ab, 0.4, 0.7), ref.lp2hp);
    check(iirlp2bp(bb, ab, 0.4, [0.3, 0.65]), ref.lp2bp);
    check(iirlp2bs(bb, ab, 0.4, [0.3, 0.65]), ref.lp2bs);
    check(iirlp2lp(bc, ac, 0.25, 0.6), ref.clp);
    check(iirlp2hp(bc, ac, 0.25, 0.6), ref.chp);
    check(iirlp2bp(bc, ac, 0.25, [0.2, 0.5]), ref.cbp);
    check(iirlp2bs(bc, ac, 0.25, [0.2, 0.5]), ref.cbs);
    const map = allpasslp2bp(0.25, [0.2, 0.5]);
    check(iirftransf(bc, ac, map.num, map.den), ref.cbp);
  });

  it('zeros, poles and gain', () => {
    const check = (got: { z: Cx[]; p: Cx[]; k: number | Cx }, want: ZpkPairs): void => {
      expectRootSet(got.p, cx(want.p), 1e-11);
      // A zero of order 3 of the prototype becomes a cluster with the error eps^(1/3).
      expectRootSet(got.z, cx(want.z), 1e-4);
      expectClose(got.k, want.k, 1e-10);
    };
    check(zpklp2lp(z0, p0, k0, 0.25, 0.6), roots.zlp);
    check(zpklp2hp(z0, p0, k0, 0.25, 0.6), roots.zhp);
    check(zpklp2bp(z0, p0, k0, 0.25, [0.2, 0.5]), roots.zbp);
    check(zpklp2bs(z0, p0, k0, 0.25, [0.2, 0.5]), roots.zbs);
    const map = allpasslp2hp(0.25, 0.6);
    check(zpkftransf(z0, p0, k0, map.num, map.den), roots.zhp);
  });
});

describe('mappings move the given points', () => {
  const at = (map: AllpassMapping | AllpassMapping<Cx & never>, f: number, to: number): void => {
    expect(apart(mappedFrequency(map as Mapping, f), to)).toBeLessThan(1e-12);
  };

  it('real mappings', () => {
    at(allpasslp2lp(0.3, 0.7), 0.7, 0.3);
    at(allpasslp2hp(0.3, 0.7), 0.7, -0.3);
    at(allpasslp2bp(0.3, [0.2, 0.6]), 0.2, -0.3);
    at(allpasslp2bp(0.3, [0.2, 0.6]), 0.6, 0.3);
    at(allpasslp2bs(0.3, [0.2, 0.6]), 0.2, 0.3);
    at(allpasslp2bs(0.3, [0.2, 0.6]), 0.6, -0.3);
    at(allpassshift(0.3, 0.7), 0.7, 0.3);
    at(allpassrateup(5), 0.1, 0.5);
    const bands = [0.1, 0.25, 0.4, 0.7, 0.85];
    bands.forEach((f, i) => at(allpasslp2mb(0.4, bands), f, i % 2 === 0 ? 0.4 : -0.4));
    bands.forEach((f, i) => at(allpasslp2mb(0.4, bands, 'stop'), f, i % 2 === 0 ? -0.4 : 0.4));
    const [wo, wt] = [
      [-0.5, 0.2, 0.6],
      [0.2, 0.5, 0.75],
    ];
    wt.forEach((f, i) => at(allpasslp2xn(wo, wt), f, wo[i]));
  });

  it('complex mappings', () => {
    const check = (map: Mapping, wt: number[], wo: number[]): void =>
      wt.forEach((f, i) => expect(apart(mappedFrequency(map, f), wo[i])).toBeLessThan(1e-11));
    check(allpasslp2bpc(0.4, [-0.2, 0.5]), [-0.2, 0.5], [-0.4, 0.4]);
    check(allpasslp2bsc(0.4, [-0.2, 0.5]), [-0.2, 0.5], [0.4, -0.4]);
    const edges = [-0.8, -0.5, -0.1, 0.3, 0.6, 0.7];
    check(allpasslp2mbc(0.4, edges), edges, [-0.4, 0.4, -0.4, 0.4, -0.4, 0.4]);
    check(
      allpasslp2xc([-0.5, 0.1, 0.8, -0.6], [-0.6, -0.1, 0.4, 0.6]),
      [-0.6, -0.1, 0.4, 0.6],
      [-0.5, 0.1, 0.8, -0.6]
    );
    check(allpassbpc2bpc([-0.1, 0.4], [0.2, 0.9]), [0.2, 0.9], [-0.1, 0.4]);
    check(allpassshiftc(0.1, 0.7), [0.7, 0.2], [0.1, -0.4]);
  });
});

describe('the new response is the prototype at the mapped frequency', () => {
  it('real mappings', () => {
    const bands = [0.15, 0.3, 0.55, 0.8];
    for (const pass of ['pass', 'stop'] as const) {
      checkTransform(
        allpasslp2mb(0.25, bands, pass),
        iirlp2mb(bc, ac, 0.25, bands, pass),
        zpklp2mb(z0, p0, k0, 0.25, bands, pass),
        4
      );
    }
    const [wo, wt] = [
      [-0.5, 0.2, 0.6],
      [0.2, 0.5, 0.75],
    ];
    checkTransform(allpasslp2xn(wo, wt), iirlp2xn(bc, ac, wo, wt), zpklp2xn(z0, p0, k0, wo, wt), 3);
    checkTransform(allpassrateup(4), iirrateup(bc, ac, 4), zpkrateup(z0, p0, k0, 4), 4);
    checkTransform(
      allpassshift(0.25, 0.6),
      iirshift(bc, ac, 0.25, 0.6),
      zpkshift(z0, p0, k0, 0.25, 0.6),
      2
    );
  });

  it('complex mappings', () => {
    const band = [-0.35, 0.5];
    checkTransform(
      allpasslp2bpc(0.25, band),
      iirlp2bpc(bc, ac, 0.25, band),
      zpklp2bpc(z0, p0, k0, 0.25, band),
      1
    );
    checkTransform(
      allpasslp2bsc(0.25, band),
      iirlp2bsc(bc, ac, 0.25, band),
      zpklp2bsc(z0, p0, k0, 0.25, band),
      1
    );
    const edges = [-0.7, -0.4, 0.1, 0.5];
    checkTransform(
      allpasslp2mbc(0.25, edges),
      iirlp2mbc(bc, ac, 0.25, edges),
      zpklp2mbc(z0, p0, k0, 0.25, edges),
      2
    );
    const [wo, wt] = [
      [-0.25, 0.25],
      [0.3, 0.6],
    ];
    checkTransform(allpasslp2xc(wo, wt), iirlp2xc(bc, ac, wo, wt), zpklp2xc(z0, p0, k0, wo, wt), 1);
    checkTransform(
      allpassbpc2bpc([-0.25, 0.25], [0.3, 0.6]),
      iirbpc2bpc(bc, ac, [-0.25, 0.25], [0.3, 0.6]),
      zpkbpc2bpc(z0, p0, k0, [-0.25, 0.25], [0.3, 0.6]),
      1
    );
    checkTransform(
      allpassshiftc(0.1, 0.55),
      iirshiftc(bc, ac, 0.1, 0.55),
      zpkshiftc(z0, p0, k0, 0.1, 0.55),
      1
    );
  });

  it('returns the mapping filter that it used', () => {
    const map = allpasslp2bp(0.25, [0.2, 0.5]);
    const { allpassNum, allpassDen } = iirlp2bp(bc, ac, 0.25, [0.2, 0.5]);
    expect([allpassNum, allpassDen]).toEqual([map.num, map.den]);
    expect(zpklp2bp(z0, p0, k0, 0.25, [0.2, 0.5]).allpassNum).toEqual(map.num);
  });
});

describe('wrong arguments', () => {
  it('frequencies out of range or order', () => {
    for (const fn of [allpasslp2lp, allpasslp2hp]) {
      expectRangeError(fn, 0, 0.5);
      expectRangeError(fn, 0.5, 1);
      expectRangeError(fn, Number.NaN, 0.5);
      expectTypeError(fn, '0.5', 0.5);
    }
    for (const fn of [allpasslp2bp, allpasslp2bs, allpasslp2bpc, allpasslp2bsc]) {
      expectRangeError(fn, 0.5, [0.6, 0.2]);
      expectRangeError(fn, 0.5, [0.2]);
    }
    expectRangeError(allpasslp2mb, 0.5, []);
    expectRangeError(allpasslp2mb, 0.5, [0.1, 0.2], 'all');
    expectRangeError(allpasslp2xn, [0.1], [0.2, 0.3]);
    // The phase of an allpass filter only rises, so these points have no mapping.
    expectRangeError(allpasslp2xn, [0.4, 0.3], [0.2, 0.3]);
    expectRangeError(allpassshift, 0.6, 0.5);
    expectRangeError(allpassrateup, 1.5);
    expectRangeError(allpasslp2mbc, 0.5, [0.1, 0.2, 0.3]);
    expectRangeError(allpasslp2xc, [0.1], [0.2]);
    expectRangeError(allpassbpc2bpc, [0.1, 0.5], [0.5, 0.1]);
    expectRangeError(allpassshiftc, 0, 1.5);
  });

  it('filters', () => {
    expectRangeError(iirlp2lp, [1], [0], 0.2, 0.5);
    expectRangeError(iirftransf, [], [1], [0, 1], [1, 0]);
    expectTypeError(iirlp2lp, 'b', [1], 0.2, 0.5);
    expectRangeError(zpkftransf, [], [0.5], 1, [0, 1], [1]);
    expectTypeError(zpklp2lp, [], [0.5], 'k', 0.2, 0.5);
  });
});
