/**
 * Issue #1666: discretization, block operations, Gramians, reduction, separation, canonical
 * forms and descriptor models against Octave (control 4.0.1), SciPy and python-control.
 * Reference files: control-1666-octave.json, control-1666-python.json (generators next to
 * them). Realizations are not unique, so systems are compared by their transfer matrices.
 */
import { describe, expect, it } from 'vitest';
import {
  absorbDelay,
  appendSystems,
  augstate,
  balreal,
  balred,
  bdschur,
  c2d,
  canon,
  compreal,
  covar,
  ctrbf,
  d2c,
  d2d,
  delayss,
  dlyapchol,
  drss,
  dsort,
  dss,
  dss2ss,
  dssdata,
  esort,
  freqsep,
  gram,
  hsvd,
  imp2exp,
  isStableSystem,
  isproper,
  lft,
  lyapchol,
  minreal,
  modalreal,
  modalsep,
  modred,
  modsep,
  obsvf,
  pade,
  pole,
  prescale,
  rss,
  seriesConnect,
  sminreal,
  ss,
  ss2ss,
  stabsep,
  tf,
  thiran,
  totaldelay,
  xperm,
  zpk,
} from '../../../src/index.js';
import {
  asColumn,
  asMatrix,
  expectMatrix,
  expectPoints,
  expectResponse,
  expectSameSystem,
  expectVector,
  plantModel,
  points,
} from '../model-checks.js';
import oct from './control-1666-octave.json' with { type: 'json' };
import py from './control-1666-python.json' with { type: 'json' };

const M = plantModel(oct.plants.M);
const MD = plantModel(oct.plants.MD);
const W = plantModel(oct.plants.W);
const G = tf(oct.plants.G.num, oct.plants.G.den);
const mul = (A: number[][], B: number[][]): number[][] =>
  A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const T = (A: number[][]): number[][] => A[0].map((_, j) => A.map((r) => r[j]));
const eye = (n: number): number[][] =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_2, j) => (i === j ? 1 : 0)));

describe('c2d, d2c, d2d (#1666 rows 8, 14, 15)', () => {
  it('discretizes with every method', () => {
    expectResponse(c2d(M, 0.2), oct.z, oct.c2d.zoh, 1e-12);
    expectResponse(c2d(M, 0.2, 'foh'), oct.z, oct.c2d.foh, 1e-12);
    expectResponse(c2d(M, 0.2, 'foh'), oct.z, py.c2d.foh, 1e-12);
    expectResponse(c2d(M, 0.2, 'tustin'), oct.z, oct.c2d.tustin, 1e-12);
    expectResponse(
      c2d(M, 0.2, { method: 'prewarp', prewarpFrequency: 2 }),
      oct.z,
      oct.c2d.prewarp,
      1e-12
    );
    expectResponse(c2d(G, 0.2, 'matched'), oct.z, oct.c2d.matched, 1e-11);
    const strict = ss(M.A, M.B, M.C, [
      [0, 0],
      [0, 0],
    ]);
    expectResponse(c2d(strict, 0.2, 'impulse'), oct.z, py.c2d.impulse, 1e-12);
  });

  it('converts back and resamples', () => {
    expectResponse(d2c(MD), oct.s, oct.d2c.zoh, 1e-11);
    expectResponse(d2c(MD, 'tustin'), oct.s, oct.d2c.tustin, 1e-12);
    expectResponse(
      d2c(MD, { method: 'prewarp', prewarpFrequency: 3 }),
      oct.s,
      oct.d2c.prewarp,
      1e-12
    );
    expectResponse(d2d(MD, 0.25), oct.z, oct.d2d.zoh, 1e-11);
    expectResponse(d2d(MD, 0.25, 'tustin'), oct.z, oct.d2d.tustin, 1e-12);
    for (const m of ['zoh', 'foh', 'impulse', 'tustin'] as const) {
      const p =
        m === 'impulse'
          ? ss(M.A, M.B, M.C, [
              [0, 0],
              [0, 0],
            ])
          : M;
      expectSameSystem(d2c(c2d(p, 0.2, m), m), p, 1e-11);
    }
    expectSameSystem(d2c(c2d(G, 0.2, 'matched'), 'matched'), G, 1e-10);
  });

  it('keeps the model type and rejects bad input', () => {
    expect(c2d(G, 0.1).dt).toBe(0.1);
    expect(() => c2d(G, 0)).toThrow(RangeError);
    expect(() => c2d(G, Number.NaN)).toThrow(RangeError);
    expect(() => c2d(MD, 0.1)).toThrow();
    expect(() => c2d(G, 0.1, 'bogus' as 'zoh')).toThrow();
    expect(() => d2c(G)).toThrow();
    // A negative real pole becomes a complex pair with the same samples.
    const alt = d2c(tf([1], [1, 0.5], { dt: 1 }));
    expectPoints(pole(alt), [
      { re: Math.log(0.5), im: Math.PI },
      { re: Math.log(0.5), im: -Math.PI },
    ]);
    expectSameSystem(c2d(alt, 1), tf([1], [1, 0.5], { dt: 1 }), 1e-9);
    expect(() => d2c(tf([1], [1, -0.5], { dt: 1 }), 'impulse')).toThrow(RangeError);
    // A pole at z = 0 has no zero-order-hold equivalent.
    expect(() => d2c(tf([1], [1, 0], { dt: 1 }))).toThrow(RangeError);
  });
});

