/**
 * Closed forms, round trips and argument checks of the #1631 survival and inverse distribution functions.
 * The scipy and mpmath references are in functions/tests/special/long-tail-1631/distributions-ref.json.
 */
import { describe, it, expect } from 'vitest';
import * as S from '../src/analysis.js';

const rel = (got: number, want: number): number => Math.abs(got / want - 1);

describe('closed forms', () => {
  it('uses the geometric, exponential and normal special cases', () => {
    // n = 1: P(X > k) = (1-p)^{k+1}
    expect(rel(S.nbdtrc(4, 1, 0.3), 0.7 ** 5)).toBeLessThan(1e-14);
    expect(rel(S.nbdtri(0, 1, 0.4), 0.4)).toBeLessThan(1e-14);
    // P(Pois(m) > 0) = 1 - e^{-m}
    expect(rel(S.pdtrc(0, 0.2), -Math.expm1(-0.2))).toBeLessThan(1e-14);
    expect(rel(S.pdtri(0, 0.2), -Math.log(0.2))).toBeLessThan(1e-14);
    // The median of a normal distribution is its mean.
    expect(S.nrdtrimn(0.5, 2, 3)).toBeCloseTo(3, 14);
  });

  it('gives back the argument of the forward function', () => {
    expect(rel(S.nbdtrik(S.nbdtr(7, 4, 0.35), 4, 0.35), 7)).toBeLessThan(1e-12);
    expect(rel(S.nbdtrin(7, S.nbdtr(7, 4, 0.35), 0.35), 4)).toBeLessThan(1e-12);
    expect(rel(S.pdtrik(S.pdtr(6, 5.5), 5.5), 6)).toBeLessThan(1e-12);
    const f = S.ncfdtri(3, 8, 1.5, 0.7);
    expect(rel(S.ncfdtridfn(0.7, 8, 1.5, f), 3)).toBeLessThan(1e-10);
    expect(rel(S.ncfdtrinc(3, 8, 0.7, f), 1.5)).toBeLessThan(1e-10);
    const t = S.nctdtrit(6, 0.75, 0.9);
    expect(rel(S.nctdtridf(0.9, 0.75, t), 6)).toBeLessThan(1e-9);
    expect(rel(S.nctdtrinc(6, 0.9, t), 0.75)).toBeLessThan(1e-10);
  });
});

describe('argument checks', () => {
  const functions = {
    nbdtrc: S.nbdtrc,
    nbdtri: S.nbdtri,
    nbdtrik: S.nbdtrik,
    nbdtrin: S.nbdtrin,
    pdtrc: S.pdtrc,
    pdtri: S.pdtri,
    pdtrik: S.pdtrik,
    nrdtrimn: S.nrdtrimn,
    nrdtrisd: S.nrdtrisd,
    ncfdtri: S.ncfdtri,
    ncfdtridfd: S.ncfdtridfd,
    ncfdtridfn: S.ncfdtridfn,
    ncfdtrinc: S.ncfdtrinc,
    nctdtrit: S.nctdtrit,
    nctdtridf: S.nctdtridf,
    nctdtrinc: S.nctdtrinc,
  };

  it.each(Object.entries(functions))('%s: NaN gives NaN, a string is a TypeError', (_name, f) => {
    const call = f as (...args: unknown[]) => number;
    const args = new Array<unknown>(f.length).fill(0.5);
    for (let i = 0; i < f.length; i++) {
      const replace = (v: unknown): unknown[] => args.map((x, j) => (j === i ? v : x));
      expect(call(...replace(NaN))).toBeNaN();
      expect(() => call(...replace('1'))).toThrow(TypeError);
    }
  });

  it('gives NaN outside the parameter range', () => {
    expect(S.nbdtrc(1, 2, 1.5)).toBeNaN();
    expect(S.nbdtri(-1, 2, 0.5)).toBeNaN();
    expect(S.pdtrc(1, -1)).toBeNaN();
    expect(S.pdtrik(2, 1)).toBeNaN();
    expect(S.nrdtrisd(0, 0, 1)).toBeNaN();
    expect(S.ncfdtri(0, 1, 1, 0.5)).toBeNaN();
    expect(S.nctdtrit(-1, 0, 0.5)).toBeNaN();
  });
});
