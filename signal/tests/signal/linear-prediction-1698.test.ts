/**
 * Differential tests of the parametric rows of #1698: 5 ac2poly, 6 ac2rc, 8 arburg, 9 arcov,
 * 10 armcov, 11 aryule, 30 invfreqs, 31 invfreqz, 32 is2rc, 33 lar2rc, 34 levinson, 35 lpc,
 * 36 lsf2poly, 42 pburg, 43 pcov, 46 peig, 48 pmcov, 50 pmusic, 52 poly2ac, 53 poly2lsf,
 * 54 poly2rc, 57 prony, 61 pyulear, 62 rc2ac, 63 rc2is, 64 rc2lar, 65 rc2poly, 69 rlevinson,
 * 70 rooteig, 71 rootmusic, 73 schurrc and 87 stmcb; and of rows 8 burg, 21 music and 37 yulew
 * of #1699.
 *
 * Octave (signal package) gives levinson, aryule, arburg, lpc, pburg and pyulear. The others are
 * the documented least-squares and eigenvalue problems, solved by NumPy in the generator.
 */
import { describe, it, expect } from 'vitest';
import {
  ac2poly,
  ac2rc,
  arburg,
  arcov,
  armcov,
  aryule,
  burg,
  invfreqs,
  invfreqz,
  is2rc,
  lar2rc,
  levinson,
  lpc,
  lsf2poly,
  music,
  pburg,
  pcov,
  peig,
  pmcov,
  pmusic,
  poly2ac,
  poly2lsf,
  poly2rc,
  prony,
  pyulear,
  rc2ac,
  rc2is,
  rc2lar,
  rc2poly,
  rlevinson,
  rooteig,
  rootmusic,
  schurrc,
  stmcb,
  yulew,
  type PseudospectrumOptions,
} from '../../src/index.js';
import {
  callRaw,
  expectClose,
  expectRangeError,
  expectTypeError,
  spectralReference,
  type Cx,
} from './oracle-1698.js';

type Values = Record<string, number[]>;
interface Conversions {
  k: number[];
  r0: number;
  a: number[];
  e: number;
  r: number[];
  lsf: number[];
  is: number[];
  lar: number[];
  ladder: number[][];
  errors: number[];
}
interface Filter {
  b: number[];
  a: number[];
}

const { x } = spectralReference<{ x: number[] }>('signals');
const ref = spectralReference<Values & { conversions: Conversions; cov_e: number; mcov_e: number }>(
  'prediction'
);
const c = ref.conversions;

describe('autoregressive models (rows 8-11, 34, 35, 73)', () => {
  it('matches Octave levinson, aryule, arburg and lpc', () => {
    const lev = levinson(ref.r, 6);
    expectClose(lev.a, ref.lev_a);
    expectClose([lev.e], ref.lev_e);
    expectClose(lev.k, ref.lev_k);
    const yule = aryule(x, 5);
    expectClose(yule.a, ref.yule_a, 1e-11);
    expectClose([yule.e], ref.yule_e);
    expectClose(yule.k, ref.yule_k, 1e-11);
    const b = arburg(x, 5);
    expectClose(b.a, ref.burg_a, 1e-11);
    expectClose([b.e], ref.burg_e);
    expectClose(b.k, ref.burg_k, 1e-11);
    const p = lpc(x, 4);
    expectClose(p.a, ref.lpc_a, 1e-11);
    expectClose([p.e], ref.lpc_g);
  });

  it('solves the covariance least-squares problems', () => {
    const forward = arcov(x, 4);
    expectClose(forward.a, ref.cov_a, 1e-10);
    expectClose(forward.e, ref.cov_e, 1e-10);
    const both = armcov(x, 4);
    expectClose(both.a, ref.mcov_a, 1e-10);
    expectClose(both.e, ref.mcov_e, 1e-10);
  });

  it('gives the reflection coefficients of levinson in schurrc', () => {
    const { k, e } = schurrc(ref.r.slice(0, 7));
    expectClose(k, ref.lev_k);
    expectClose([e], ref.lev_e);
  });

  it('uses the Mathcad form in burg and yulew', () => {
    expectClose(burg(x, 5), ref.burg_a, 1e-11);
    expectClose(yulew(x, 5), ref.yule_a, 1e-11);
  });

  it('rejects wrong orders and data', () => {
    expectRangeError(aryule, x, -1);
    expectRangeError(aryule, x, 2.5);
    expectRangeError(arburg, [1, 2, 3], 3);
    expectRangeError(arcov, [1, 2, 3, 4], 3);
    expectRangeError(levinson, [], 1);
    expectRangeError(levinson, [1, 0.5], 2);
    expectRangeError(lpc, [1, NaN, 2], 1);
    expectTypeError(aryule, 'abc', 1);
    expectTypeError(arburg, x, '3');
  });
});