describe('block operations (rows 2, 3, 48, 79, 87)', () => {
  it('append, augstate, lft', () => {
    expectResponse(appendSystems(M, W), oct.s, oct.append);
    expectResponse(augstate(M), oct.s, oct.augstate);
    const k = ss([[-4]], [[1]], [[0.5]], [[0.2]]);
    expectResponse(lft(M, k), oct.s, oct.lft.lower);
    expectResponse(lft(k, M), oct.s, oct.lft.upper);
    expectResponse(lft(M, plantModel(oct.lftSys2), 1, 1), oct.s, oct.lft.star);
    expect(() => appendSystems()).toThrow();
    expect(() => appendSystems(M, MD)).toThrow();
  });

  it('ss2ss and xperm', () => {
    const P = xperm(M, [2, 0, 3, 1]);
    expectMatrix(P.A, oct.xperm.a, 0);
    expectMatrix(P.B, oct.xperm.b, 0);
    expectMatrix(P.C, oct.xperm.c, 0);
    expect(() => xperm(M, [0, 0, 1, 2])).toThrow(RangeError);
    const X = [
      [1, 2, 0, 0],
      [0, 1, 0, 1],
      [0, 0, 2, 0],
      [1, 0, 0, 1],
    ];
    const S = ss2ss(M, X);
    expectSameSystem(S, M);
    expectMatrix(S.B, mul(X, M.B));
    expect(() =>
      ss2ss(
        M,
        eye(4).map((r) => r.map(() => 1))
      )
    ).toThrow(RangeError);
  });
});

describe('Gramians (rows 12, 20, 38, 39, 55)', () => {
  it('gram, hsvd, covar', () => {
    expectMatrix(gram(M, 'c'), oct.gram.c);
    expectMatrix(gram(M, 'o'), oct.gram.o);
    expectMatrix(gram(MD, 'c'), oct.gram.dc);
    expectMatrix(gram(MD, 'o'), oct.gram.do);
    const R = gram(M, 'cf');
    expectMatrix(mul(T(R), R), oct.gram.c);
    expectVector(hsvd(M), oct.hsvd.c);
    expectVector(hsvd(MD), oct.hsvd.d);
    const c = covar(
      ss(M.A, M.B, M.C, [
        [0, 0],
        [0, 0],
      ]),
      [
        [2, 0.5],
        [0.5, 1],
      ]
    );
    expectMatrix(c.P, oct.covar.P);
    expectMatrix(c.Q, oct.covar.Q);
    const d = covar(MD, 3);
    expectMatrix(d.P, oct.covar.dP);
    expectMatrix(d.Q, oct.covar.dQ);
    // White noise through a feedthrough has infinite variance.
    expect(covar(M, 1).P[1][1]).toBe(Number.POSITIVE_INFINITY);
    expect(hsvd(W)[0]).toBe(Number.POSITIVE_INFINITY);
    expect(() => gram(W, 'c')).toThrow(RangeError);
  });

  it('lyapchol and dlyapchol', () => {
    const { a, b } = oct.plants.M;
    const sq = (R: number[][]): number[][] => {
      R.forEach((r, i) => r.forEach((v, j) => j < i && expect(v).toBe(0)));
      return mul(T(R), R);
    };
    expectMatrix(sq(lyapchol(a, b)), oct.lyapchol);
    expectMatrix(sq(lyapchol(a, b, oct.E)), oct.lyapcholE);
    expectMatrix(sq(dlyapchol(oct.plants.MD.a, b)), oct.dlyapchol);
    expectMatrix(sq(dlyapchol(oct.plants.MD.a, b, oct.E)), oct.dlyapcholE);
    expect(() => lyapchol([[1]], [[1]])).toThrow(RangeError);
    expect(() => dlyapchol([[1.5]], [[1]])).toThrow(RangeError);
  });
});

