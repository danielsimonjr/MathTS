/**
 * Issue #1666: Riccati and Lyapunov equations, regulators, estimators, model data, PID
 * controllers and frequency-domain measures against Octave (control 4.0.1), SciPy and
 * independent NumPy formulas (see the generators next to the JSON files).
 */
import { describe, expect, it } from 'vitest';
import {
  FrequencyResponseDataModel,
  type FreqRespResult,
  care,
  dare,
  db2mag,
  dlyap,
  dss,
  estim,
  evalfr,
  feedback,
  filt,
  frd,
  frdata,
  freqresp,
  gcare,
  gdare,
  gensig,
  getPassiveIndex,
  getPeakGain,
  icare,
  idare,
  isPassive,
  isStableSystem,
  kalman,
  kalmd,
  lqg,
  lqgreg,
  lqgtrack,
  lqi,
  lqrd,
  lqry,
  mag2db,
  margin,
  nichols,
  nyquist,
  pid,
  pid2,
  piddata,
  pidstd,
  pidstd2,
  pidstddata,
  pidtune,
  reg,
  seriesConnect,
  sigma,
  spectralfact,
  ss,
  ssdata,
  systemBandwidth,
  tf,
  tfdata,
  tzero,
  upsample,
  zpk,
  zpkdata,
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
const G = tf(oct.plants.G.num, oct.plants.G.den);
const T = (A: number[][]): number[][] => A[0].map((_, j) => A.map((r) => r[j]));
const { A, Q } = oct.ric;
const E = oct.ric.E;
const B = asColumn(oct.ric.B);
const S = asColumn(oct.ric.S);
const R = asMatrix(oct.ric.R);
const Rn = [
  [1, 0.1],
  [0.1, 0.5],
];
const Gw = [[1], [0], [1], [0]];
const withNoise = (p: typeof M): typeof M =>
  ss(
    p.A,
    p.B.map((r, i) => [...r, ...Gw[i]]),
    p.C,
    p.D.map((r) => [...r, 0]),
    p.dt
  );

describe('Riccati and Lyapunov equations (rows 10, 16, 19, 33, 34, 40, 41)', () => {
  it('care and icare with cross weight, descriptor matrix and quadratic term', () => {
    const X = care(A, B, Q, R, S) as number[][];
    expectMatrix(X, oct.care.S.X, 1e-12);
    expectMatrix(care(A, B, Q, R, S, E) as number[][], oct.care.SE.X, 1e-12);
    expectMatrix(care(A, B, Q, R, null, null) as number[][], care(A, B, Q, R) as number[][], 0);
    const r = icare(A, B, Q, R, S, E);
    expectMatrix(r.X, oct.care.SE.X, 1e-12);
    expectMatrix(r.K, asMatrix(oct.care.SE.K), 1e-12);
    expectPoints(r.L, points(oct.care.SE.L));
    const g = icare(A, B, Q, R, S, E, py.icareG.G);
    expectMatrix(g.X, py.icareG.X, 1e-12);
    expectMatrix(g.K, py.icareG.K, 1e-12);
    expectPoints(g.L, points(py.icareG.L));
    expect(() => icare([[1]], [[0]], [[1]])).toThrow(RangeError); // not stabilizable
    expect(() => icare([[1]], [[1]], [[1]], [[0]])).toThrow(RangeError); // singular R
    expect(() => icare([[1, 2]], [[1]], [[1]])).toThrow();
  });

  it('dare and idare', () => {
    expectMatrix(dare(A, B, Q, R, S) as number[][], oct.dare.S.X, 1e-12);
    expectMatrix(dare(A, B, Q, R, S, E) as number[][], oct.dare.SE.X, 1e-12);
    const r = idare(A, B, Q, R, S, E);
    expectMatrix(r.X, oct.dare.SE.X, 1e-12);
    expectMatrix(r.K, asMatrix(oct.dare.SE.K), 1e-12);
    expectPoints(r.L, points(oct.dare.SE.L));
    // A singular state matrix (a pure delay) is allowed: X = Q + ..., scalar check by hand:
    // A = 0 gives X = Q and K = 0.
    expectMatrix(idare([[0]], [[1]], [[3]], [[2]]).X, [[3]], 1e-14);
  });

  it('gcare and gdare solve the pencil forms', () => {
    // [A F S1; G -A' -S2; S2' S1' R] with F = 0, G = -Q, S1 = B, S2 = S.
    const [n, m] = [2, 1];
    const pad = (k: number): number[] => new Array<number>(k).fill(0);
    const H = [
      ...A.map((r, i) => [...r, ...pad(n), ...B[i]]),
      ...Q.map((r, i) => [...r.map((v) => -v), ...T(A)[i].map((v) => -v), ...S[i].map((v) => -v)]),
      ...T(S).map((r, i) => [...r, ...T(B)[i], ...R[i]]),
    ];
    const J = [
      ...E.map((r) => [...r, ...pad(n + m)]),
      ...T(E).map((r) => [...pad(n), ...r, ...pad(m)]),
      ...R.map(() => pad(2 * n + m)),
    ];
    const c = gcare(H, J, 2);
    expectMatrix(c.X, oct.care.SE.X, 1e-11);
    expectPoints(c.L, points(oct.care.SE.L));
    const HD = [
      ...A.map((r, i) => [...r, ...pad(n), ...B[i]]),
      ...Q.map((r, i) => [...r.map((v) => -v), ...T(E)[i], ...S[i].map((v) => -v)]),
      ...T(S).map((r, i) => [...r, ...pad(n), ...R[i]]),
    ];
    const JD = [
      ...E.map((r) => [...r, ...pad(n + m)]),
      ...T(A).map((r) => [...pad(n), ...r, ...pad(m)]),
      ...T(B).map((r) => [...pad(n), ...r.map((v) => -v), ...pad(m)]),
    ];
    const d = gdare(HD, JD, 2);
    expectMatrix(d.X, oct.dare.SE.X, 1e-11);
    expectPoints(d.L, points(oct.dare.SE.L));
    expect(() => gcare([[1, 0, 0]], [[1, 0, 0]])).toThrow();
  });

  it('dlyap generalized and Sylvester forms', () => {
    const { a } = oct.plants.MD;
    const b = oct.plants.M.b;
    const q = b.map((r) => b.map((s) => r[0] * s[0] + r[1] * s[1]));
    expectMatrix(dlyap(a, q) as number[][], oct.dlyap.X);
    expectMatrix(
      dlyap(
        a,
        [
          [0.5, 0.1],
          [0, -0.3],
        ],
        b
      ) as number[][],
      oct.dlyap.sylv
    );
    expectMatrix(dlyap(a, q, [], oct.E) as number[][], oct.dlyap.gen);
    expectMatrix(dlyap(a, q, null, oct.E) as number[][], oct.dlyap.gen);
    // Eigenvalue product 1: no unique solution.
    expect(() => dlyap([[2]], [[0.5]], [[1]])).toThrow(/singular/);
  });
});

describe('regulators (rows 49, 50, 51, 52, 53, 54, 74)', () => {
  it('lqry, lqi, lqrd', () => {
    const { Q: qy, R: ru, N } = py.lqry;
    const c = lqry(M, qy, ru, N);
    expectMatrix(c.K, py.lqry.K, 1e-11);
    expectMatrix(c.S, py.lqry.S, 1e-11);
    expectMatrix(lqry(MD, qy, ru, N).K, py.lqry.dK, 1e-11);
    const I6 = Array.from({ length: 6 }, (_, i) =>
      Array.from({ length: 6 }, (_2, j) => +(i === j))
    );
    expectMatrix(lqi(M, I6, ru).K, py.lqi.K, 1e-11);
    expectMatrix(lqi(MD, I6, ru).K, py.lqi.dK, 1e-11);
    const I4 = I6.slice(0, 4).map((r) => r.slice(0, 4));
    const d = lqrd(M.A, M.B, I4, ru, 0.2, py.lqrd.N);
    expectMatrix(d.K, py.lqrd.K, 1e-11);
    expectMatrix(d.S, py.lqrd.S, 1e-11);
    expect(() => lqrd(M.A, M.B, I4, ru, -1)).toThrow(RangeError);
    expect(() => lqi(M, I4, ru)).toThrow(RangeError);
  });

  it('reg, lqgreg, lqg and lqgtrack', () => {
    const { QXU, QWV, K, L, resp } = py.lqg;
    expectResponse(lqg(M, QXU, QWV), oct.s, resp, 1e-10);
    expectResponse(reg(M, K, L), oct.s, resp, 1e-11);
    const plant = ss(
      M.A,
      M.B.map((r, i) => [...r, ...[0, 1, 2, 3].map((j) => +(i === j))]),
      M.C,
      [
        [0, 0, 0, 0, 0, 0],
        [0.1, 0, 0, 0, 0, 0],
      ]
    );
    const qn = QWV.slice(0, 4).map((r) => r.slice(0, 4));
    const rn = QWV.slice(4).map((r) => r.slice(4));
    const { kest } = kalman(plant, qn, rn);
    expectResponse(lqgreg(kest, K), oct.s, resp, 1e-10);
    const servo = py.servo;
    expectResponse(lqgtrack(kest, servo.K), oct.s, servo.resp2, 1e-10);
    expectResponse(lqgtrack(kest, servo.K, '1dof'), oct.s, servo.resp1, 1e-10);
    const I2 = [
      [1, 0],
      [0, 1],
    ];
    expectResponse(lqg(M, QXU, QWV, { QI: I2 }), oct.s, servo.resp2, 1e-10);
    expectResponse(lqg(M, QXU, QWV, { QI: I2, structure: '1dof' }), oct.s, servo.resp1, 1e-10);
    expect(() => reg(M, K, [[1]])).toThrow(RangeError);
  });
});

describe('estimators (rows 26, 46, 47)', () => {
  it('kalman', () => {
    const c = kalman(withNoise(M), [[2]], Rn);
    expectMatrix(c.L, oct.kalman.L, 1e-11);
    expectMatrix(c.P, oct.kalman.X, 1e-11);
    // Octave gives [u; y] -> [yhat; xhat] in the same order.
    expectResponse(c.kest, oct.s, oct.kalman.resp, 1e-10);
    const d = kalman(withNoise(MD), [[2]], Rn);
    expectMatrix(d.P, oct.kalman.dX, 1e-11);
    const n = kalman(withNoise(MD), [[2]], Rn, py.kalmanD.N);
    expectMatrix(n.L, py.kalmanD.L, 1e-11);
    expectMatrix(n.P, py.kalmanD.P, 1e-11);
    expectMatrix(n.Mx as number[][], py.kalmanD.Mx, 1e-11);
    expectMatrix(n.Z as number[][], py.kalmanD.Z, 1e-11);
    expectMatrix(n.My as number[][], py.kalmanD.My, 1e-11);
    expect(() => kalman(M, [[-1]], Rn)).toThrow(RangeError);
  });

  it('kalmd and estim', () => {
    const d = kalmd(withNoise(M), [[2]], Rn, 0.2);
    expectMatrix(d.P, py.kalmd.P, 1e-11);
    expectMatrix(d.L, py.kalmd.L, 1e-11);
    expect(d.kest.dt).toBe(0.2);
    expectResponse(estim(M, oct.estim.L, { known: [0] }), oct.s, oct.estim.resp, 1e-12);
  });
});

describe('model data (rows 17, 27, 28, 29, 30, 31, 35, 56, 80, 82, 86, 88)', () => {
  it('ssdata, tfdata, zpkdata', () => {
    expect(ssdata(M)).toEqual({ A: M.A, B: M.B, C: M.C, D: M.D, Ts: 0 });
    const v = tfdata(G, 'v');
    expect(v).toEqual({ num: [0, 0, 2, 5], den: [1, 4, 6, 4], Ts: 0 });
    const t = tfdata(M);
    const flat = <U>(m: U[][]): U[] => m[0].flatMap((_, j) => m.map((r) => r[j]));
    const strip = (p: number[]): number[] => p.slice(p.findIndex((x) => Math.abs(x) > 1e-12));
    flat(t.num).forEach((num, i) => {
      const want = tf(oct.tfdata.num[i], oct.tfdata.den[i]);
      expectSameSystem(tf(strip(num), flat(t.den)[i]), want, 1e-10);
    });
    expect(tfdata(MD).Ts).toBe(0.1);
    const z = zpkdata(G, 'v');
    expectPoints(z.z, points(oct.zpkdata.z));
    expectPoints(z.p, points(oct.zpkdata.p));
    expect(z.k).toBeCloseTo(oct.zpkdata.k, 13);
    expect(zpkdata(M).p[0].length).toBe(2);
    expect(() => tfdata(M, 'v')).toThrow(RangeError);
  });

  it('filt, evalfr, db2mag, mag2db', () => {
    expectResponse(filt([1, 0.5], [1, -0.7, 0.12], 0.1), oct.z, oct.filt);
    const h = evalfr(G, { re: 0, im: 2 });
    // (2s + 5)/(s^3 + 4 s^2 + 6 s + 4) at s = 2i: (5 + 4i)/(-12 + 4i) = (-44 - 68i)/160
    expectPoints([h as { re: number; im: number }], [{ re: -0.275, im: -0.425 }], 1e-15);
    expect(() => evalfr(tf([1], [1, 0]), 0)).not.toThrow();
    expectVector(db2mag(oct.mag2db.map(() => 20)), [10, 10, 10]);
    expectVector(db2mag([-20, 0, 6]), oct.db2mag);
    expectVector(mag2db([0.1, 1, 3]), oct.mag2db);
    expect(mag2db(0)).toBe(Number.NEGATIVE_INFINITY);
    expect(mag2db(-1)).toBeNaN();
    expect(() => db2mag(JSON.parse('"x"'))).toThrow(TypeError);
  });

  it('freqresp, frd, frdata', () => {
    const r: FreqRespResult = freqresp(G, oct.w);
    const H = frdata(frd(M, oct.w)).response;
    const order = (k: number): number[][] => H[k].map((row) => row.map((z) => z.re));
    // Octave fixture: rows of the permuted array, one row per frequency.
    H.forEach((_, k) => expectVector(order(k).flat(), oct.freqresp.re[k], 1e-12));
    H.forEach((h, k) =>
      expectVector(
        h.flatMap((row) => row.map((z) => z.im)),
        oct.freqresp.im[k],
        1e-12
      )
    );
    expect(r.w).toEqual(oct.w);
    const f = frd([1, 0.5, 0.2], [1, 2, 3], { frequencyUnit: 'Hz' });
    expect(f).toBeInstanceOf(FrequencyResponseDataModel);
    expectVector(frdata(f).freq, [2 * Math.PI, 4 * Math.PI, 6 * Math.PI]);
    expect(() => frd([1, 2], [1])).toThrow(RangeError);
    expect(() => frd([1, 2], [1, -1])).toThrow(RangeError);
  });

  it('gensig', () => {
    expectVector(gensig('sin', 5, 12, 0.5).u, oct.gensig.sin, 1e-14);
    expectVector(gensig('sin', 5, 12, 0.5).t, oct.gensig.t, 1e-15);
    expect(gensig('square', 5, 12, 0.5).u).toEqual(oct.gensig.square);
    expect(gensig('pulse', 5, 12, 0.5).u).toEqual(oct.gensig.pulse);
    expect(() => gensig('sin', -5)).toThrow(RangeError);
    expect(() => gensig('saw' as 'sin', 5)).toThrow(RangeError);
  });

  it('upsample exists for row 86', () => {
    expect(upsample([1, 2, 3], 2)).toEqual([1, 0, 2, 0, 3, 0]);
  });
});

describe('PID controllers (rows 66 to 72)', () => {
  it('parallel and standard forms', () => {
    expectResponse(pid(2, 3, 0.5, 0.1).toTf(), oct.s, oct.pid.full);
    expectResponse(pidstd(2, 1.5, 0.4, 8).toTf(), oct.s, oct.pid.std);
    expectResponse(pid2(2, 3, 0.5, 0.1, 0.7, 0.2).toTf(), oct.s, py.pid2);
    expectResponse(pidstd2(2, 1.5, 0.4, 8, 0.7, 0.2).toTf(), oct.s, py.pidstd2);
    expectResponse(pid(2, 3, 0.5, 0.1, { Ts: 0.1 }).toTf(), oct.z, py.pidDefault);
    const c = pid(2, 3, 0.5, 0.1, {
      Ts: 0.1,
      iFormula: 'Trapezoidal',
      dFormula: 'BackwardEuler',
    });
    expectResponse(c.toTf(), oct.z, py.pidD);
    expect(() => pid(Number.NaN)).toThrow();
    expect(() => pid(1, 1, 1, -1)).toThrow(RangeError);
  });

  it('piddata and pidstddata convert between the forms', () => {
    const d = piddata(pidstd(2, 1.5, 0.4, 8));
    expectVector([d.Kp, d.Ki, d.Kd, d.Tf], [2, 2 / 1.5, 0.8, 0.05], 1e-15);
    const s = pidstddata(pid(2, 3, 0.5, 0.1));
    expectVector([s.Kp, s.Ti, s.Td, s.N], [2, 2 / 3, 0.25, 2.5], 1e-15);
    expect(pidstddata(pid(2)).Ti).toBe(Number.POSITIVE_INFINITY);
    // A transfer function with a PID structure converts back.
    const back = piddata(tf([0.7, 2.3, 3], [0.1, 1, 0]));
    expectVector([back.Kp, back.Ki, back.Kd, back.Tf], [2, 3, 0.5, 0.1], 1e-12);
    expect(() => piddata(G)).toThrow(RangeError);
    // An integral-only controller has no standard form.
    expect(() => pidstddata(pid(0, 1))).toThrow(RangeError);
  });

  it('pidtune meets its specification', () => {
    const plants = [
      tf([1], [1, 3, 3, 1]),
      tf([1], [1, 1], { inputDelay: [0.4] }),
      tf([1], [1, 1, 0]),
      tf([1], [1, -1]),
      tf([0.05], [1, -0.95], { dt: 0.1 }),
    ];
    for (const plant of plants) {
      const { controller, info } = pidtune(plant, 'PIDF', { phaseMargin: 55 });
      // The margins of the loop come from `margin`, which the SciPy fixtures of #1665 pin.
      const loop = seriesConnect(controller.toTf(), plant);
      const m = margin(loop);
      expect(m.pm).toBeCloseTo(55, 8);
      expect(info.stable).toBe(true);
      expect(info.crossoverFrequency).toBeCloseTo(m.wcp, 8);
    }
    const wc = pidtune(plants[0], 'PI', { crossoverFrequency: 0.5, phaseMargin: 60 });
    expect(wc.info.crossoverFrequency).toBeCloseTo(0.5, 10);
    expect(wc.info.phaseMargin).toBeCloseTo(60, 8);
    const p = plants[0];
    expect(isStableSystem(feedback(seriesConnect(wc.controller.toTf(), p), 1))).toBe(true);
    // Ziegler-Nichols on 1/(s+1)^3: Ku = 8, Tu = 2 pi / sqrt(3).
    const zn = piddata(pidtune(p, 'PID', { method: 'zieglerNichols' }).controller);
    const Tu = (2 * Math.PI) / Math.sqrt(3);
    expectVector([zn.Kp, zn.Ki, zn.Kd], [4.8, 4.8 / (Tu / 2), (4.8 * Tu) / 8], 1e-9);
    expect(() => pidtune(p, 'PI', { phaseMargin: 200 })).toThrow(RangeError);
    expect(() => pidtune(p, 'XYZ' as 'PI')).toThrow(RangeError);
  });
});

describe('frequency-domain measures (rows 6, 36, 37, 43, 62, 63, 76, 78, 85)', () => {
  it('sigma, nyquist, nichols', () => {
    // Singular values by row, frequencies by column.
    expectMatrix(sigma(M, oct.w).sv, oct.sigma.plain, 1e-12);
    // Octave lists each column in descending order.
    expectMatrix(sigma(M, oct.w, 1).sv, oct.sigma.inv, 1e-11);
    expectMatrix(sigma(M, oct.w, 2).sv, oct.sigma.one, 1e-12);
    expectMatrix(sigma(M, oct.w, 3).sv, oct.sigma.oneInv, 1e-11);
    const n = nyquist(G, oct.w);
    expectVector(n.re, oct.nyquist.re, 1e-13);
    expectVector(n.im, oct.nyquist.im, 1e-13);
    const c = nichols(G, oct.w);
    expectVector(c.mag, oct.nichols.mag, 1e-12);
    expectVector(c.phase, oct.nichols.pha, 1e-12);
    expect(nyquist(G).w.length).toBeGreaterThan(100);
    expect(() => nyquist(M, oct.w, { output: 5 })).toThrow(RangeError);
  });

  it('systemBandwidth', () => {
    for (const { num, den, drop, bw } of py.bandwidth) {
      expect(systemBandwidth(tf(num, den), drop)).toBeCloseTo(bw, 11);
    }
    expect(systemBandwidth(tf([1, 1], [1, 2]))).toBe(Number.POSITIVE_INFINITY);
    expect(systemBandwidth(tf([1], [1, 0]))).toBeNaN();
    expect(() => systemBandwidth(G, 3)).toThrow(RangeError);
  });

  it('getPeakGain', () => {
    const p = getPeakGain(tf([4], [1, 0.4, 4]));
    expect(p.gpeak).toBeCloseTo(oct.peak.g, 9);
    expect(p.fpeak).toBeCloseTo(oct.peak.f, 4);
    expect(getPeakGain(M).gpeak).toBeCloseTo(oct.peak.mg, 9);
    const d = getPeakGain(MD);
    expect(d.gpeak).toBeCloseTo(oct.peak.dg, 9);
    // Resonance outside the band: the maximum is at the edge, |G(j)| = 4/|3 + 0.4 j|.
    const b = getPeakGain(tf([4], [1, 0.4, 4]), 1e-10, [0.1, 1]);
    expect(b.gpeak).toBeCloseTo(4 / Math.hypot(3, 0.4), 9);
    expect(b.fpeak).toBeCloseTo(1, 9);
    expect(getPeakGain(tf([1], [1, 0])).gpeak).toBe(Number.POSITIVE_INFINITY);
    // An unstable system has a finite peak: 1/|jw - 1| at w = 0.
    expect(getPeakGain(tf([1], [1, -1])).gpeak).toBeCloseTo(1, 9);
  });

  it('getPassiveIndex and isPassive', () => {
    const H = tf(py.passive.num, py.passive.den);
    for (const type of ['relative', 'input', 'output', 'io'] as const) {
      expect(getPassiveIndex(H, type).index).toBeCloseTo(py.passive[type], 8);
    }
    expect(isPassive(H)).toBe(false);
    expect(isPassive(H, py.passive.input - 1e-6)).toBe(true);
    expect(isPassive(H, py.passive.input + 1e-6)).toBe(false);
    expect(isPassive(tf([1], [1, 1]))).toBe(true);
    // Output passivity 1 is the exact limit for 1/(s + 1): Re(1/G) = 1.
    expect(getPassiveIndex(tf([1], [1, 1]), 'output').index).toBeCloseTo(1, 9);
    expect(isPassive(tf([1], [1, 1]), 0, 0.999)).toBe(true);
    expect(isPassive(tf([1], [1, 1]), 0, 1.001)).toBe(false);
    expect(isPassive(tf([1], [1, -1]))).toBe(false);
    expect(() => isPassive(ss([[-1]], [[1, 1]], [[1]], [[0, 0]]))).toThrow(RangeError);
  });

  it('tzero', () => {
    const p = oct.tzero.plant;
    const z = tzero(ss(p.a, p.b, p.c, p.d));
    expectPoints(z.z, points(oct.tzero.z), 1e-9);
    expect(z.nrank).toBe(oct.tzero.rank);
    expectPoints(tzero(p.a, p.b, p.c, p.d).z, points(oct.tzero.z), 1e-9);
    // Descriptor form with a scaled E keeps the zeros of the equivalent explicit model.
    const s = (A0: number[][]): number[][] => A0.map((r, i) => r.map((v) => v * (i + 1)));
    const I = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    expectPoints(tzero(dss(s(p.a), s(p.b), p.c, p.d, s(I))).z, points(oct.tzero.z), 1e-9);
    // Not square: s = -1 drops the rank of [1/(s+2); (s+1)/(s+2)] nowhere.
    expect(tzero(ss([[-2]], [[1]], [[1], [-1]], [[0], [1]])).z).toEqual([]);
    expect(tzero(zpk([-1, 2], [-3, -4, -5], 2)).z.length).toBe(2);
  });

  it('spectralfact: H = G~ S G with a stable, minimum-phase G', () => {
    const { G: g, S: s } = spectralfact(tf([-1, 0, 4], [-1, 0, 1]));
    expect(s[0][0]).toBeCloseTo(1, 12);
    expectSameSystem(g, tf([1, 2], [1, 1]), 1e-10);
    // F'RF form for the MIMO plant, checked on the imaginary axis (no engine has it).
    const F = ss(M.A, M.B, M.C, [
      [1, 0.2],
      [0.1, 2],
    ]);
    const W = [
      [2, 0.5],
      [0.5, 1],
    ];
    const r = spectralfact(F, W);
    expect(isStableSystem(r.G)).toBe(true);
    expect(Math.max(...tzero(r.G).z.map((z) => z.re))).toBeLessThan(0);
    type C = { re: number; im: number };
    const form = (H: C[][], X: number[][], i: number, j: number): C => {
      let re = 0;
      let im = 0;
      X.forEach((row, a) =>
        row.forEach((x, b) => {
          re += x * (H[a][i].re * H[b][j].re + H[a][i].im * H[b][j].im);
          im += x * (H[a][i].re * H[b][j].im - H[a][i].im * H[b][j].re);
        })
      );
      return { re, im };
    };
    for (const w of [0, 0.7, 3, 40]) {
      const H1 = evalfr(F, { re: 0, im: w }) as C[][];
      const H2 = evalfr(r.G, { re: 0, im: w }) as C[][];
      for (const [i, j] of [
        [0, 0],
        [0, 1],
        [1, 1],
      ]) {
        expectPoints([form(H2, r.S, i, j)], [form(H1, W, i, j)], 1e-10);
      }
    }
    // Discrete time: (z - 0.5)(1/z - 0.5) factors with G = 1 - 0.5/z.
    const d = spectralfact(tf([1, -0.5], [1, 0], { dt: 1 }), [[1]]);
    expect(d.S[0][0]).toBeCloseTo(1, 12);
  });
});