describe('autoregressive spectra (rows 42, 43, 48, 61)', () => {
  const options = { nfft: 128, fs: 10 };

  it('matches Octave pburg and pyulear', () => {
    // Octave has 128 frequencies below fs / 2 and also doubles the bin at 0.
    const half = (psd: number[]): number[] => [2 * psd[0], ...psd.slice(1, 128)];
    const b = pburg(x, 5, { nfft: 256, fs: 10 });
    expectClose(half(b.psd), ref.pburg, 1e-10);
    expectClose(b.frequencies.slice(0, 128), ref.pburg_f);
    expectClose(half(pyulear(x, 5, { nfft: 256, fs: 10 }).psd), ref.pyulear, 1e-10);
  });

  it('gives the density of the covariance models', () => {
    expectClose(pcov(x, 4, options).psd, ref.pcov, 1e-9);
    expectClose(pmcov(x, 4, options).psd, ref.pmcov, 1e-9);
    const all = pcov(x, 4, { ...options, onesided: false }).psd;
    expect(all).toHaveLength(128);
    expectClose(2 * all[3], ref.pcov[3], 1e-9);
    expectClose(all[0], ref.pcov[0], 1e-9);
  });

  it('rejects unknown options', () => {
    expectTypeError(pburg, x, 4, { NFFT: 12 });
    expectRangeError(pyulear, x, 4, { nfft: 0 });
  });
});

describe('conversions (rows 5, 6, 32, 33, 36, 52-54, 62-65, 69)', () => {
  it('links the polynomial, the autocorrelation and the reflection coefficients', () => {
    const fromAc = ac2poly(c.r);
    expectClose(fromAc.a, c.a);
    expectClose(fromAc.e, c.e);
    const rc = ac2rc(c.r);
    expectClose(rc.k, c.k);
    expectClose(rc.r0, c.r0);
    expectClose(poly2ac(c.a, c.e), c.r);
    const fromPoly = poly2rc(c.a, c.e);
    expectClose(fromPoly.k, c.k);
    expectClose(fromPoly.r0, c.r0);
    const poly = rc2poly(c.k, c.r0);
    expectClose(poly.a, c.a);
    expectClose(poly.e, c.e);
    expectClose(rc2ac(c.k, c.r0), c.r);
  });

  it('inverts the Levinson recursion', () => {
    const { r, u, k, e } = rlevinson(c.a, c.e);
    expectClose(r, c.r);
    expectClose(k, c.k);
    expectClose(e, c.errors.slice(1));
    // Column j of u holds the order-j polynomial, last coefficient first.
    c.ladder.forEach((a, j) => {
      expectClose(
        u.map((row) => row[j]),
        [...a].reverse().concat(new Array(c.a.length - a.length).fill(0))
      );
    });
  });

  it('converts to inverse sines, log area ratios and line spectral frequencies', () => {
    expectClose(rc2is(c.k), c.is);
    expectClose(is2rc(c.is), c.k);
    expectClose(rc2lar(c.k), c.lar);
    expectClose(lar2rc(c.lar), c.k);
    expectClose(poly2lsf(c.a), c.lsf, 1e-11);
    expectClose(lsf2poly(c.lsf), c.a, 1e-11);
  });

  it('works for an odd order', () => {
    const a = c.ladder[3];
    expect(poly2lsf(a)).toHaveLength(3);
    expectClose(lsf2poly(poly2lsf(a)), a, 1e-11);
  });

  it('rejects values outside the domain', () => {
    expectRangeError(rc2is, [1.5]);
    expectRangeError(is2rc, [2]);
    expectRangeError(rc2lar, [-1]);
    expectRangeError(poly2lsf, [1, 0, 4]);
    expectRangeError(lsf2poly, [1, 4]);
    expectRangeError(poly2ac, [0, 1], 1);
    expectTypeError(rc2ac, [0.1], '1');
  });
});