describe('reduction (rows 4, 5, 13, 57, 60, 64, 73, 77)', () => {
  it('balreal gives equal diagonal Gramians', () => {
    for (const [sys, sv] of [
      [M, oct.hsvd.c],
      [MD, oct.hsvd.d],
    ] as const) {
      const r = balreal(sys);
      expectVector(r.g, sv);
      const D = sv.map((v, i) => sv.map((_, j) => (i === j ? v : 0)));
      expectMatrix(gram(r.sys, 'c'), D, 1e-11);
      expectMatrix(gram(r.sys, 'o'), D, 1e-11);
      expectMatrix(mul(r.T, r.Ti), eye(4), 1e-11);
      expectMatrix(mul(mul(r.T, sys.A), r.Ti), r.sys.A, 1e-11);
    }
  });

  it('balred and modred', () => {
    expectResponse(balred(M, 2, { method: 'truncate' }), oct.s, oct.balred.truncate, 1e-11);
    expectResponse(balred(M, 2), oct.s, oct.balred.matchdc, 1e-11);
    expect(balred(M, [1, 3]).map((s) => s.states)).toEqual([1, 3]);
    const b = balreal(M).sys;
    expectSameSystem(modred(b, [2, 3]), balred(M, 2), 1e-11);
    expectSameSystem(modred(b, [2, 3], 'truncate'), balred(M, 2, { method: 'truncate' }), 1e-11);
    // An unstable mode is kept.
    expectPoints(pole(balred(W, 1)), [{ re: 1, im: 0 }]);
    expect(() => balred(M, -1)).toThrow(RangeError);
    expect(() => modred(M, [7])).toThrow(RangeError);
  });

  it('ctrbf and obsvf', () => {
    const { a, b, c } = oct.stair;
    const B = asColumn(b);
    const C = asMatrix(c);
    const r = ctrbf(a, B, C);
    const nc = r.k.reduce((s, v) => s + v, 0);
    expect(nc).toBe(oct.ctrbf.nc);
    const nu = 3 - nc;
    expectMatrix(mul(mul(r.T, a), T(r.T)), r.Abar, 1e-14);
    // [Auc 0; A21 Ac], [0; Bc]: the uncontrollable modes come first.
    expectPoints(
      pole(
        ss(
          r.Abar.slice(0, nu).map((v) => v.slice(0, nu)),
          eye(nu),
          eye(nu),
          null
        )
      ),
      points(oct.ctrbf.unc)
    );
    r.Bbar.slice(0, nu).forEach((v) => expect(Math.abs(v[0])).toBeLessThan(1e-14));
    const o = obsvf(a, B, C);
    const no = o.k.reduce((s, v) => s + v, 0);
    expect(no).toBe(oct.obsvf.no);
    expectPoints(
      pole(
        ss(
          o.Abar.slice(0, 3 - no).map((v) => v.slice(0, 3 - no)),
          eye(3 - no),
          eye(3 - no),
          null
        )
      ),
      points(oct.obsvf.uno)
    );
    o.Cbar[0].slice(0, 3 - no).forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-14));
  });

  it('minreal, sminreal and prescale', () => {
    const big = ss(
      [...M.A.map((r) => [...r, 0]), [0, 0, 0, 0, -5]],
      [...M.B, [0, 0]],
      M.C.map((r, i) => [...r, i + 1]),
      M.D
    );
    const r = minreal(big);
    expect(pole(r).length).toBe(oct.minreal.order);
    expectResponse(r, oct.s, oct.minreal.resp, 1e-11);
    expect(sminreal(big).states).toBe(4);
    expectSameSystem(sminreal(big), M, 1e-13);
    // The cancellation is exact in value but not in structure: sminreal keeps it.
    const hidden = ss(
      [
        [-1, 0],
        [0, -2],
      ],
      [[1], [1]],
      [[1, 0]],
      [[0]]
    );
    expect(sminreal(hidden).states).toBe(1);
    const t = minreal(tf([1, 3, 2], [1, 6, 11, 6]));
    expectPoints(pole(t), [{ re: -3, im: 0 }], 1e-9);
    expect(pole(minreal(zpk([-1], [-1, -2], 3)))).toEqual([{ re: -2, im: 0 }]);
    const { a, b, c } = oct.prescale.plant;
    const sys = ss(a, asColumn(b), asMatrix(c), [[0]]);
    const p = prescale(sys);
    expectResponse(p.sys, oct.s, oct.prescale.resp, 1e-12);
    p.sys.A.forEach((row, i) =>
      row.forEach((v, j) => expect(v).toBe(p.SL[i] * sys.A[i][j] * p.SR[j]))
    );
    const spread = (A: number[][]): number => Math.max(...A.flat().map(Math.abs));
    expect(spread(p.sys.A)).toBeLessThan(1e3);
  });
});

describe('modal and canonical forms (rows 7, 9, 11, 22, 25, 42, 58, 59, 61, 32, 75, 21, 81)', () => {
  it('bdschur decouples the spectrum and keeps close eigenvalues together', () => {
    const A = [
      [1, 5, 2, 0],
      [-1, 1, 3, 1],
      [0, 0, 4, 1],
      [0, 0, 0, 4 + 1e-9],
    ];
    const r = bdschur(A);
    expect(r.blks.reduce((s, v) => s + v, 0)).toBe(4);
    expect([...r.blks].sort()).toEqual([2, 2]);
    expectMatrix(mul(mul(r.T, r.B), r.Ti), A, 1e-12);
    let at = 0;
    for (const n of r.blks) {
      for (let i = at; i < at + n; i++) {
        r.B[i].forEach((v, j) => (j < at || j >= at + n) && expect(v).toBe(0));
      }
      at += n;
    }
    expect(
      bdschur([
        [1, 1],
        [0, 2],
      ]).blks
    ).toEqual([1, 1]);
    expect(() => bdschur([[1, 2]])).toThrow();
  });

  it('modalreal and canon', () => {
    const r = modalreal(M);
    expectSameSystem(r.sys, M);
    expectMatrix(mul(mul(r.TL, M.A), r.TR), r.sys.A, 1e-12);
    const sizes = points(py.freqsep.poles).filter((z) => z.im === 0).length;
    expect(r.blks.filter((b) => b === 1).length).toBe(sizes);
    const i = r.blks.indexOf(2);
    const at = r.blks.slice(0, i).reduce((s, v) => s + v, 0);
    expect(r.sys.A[at][at]).toBeCloseTo(r.sys.A[at + 1][at + 1], 12);
    expect(r.sys.A[at][at + 1]).toBeCloseTo(-r.sys.A[at + 1][at], 12);
    const c = canon(W, 'companion');
    expectMatrix(c.sys.A, py.companion.A, 1e-12);
    expectMatrix(c.T, py.companion.T, 1e-12);
    expectSameSystem(canon(M).sys, M);
    expect(() =>
      canon(
        ss(
          [
            [1, 0],
            [0, 1],
          ],
          [[1], [0]],
          [[1, 1]],
          [[0]]
        ),
        'companion'
      )
    ).toThrow(RangeError);
  });

  it('compreal', () => {
    const c = compreal(tf([5, 4], [1, 3, 2]));
    expect(c.A).toEqual([
      [0, 1],
      [-2, -3],
    ]);
    expect(c.B).toEqual([[0], [1]]);
    expect(c.C).toEqual([[4, 5]]);
    const o = compreal(tf([5, 4], [1, 3, 2]), 'o');
    expect(o.A).toEqual([
      [0, -2],
      [1, -3],
    ]);
    expect(o.B).toEqual([[4], [5]]);
    expectSameSystem(compreal(M), M, 1e-9);
    expectSameSystem(compreal(M, 'o'), M, 1e-9);
  });

  it('dsort and esort', () => {
    expect(dsort(oct.dsort.in).s.map((z) => z.re)).toEqual(oct.dsort.out);
    expect(dsort(oct.dsort.in).ndx).toEqual([2, 1, 0, 3]);
    expect(esort(oct.esort.in).s.map((z) => z.re)).toEqual(oct.esort.out);
    expect(esort([{ re: -1, im: 2 }, { re: -1, im: -2 }, 3]).ndx[0]).toBe(2);
    expect(dsort([])).toEqual({ s: [], ndx: [] });
  });

  it('imp2exp', () => {
    expectMatrix(
      imp2exp(
        [
          [1, -1, 7],
          [0, 1, 2],
        ],
        [0, 1],
        [2]
      ),
      [[-9], [-2]],
      1e-15
    );
    expect(() =>
      imp2exp(
        [
          [1, 1, 0],
          [1, 1, 1],
        ],
        [0, 1],
        [2]
      )
    ).toThrow(RangeError);
    expect(() => imp2exp([[1, 1]], [0], [5])).toThrow(RangeError);
  });

  it('stabsep, freqsep, modalsep, modsep', () => {
    const s = stabsep(W);
    expectResponse(s.stable, oct.s, py.stabsep.stable, 1e-11);
    expectResponse(s.unstable, oct.s, py.stabsep.unstable, 1e-11);
    expect(stabsep(W, { mode: 2 }).stable.states).toBe(1);
    const f = freqsep(M, py.freqsep.cut);
    expectResponse(f.fast, oct.s, py.freqsep.fast, 1e-11);
    expect(f.fast.states).toBe(3);
    expectMatrix(f.slow.D, M.D, 0);
    const m = modsep(M, 2, (p) => (Math.hypot(p.re, p.im) >= py.freqsep.cut ? 2 : 1));
    expectResponse(m.components[1], oct.s, py.freqsep.fast, 1e-11);
    expect(
      modalsep(M)
        .components.map((c) => c.states)
        .sort()
    ).toEqual([1, 1, 2]);
    expect(modalsep(M).staticGain.D).toEqual(M.D);
    // A region that splits a conjugate pair is an error.
    expect(() => modsep(M, 2, (p) => (p.im > 0 ? 2 : 1))).toThrow(RangeError);
  });

  it('rss and drss draw stable systems', () => {
    for (let seed = 0; seed < 30; seed++) {
      const c = rss(5, 2, 3, { seed });
      expect([c.states, c.outputs, c.inputs, c.dt]).toEqual([5, 2, 3, 0]);
      expect(Math.max(...pole(c).map((z) => z.re))).toBeLessThan(1e-10);
      const d = drss(5, 2, 3, { seed, strictlyProper: true });
      expect(d.dt).toBe(1);
      expect(Math.max(...pole(d).map((z) => Math.hypot(z.re, z.im)))).toBeLessThan(1);
      expect(d.D.flat().every((v) => v === 0)).toBe(true);
    }
    expect(rss(3, 1, 1, { seed: 4 }).A).toEqual(rss(3, 1, 1, { seed: 4 }).A);
    expect(() => rss(-1)).toThrow(RangeError);
    expect(() => rss(1025)).toThrow(RangeError);
    expect(() => drss(2, 1000001, 1)).toThrow(RangeError);
    expect(rss(3, 1, 1, { seed: 4 }).states).toBe(3);
  });
});