describe('rational models (rows 30, 31, 57, 87)', () => {
  const r = spectralReference<
    Record<'h' | 'u' | 'y' | 'wz' | 'weight' | 'ws', number[]> &
      Record<
        | 'prony'
        | 'stmcb'
        | 'stmcbInput'
        | 'invfreqz'
        | 'invfreqzBest'
        | 'invfreqs'
        | 'invfreqsBest',
        Filter
      > & { hz: Cx[]; hs: Cx[] }
  >('rational');
  const same = (actual: Filter, expected: Filter, tol: number): void => {
    expectClose(actual.b, expected.b, tol);
    expectClose(actual.a, expected.a, tol);
  };

  it('fits an impulse response with prony and stmcb', () => {
    same(prony(r.h, 2, 2), r.prony, 1e-11);
    same(stmcb(r.h, 2, 2), r.stmcb, 1e-10);
    same(
      stmcb(r.y, 2, 2, { input: r.u, iterations: 3, initial: [1, -0.5, 0.2] }),
      r.stmcbInput,
      1e-10
    );
  });

  it('solves the equation-error problem without iterations', () => {
    same(invfreqz(r.hz, r.wz, 2, 2, { weights: r.weight }), r.invfreqz, 1e-10);
    same(invfreqs(r.hs, r.ws, 1, 2), r.invfreqs, 1e-10);
  });

  it('reaches the output-error minimum of scipy.optimize.least_squares', () => {
    // 1e-6: a minimum is flat, so two optimizers agree on the parameters to about sqrt(eps).
    const options = { iterations: 100, tolerance: 1e-14 };
    same(invfreqz(r.hz, r.wz, 2, 2, { ...options, weights: r.weight }), r.invfreqzBest, 1e-6);
    same(invfreqs(r.hs, r.ws, 1, 2, options), r.invfreqsBest, 1e-6);
  });

  it('recovers an exact response', () => {
    const w = [0.2, 0.9, 1.4, 2.2, 3];
    const h = w.map((v) => {
      // 1 / (1 - 0.5 exp(-iv))
      const [re, im] = [1 - 0.5 * Math.cos(v), 0.5 * Math.sin(v)];
      const d = re * re + im * im;
      return { re: re / d, im: -im / d };
    });
    same(invfreqz(h, w, 0, 1), { b: [1], a: [1, -0.5] }, 1e-12);
  });

  it('rejects wrong input', () => {
    expectRangeError(prony, [], 2, 2);
    expectRangeError(prony, [1, 2], -1, 2);
    expectRangeError(invfreqz, r.hz, r.ws.slice(1), 2, 2);
    expectRangeError(stmcb, r.h, 2, 2, { initial: [0, 1] });
    expectTypeError(invfreqs, r.hs, r.ws, 1, '2');
  });
});