describe('descriptor models (rows 23, 24, 44, 45)', () => {
  it('dss, dssdata, dss2ss', () => {
    const { a, b, c, d } = oct.plants.M;
    const sys = dss(a, b, c, d, oct.E);
    expectResponse(sys, oct.s, oct.dss);
    expectResponse(dss2ss(sys), oct.s, oct.dss, 1e-11);
    expect(dssdata(sys).E).toEqual(oct.E);
    expect(dssdata(M).E).toEqual(eye(4));
    // Index-2 pencil with a pole at infinity: improper as s -> infinity.
    const { A, B, C, E, resp } = py.descriptor;
    const alg = dss(A, B, C, null, E);
    expectResponse(alg, oct.s, resp);
    expect(isproper(alg)).toBe(false);
    expect(() => dss2ss(alg)).toThrow(RangeError);
    expect(() => dss([[1]], [[1]], [[1]], null, [[0, 1]])).toThrow(RangeError);
  });

  it('isproper and isStableSystem', () => {
    expect(isproper(G)).toBe(true);
    expect(isproper(tf([1, 0, 0], [1, 1]))).toBe(false);
    expect(isStableSystem(M)).toBe(true);
    expect(isStableSystem(W)).toBe(false);
    expect(isStableSystem(tf([1], [1, 0]))).toBe(false);
    expect(isStableSystem(tf([1], [1, -0.5], { dt: 1 }))).toBe(true);
    expect(isStableSystem(tf([1], [1, -1.5], { dt: 1 }))).toBe(false);
  });
});

describe('delays (rows 1, 18, 65, 83, 84)', () => {
  it('pade and thiran', () => {
    for (const { T: tau, N, num, den } of py.pade) {
      const p = pade(tau, N);
      expectVector(p.num, num, 1e-12);
      expectVector(p.den, den, 1e-12);
    }
    expectVector(thiran(0.27, 0.1).num, oct.thiran.num, 1e-12);
    expectVector(thiran(0.27, 0.1).den, oct.thiran.den, 1e-12);
    expect(pade(0, 3).num).toEqual(pade(0, 3).den);
    expect(() => pade(-1, 2)).toThrow(RangeError);
    expect(() => pade(1, 1.5)).toThrow(RangeError);
    expect(() => thiran(-1, 1)).toThrow(RangeError);
    // pade(sys, N) replaces the delay of a model.
    const p = pade(tf([1], [1, 1], { inputDelay: [0.3] }), 3);
    const { num, den } = py.pade[1];
    expectSameSystem(p, seriesConnect(tf(num, den), tf([1], [1, 1])), 1e-12);
    expect(pole(p).length).toBe(4);
    expect(totaldelay(p)).toEqual([[0]]);
  });

  it('delayss evaluates the exact transfer function', () => {
    const sys = delayss(
      [
        [-1, 0.5],
        [0, -2],
      ],
      [[1], [0]],
      [[1, 2]],
      null,
      [
        {
          delay: 0.7,
          a: [
            [0.2, 0.1],
            [0, -0.4],
          ],
        },
        { delay: 1.2, b: [[0.5], [0.3]] },
      ]
    );
    expectResponse(sys, oct.s, py.delayss, 1e-13);
    expect(() => delayss([[0]], [[1]], [[1]], null, [{ delay: -1 }])).toThrow(RangeError);
  });

  it('absorbDelay and totaldelay', () => {
    const H = tf([1, 0.5], [1, -0.9, 0.2], { dt: 0.1, inputDelay: [2], outputDelay: [1] });
    expect(totaldelay(H)).toEqual([[3]]);
    const a = absorbDelay(H);
    expectResponse(a, oct.z, py.absorbDelay, 1e-12);
    expect(totaldelay(a)).toEqual([[0]]);
    expect(() => absorbDelay(tf([1], [1, 1], { inputDelay: [1] }))).toThrow(RangeError);
    expect(absorbDelay(G)).toBe(G);
  });
});