describe('subspace estimates (rows 46, 50, 70, 71; #1699 row 21)', () => {
  interface Case {
    p: number;
    m: number;
    values: number[];
    music: number[];
    eig: number[];
    rootmusic: [number[], number[]];
    rooteig: [number[], number[]];
  }
  const r = spectralReference<{ z: Cx[]; complex: Case; real: Case }>('subspace');
  const mean = x.reduce((s, v) => s + v, 0) / x.length;
  const centered = x.map((v) => v - mean);
  const sorted = (f: number[], power: number[]): [number[], number[]] => {
    const order = f.map((_, i) => i).sort((a, b) => f[a] - f[b]);
    return [order.map((i) => f[i]), order.map((i) => power[i])];
  };

  it.each([
    ['complex', r.z, r.complex],
    ['real', centered, r.real],
  ] as const)('matches the eigenvector definition for %s data', (_, data, expected) => {
    const options: PseudospectrumOptions = { nperseg: expected.m, nfft: 64 };
    const m = pmusic(data, expected.p, options);
    expectClose(m.eigenvalues, expected.values, 1e-11);
    // The pseudospectrum is the inverse of a small sum: 1e-8 of the largest value.
    expectClose(m.pseudospectrum, expected.music, 1e-8);
    expectClose(peig(data, expected.p, options).pseudospectrum, expected.eig, 1e-8);
    const root = rootmusic(data, expected.p, { nperseg: expected.m });
    const [f, power] = sorted(root.frequencies, root.powers);
    // 1e-6: the roots are close to pairs of double roots on the unit circle.
    expectClose(f, expected.rootmusic[0], 1e-6);
    expectClose(power, expected.rootmusic[1], 1e-6);
    const eig = rooteig(data, expected.p, { nperseg: expected.m });
    const [fe, pe] = sorted(eig.frequencies, eig.powers);
    expectClose(fe, expected.rooteig[0], 1e-6);
    expectClose(pe, expected.rooteig[1], 1e-6);
  });

  it('accepts a correlation matrix', () => {
    // Exponentials of power 1 and 0.4 plus noise of power 0.1: the result is exact.
    const f = [0.1, 0.27];
    const P = [1, 0.4];
    const R = Array.from({ length: 6 }, (_, i) =>
      Array.from({ length: 6 }, (_, j) => ({
        re: f.reduce(
          (s, v, k) => s + P[k] * Math.cos(2 * Math.PI * v * (i - j)),
          i === j ? 0.1 : 0
        ),
        im: f.reduce((s, v, k) => s + P[k] * Math.sin(2 * Math.PI * v * (i - j)), 0),
      }))
    );
    const root = rootmusic(R, 2, { corr: true });
    const [freq, power] = sorted(root.frequencies, root.powers);
    expectClose(freq, f, 1e-6);
    expectClose(power, P, 1e-6);
  });

  it('gives the noise-space spectrum of Mathcad music', () => {
    const E = [
      [0.5, 0.1, -0.4, 0.3],
      [0.2, -0.7, 0.1, 0.6],
      [0.3, 0.2, 0.8, -0.1],
      [0.4, 0.6, 0.2, 0.5],
    ];
    // 1 / sum_k |sum_i conj(v_ik) exp(2 pi i f n)|^2 over the last two columns at f = 0, 1/4, 1/2.
    const expected = [0, 1, 2].map((bin) => {
      let sum = 0;
      for (const col of [2, 3]) {
        const re = E.reduce((s, row, i) => s + row[col] * Math.cos((Math.PI * bin * i) / 2), 0);
        const im = E.reduce((s, row, i) => s + row[col] * Math.sin((Math.PI * bin * i) / 2), 0);
        sum += re * re + im * im;
      }
      return 1 / sum;
    });
    expectClose(music(E, 2), expected);
    expectRangeError(music, E, 5);
    expectRangeError(music, [[1], [2]], 1);
  });

  it('rejects wrong input', () => {
    expectRangeError(pmusic, r.z, 8, { nperseg: 8 });
    expectRangeError(peig, [], 1);
    expectRangeError(rootmusic, [[1, 2, 3]], 1, { corr: true });
    expectTypeError(rooteig, r.z, 'two');
    expect(() => callRaw(pmusic, r.z, 2, { size: 3 })).toThrow(TypeError);
  });
});
