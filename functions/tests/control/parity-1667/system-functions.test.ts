/**
 * Issue #1667: system-model functions with Mathematica names. No Mathematica kernel is
 * available, so the reference file (gen-control-1667-ref.py) holds values from SciPy,
 * python-control and direct NumPy formulas for the documented definitions. Decompositions
 * are not unique; they are checked by their defining identities.
 */
import { describe, expect, it } from 'vitest';
import {
  controllabilityGramian,
  controllableDecomposition,
  controllableModelQ,
  delayss,
  descriptorStateSpace,
  discreteInputOutputModel,
  discreteLQEstimatorGains,
  discreteLQRegulatorGains,
  dss,
  dss2ss,
  dualSystemsModel,
  estimatorGains,
  estimatorRegulator,
  evalfr,
  extendedKalmanFilter,
  feedback,
  feedbackSector,
  fullInformationOutputRegulator,
  gainMargins,
  gainPhaseMargins,
  inputOutputResponse,
  internallyBalancedDecomposition,
  jordanModelDecomposition,
  kroneckerModelDecomposition,
  lqEstimatorGains,
  lqOutputRegulatorGains,
  lqRegulatorTrain,
  lqgRegulator,
  minimalStateSpaceModel,
  nicholsGridLines,
  nyquistGridLines,
  observabilityGramian,
  observableDecomposition,
  observableModelQ,
  outputControllabilityMatrix,
  outputControllableModelQ,
  particleFilter,
  phaseMargins,
  piddata,
  pidtune,
  pole,
  seriesConnect,
  smithDelayCompensator,
  ss,
  stabilityMargins,
  stateOutputEstimator,
  systemsConnectionsModel,
  systemsModelDelay,
  systemsModelDelayApproximate,
  systemsModelDelete,
  systemsModelExtract,
  systemsModelMerge,
  systemsModelParallelConnect,
  systemsModelStateFeedbackConnect,
  systemsModelVectorRelativeOrders,
  tf,
  toContinuousTimeModel,
  totaldelay,
  unscentedKalmanFilter,
} from '../../../src/index.js';
import {
  expectMatrix,
  expectPoints,
  expectResponse,
  expectSameSystem,
  expectVector,
  points,
} from '../model-checks.js';
import ref from './control-1667-ref.json' with { type: 'json' };

const { a, b, c, d } = ref.M;
const Z2 = [
  [0, 0],
  [0, 0],
];
const M = ss(a, b, c, d);
const M0 = ss(a, b, c, Z2);
const mul = (A: number[][], B: number[][]): number[][] =>
  A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const T = (A: number[][]): number[][] => A[0].map((_, j) => A.map((r) => r[j]));
const G1 = tf([1, 2], [1, 3, 5]);
const G2 = tf([3], [1, 0.5]);
/** One uncontrollable mode (-2) and one unobservable mode (-3). */
const partial = ss(
  [
    [-1, 0, 0],
    [0, -2, 0],
    [0, 0, -3],
  ],
  [[1], [0], [1]],
  [[1, 1, 0]],
  [[0.5]]
);

describe('Gramians and structural queries (rows 2, 3, 4, 10, 22, 23, 29, 33 to 37)', () => {
  it('Gramians and balancing', () => {
    expectMatrix(controllabilityGramian(M), ref.gramian.c);
    expectMatrix(observabilityGramian(M), ref.gramian.o);
    const r = internallyBalancedDecomposition(M);
    expectVector(r.singularValues, ref.gramian.hsv, 1e-12);
    const D = r.singularValues.map((v, i) => r.singularValues.map((_, j) => (i === j ? v : 0)));
    expectMatrix(controllabilityGramian(r.sys), D, 1e-11);
    expectMatrix(observabilityGramian(r.sys), D, 1e-11);
    expectMatrix(mul(M.A, r.P), mul(r.P, r.sys.A), 1e-11);
  });

  it('controllable and observable models', () => {
    expect(controllableModelQ(M)).toBe(true);
    expect(observableModelQ(M)).toBe(true);
    expect(controllableModelQ(partial)).toBe(false);
    expect(observableModelQ(partial)).toBe(false);
    const k = controllableDecomposition(partial);
    expect(k.sys.states).toBe(2);
    expectPoints(pole(k.sys), [
      { re: -1, im: 0 },
      { re: -3, im: 0 },
    ]);
    expectMatrix(
      mul(T(k.P), k.P),
      [
        [1, 0],
        [0, 1],
      ],
      1e-14
    );
    expectSameSystem(k.sys, partial);
    const o = observableDecomposition(partial);
    expectPoints(pole(o.sys), [
      { re: -1, im: 0 },
      { re: -2, im: 0 },
    ]);
    expectSameSystem(o.sys, partial);
    const m = minimalStateSpaceModel(partial);
    expectPoints(pole(m), [{ re: -1, im: 0 }]);
    expectSameSystem(m, tf([0.5, 1.5], [1, 1]));
  });

  it('output controllability', () => {
    const m = outputControllabilityMatrix(partial);
    // C B = 1, C A B = -1, C A^2 B = 1, D = 0.5
    expect(m).toEqual([[1, -1, 1, 0.5]]);
    expect(outputControllableModelQ(partial)).toBe(true);
    // Two equal outputs cannot be steered separately.
    expect(outputControllableModelQ(ss([[-1]], [[1]], [[1], [1]], [[0], [0]]))).toBe(false);
  });

  it('dual and Jordan forms', () => {
    const t = dualSystemsModel(M).toSs();
    expect(t.A).toEqual(T(a));
    expect(t.B).toEqual(T(c));
    expect(t.C).toEqual(T(b));
    expect(t.D).toEqual(T(d));
    // A defective real eigenvalue: J(-1) of order 2 and a simple -3.
    const P = [
      [1, 2, 0],
      [0, 1, 1],
      [1, 0, 1],
    ];
    const Pi = [
      [1 / 3, -2 / 3, 2 / 3],
      [1 / 3, 1 / 3, -1 / 3],
      [-1 / 3, 2 / 3, 1 / 3],
    ];
    const J = [
      [-1, 1, 0],
      [0, -1, 0],
      [0, 0, -3],
    ];
    const sys = ss(mul(mul(P, J), Pi), [[1], [0], [1]], [[1, 1, 0]], [[0]]);
    const r = jordanModelDecomposition(sys);
    expect(r.sys.A.flat().filter((v) => Math.abs(v - 1) < 1e-6).length).toBe(1);
    // The defective pair splits by about sqrt(eps) in floating point.
    expectVector(
      r.sys.A.map((v, i) => v[i]).sort((x, y) => x - y),
      [-3, -1, -1],
      1e-6
    );
    expectSameSystem(r.sys, sys, 1e-6);
    const m = jordanModelDecomposition(M);
    expectMatrix(mul(M.A, m.P), mul(m.P, m.sys.A), 1e-11);
    expectSameSystem(m.sys, M, 1e-10);
  });
});

describe('descriptor models (rows 5, 9, 24)', () => {
  it('represents improper systems and splits them', () => {
    const G = tf([2, 3, 1, 4], [1, 5]); // degree 2 polynomial part
    const e = descriptorStateSpace(G);
    expectSameSystem(e, G, 1e-11);
    const k = kroneckerModelDecomposition(e);
    expect(k.slowStates).toBe(1);
    expectSameSystem(k.sys, G, 1e-10);
    const n = k.sys.A.length;
    const E = k.sys.E;
    const block = (X: number[][], i0: number): number[][] => X.slice(i0).map((r) => r.slice(i0));
    // diag(I, N) with N nilpotent, diag(As, I)
    expectMatrix(
      block(k.sys.A, 1),
      block(E, 1).map((r, i) => r.map((_, j) => +(i === j))),
      1e-12
    );
    let N = block(E, 1);
    for (let i = 1; i < n - 1; i++) N = mul(N, block(E, 1));
    expect(Math.max(...N.flat().map(Math.abs))).toBeLessThan(1e-12);
    const alg = dss(
      [
        [-1, 0],
        [0, 1],
      ],
      [[1], [1]],
      [[1, 1]],
      [[0]],
      [
        [1, 0],
        [0, 0],
      ]
    );
    expect(dss2ss(alg).D[0][0]).toBeCloseTo(-1, 14);
    expect(dss2ss(alg).states).toBe(1);
    expect(() => dss2ss(e)).toThrow(RangeError);
    // Singular pencil: det(sE - A) = 0 for every s.
    expect(() =>
      kroneckerModelDecomposition(
        dss(
          [
            [0, 0],
            [0, 1],
          ],
          [[1], [1]],
          [[1, 1]],
          null,
          [
            [0, 0],
            [0, 1],
          ]
        )
      )
    ).toThrow(RangeError);
  });
});

describe('gains and regulators (rows 7, 8, 11, 12, 18, 25, 26, 27, 28, 48)', () => {
  it('estimator gains', () => {
    const L = estimatorGains(M0, [-4, -5, -6, { re: -7, im: 0 }]);
    const Ac = a.map((r, i) => r.map((v, j) => v - mul(L, c)[i][j]));
    expectPoints(
      pole(ss(Ac, b, c, Z2)),
      [-4, -5, -6, -7].map((re) => ({ re, im: 0 })),
      1e-9
    );
    const { W, V, current, prediction } = ref.discreteEstimator;
    expectMatrix(lqEstimatorGains(M0, [W, V]), ref.estimatorGains.L, 1e-11);
    expectMatrix(lqEstimatorGains(M0, [W, V, ref.estimatorGains.H]), ref.estimatorGains.LH, 1e-11);
    expectMatrix(discreteLQEstimatorGains(M0, [W, V], 0.2), prediction, 1e-11);
    expectMatrix(discreteLQEstimatorGains(M0, [W, V], 0.2, { method: 'current' }), current, 1e-11);
    expect(() => estimatorGains(partial, [-1, -2, -9])).toThrow();
  });

  it('regulator gains', () => {
    const I4 = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => +(i === j)));
    expectMatrix(
      discreteLQRegulatorGains(
        M,
        [
          I4,
          [
            [1, 0],
            [0, 2],
          ],
        ],
        0.2
      ),
      ref.discreteRegulator,
      1e-11
    );
    expectMatrix(
      lqOutputRegulatorGains(M, [
        [
          [3, 0],
          [0, 1],
        ],
        1,
      ]),
      ref.outputRegulator,
      1e-11
    );
    const { L, K, resp, poles } = ref.regulator;
    const r = estimatorRegulator(M, [L, K]);
    expectResponse(r.regulator, ref.s, resp);
    expectPoints(r.closedLoopPoles, points(poles), 1e-10);
    expectPoints(pole(r.closedLoopSystem), points(poles), 1e-10);
    const { Bw, resp: lqgResp } = ref.lqg;
    const noisy = ss(
      a,
      b.map((q, i) => [...q, ...Bw[i]]),
      c,
      d.map((q) => [...q, 0])
    );
    const g = lqgRegulator(
      noisy,
      [[[2]], ref.discreteEstimator.V],
      [
        I4,
        [
          [1, 0],
          [0, 2],
        ],
      ]
    );
    expectMatrix(g.regulatorGains, ref.lqg.K, 1e-11);
    expectMatrix(g.estimatorGains, ref.lqg.L, 1e-11);
    expectResponse(g.regulator, ref.s, lqgResp, 1e-10);
  });

  it('stateOutputEstimator converges to the plant state', () => {
    const e = stateOutputEstimator(M, ref.regulator.L);
    expect([e.inputs, e.outputs]).toEqual([4, 6]);
    // With a correct input and output the estimate obeys xhat = x for every input:
    // [yhat; xhat] = H_e [u; G u] = [G; (sI - A)^-1 B] u.
    const plantStates = ss(
      a,
      b,
      [...c, ...a.map((_, i) => a.map((_2, j) => +(i === j)))],
      [...d, ...a.map(() => [0, 0])]
    );
    const drive = ss(a, b, [[0, 0, 0, 0], [0, 0, 0, 0], ...c], [[1, 0], [0, 1], ...d]);
    expectSameSystem(seriesConnect(drive, e), plantStates, 1e-10);
  });

  it('fullInformationOutputRegulator solves the Francis equations', () => {
    const f = ref.francis;
    const plant = ss(
      f.A,
      f.B.map((r, i) => [...r, ...f.P[i]]),
      f.C,
      [[0, ...f.Q[0]]]
    );
    const r = fullInformationOutputRegulator(plant, f.S, { poles: [-2, -3] });
    expectMatrix(r.Pi, f.Pi, 1e-12);
    expectMatrix(r.Gamma, f.Gamma, 1e-12);
    expectMatrix(r.K, f.K, 1e-11);
    expectMatrix(r.L, f.L, 1e-11);
    const w = fullInformationOutputRegulator(plant, f.S, { weights: [1, 1] });
    expectMatrix(
      w.L,
      w.Gamma.map((g, i) => g.map((v, j) => v + mul(w.K, w.Pi)[i][j])),
      1e-14
    );
    expect(() => fullInformationOutputRegulator(plant, f.S, { gains: [[-100, 0]] })).toThrow(
      RangeError
    );
  });

  it('lqRegulatorTrain learns the LQR gain from transitions', () => {
    const { A, B, K, H } = ref.training;
    const w = [1, 1, [[0.1], [0]]] as const;
    const step = (x: number[], u: number[]): number[] =>
      A.map((r, i) => r[0] * x[0] + r[1] * x[1] + B[i][0] * u[0]);
    const v = lqRegulatorTrain({ step, states: 2, inputs: 1 }, w);
    expect(v.converged).toBe(true);
    expectMatrix(v.feedbackGains, K, 1e-9);
    expectMatrix(v.kernelMatrix, H, 1e-9);
    const p = lqRegulatorTrain(ss(A, B, [[1, 0]], [[0]], 1), w, { feedbackGains: [[0.5, 0.8]] });
    expectMatrix(p.feedbackGains, K, 1e-9);
    // Policy iteration converges quadratically.
    expect(p.feedbackGainsSequence.length).toBeLessThan(v.feedbackGainsSequence.length);
    expect(() => lqRegulatorTrain(ss(A, B, [[1, 0]], [[0]]), w)).toThrow(RangeError);
  });
});

describe('margins and chart lines (rows 15, 19, 20, 30, 32, 39, 46)', () => {
  const m = ref.margins;
  const L = tf(m.num, m.den);
  it('margins', () => {
    const g = gainMargins(L);
    expectVector(
      g.map((e) => e.frequency),
      m.wg,
      1e-9
    );
    expectVector(
      g.map((e) => e.margin),
      m.gm,
      1e-9
    );
    const p = phaseMargins(L);
    expectVector(
      p.map((e) => e.frequency),
      m.wp,
      1e-9
    );
    expectVector(
      p.map((e) => e.margin),
      m.pm,
      1e-9
    );
    expect(gainPhaseMargins(L)).toEqual({ gain: g, phase: p });
    // Positive feedback of -L is negative feedback of L.
    expect(
      gainMargins(
        tf(
          m.num.map((v) => -v),
          m.den
        ),
        { feedbackType: 'positive' }
      )
    ).toEqual(g);
    const marks = stabilityMargins(L);
    expect(marks.length).toBe(3);
    for (const k of marks) {
      expect(k.critical).toEqual({ re: -1, im: 0 });
      if (k.kind === 'gain') expect(k.response.re * k.margin).toBeCloseTo(-1, 12);
      else expect(Math.hypot(k.response.re, k.response.im)).toBeCloseTo(1, 9);
    }
    // 1/(s + 1) exp(-s): the phase crossover solves w + atan(w) = pi.
    const [late] = gainMargins(tf([1], [1, 1], { inputDelay: [1] }));
    expect(late.frequency + Math.atan(late.frequency)).toBeCloseTo(Math.PI, 12);
    expect(late.margin).toBeCloseTo(Math.hypot(1, late.frequency), 12);
  });

  it('feedbackSector applies the circle criterion', () => {
    const G = tf([1], [1, 2, 1]);
    // Disk of [0.5, 10]: center -(2 + 0.1)/2, radius (2 - 0.1)/2.
    const r = feedbackSector(G, [0.5, 10]);
    expect(r.region.kind).toBe('disk');
    expect(r.region.center).toBeCloseTo(-1.05, 14);
    expect(r.region.radius).toBeCloseTo(0.95, 14);
    // min Re G = -1/8 for 1/(s+1)^2 at w = sqrt(3): stable for k in [0, k2) iff k2 < 8.
    expect(feedbackSector(G, [0, 7.99]).stable).toBe(true);
    expect(feedbackSector(G, [0, 8.01]).stable).toBe(false);
    expect(feedbackSector(G, [0, 7.99]).region.boundary).toBeCloseTo(-1 / 7.99, 14);
    // Opposite signs: |G| <= 1 stays inside the disk of [-0.9, 0.9].
    expect(feedbackSector(G, [-0.9, 0.9]).stable).toBe(true);
    expect(feedbackSector(G, [-1.1, 1.1]).stable).toBe(false);
    expect(() => feedbackSector(G, [2, 1])).toThrow(RangeError);
  });

  it('grid lines have constant closed-loop magnitude and phase', () => {
    const levels = { magnitudes: [-6, 0, 3], phases: [-60, -150] };
    const closed = (x: number, y: number): { db: number; deg: number } => {
      const den = (1 + x) ** 2 + y * y;
      const re = (x * (1 + x) + y * y) / den;
      const im = y / den;
      return { db: 20 * Math.log10(Math.hypot(re, im)), deg: (Math.atan2(im, re) * 180) / Math.PI };
    };
    const check = (kind: string, level: number, t: { db: number; deg: number }): void => {
      if (kind === 'magnitude') expect(t.db).toBeCloseTo(level, 8);
      else expect(Math.abs(Math.sin(((t.deg - level) * Math.PI) / 180))).toBeLessThan(1e-7);
    };
    for (const l of nyquistGridLines(levels)) {
      l.x.forEach((x, i) => {
        if (i % 20 === 7 && Math.hypot(x, l.y[i]) > 1e-3) check(l.kind, l.level, closed(x, l.y[i]));
      });
    }
    const lines = nicholsGridLines(levels);
    expect(lines.length).toBe(5);
    for (const l of lines) {
      l.x.forEach((p, i) => {
        if (i % 20 !== 7) return;
        const r = 10 ** (l.y[i] / 20);
        const q = (p * Math.PI) / 180;
        check(l.kind, l.level, closed(r * Math.cos(q), r * Math.sin(q)));
      });
    }
  });
});

describe('PID options (rows 41, 42)', () => {
  it('derivativeFilter and feedforward', () => {
    const p = tf([1], [1, 3, 3, 1]);
    const f = piddata(pidtune(p, 'PIDF', { derivativeFilter: 12 }).controller);
    expect(f.Kd / f.Kp / f.Tf).toBeCloseTo(12, 9);
    const t = piddata(pidtune(p, 'PID2', { feedforward: [0.6, 0.1] }).controller);
    expect([t.b, t.c]).toEqual([0.6, 0.1]);
    expect(() => pidtune(p, 'PIDF', { derivativeFilter: -1 })).toThrow(RangeError);
  });
});

describe('simulation (rows 6, 21)', () => {
  it('discreteInputOutputModel', () => {
    const m = discreteInputOutputModel([
      (u) => u[0],
      (u, past) => 2 * u[0] + past[0][0],
      (u, past) => u[0] * past[1][0],
    ]);
    expect(m.respond([1, 2, 3])).toEqual([[1], [5], [6]]);
    expect(inputOutputResponse(m, [1, 2, 3], [0, 1, 2]).y).toEqual([[1], [5], [6]]);
    expect(() => m.respond([1, 2, 3, 4])).toThrow(RangeError);
    expect(() => discreteInputOutputModel([])).toThrow(TypeError);
  });

  it('inputOutputResponse', () => {
    const p = ref.pendulum;
    const sys = {
      dt: 0,
      states: 2,
      inputs: 1,
      outputs: 1,
      dynamics: (x: readonly number[], u: readonly number[]) => [
        x[1],
        -9.81 * Math.sin(x[0]) - 0.5 * x[1] + u[0],
      ],
      output: (x: readonly number[]) => [x[0]],
    };
    const r = inputOutputResponse(sys, (t) => Math.cos(3 * t), p.t, { x0: [0.5, 0] });
    expectMatrix(r.x, p.x, 1e-8);
    expectVector(
      r.y.map((y) => y[0]),
      p.x.map((x) => x[0]),
      1e-8
    );
    const s = inputOutputResponse(tf([1], [1, 1]), () => 1, [0, 1, 2]);
    // LTI models use the same integrator tolerance or the exact step matrix.
    expectVector(
      s.y.map((y) => y[0]),
      [0, 1 - Math.exp(-1), 1 - Math.exp(-2)],
      1e-9
    );
    const z = inputOutputResponse(tf([1], [1, -0.5], { dt: 1 }), [1, 1, 1, 1], [0, 1, 2, 3]);
    expectVector(
      z.y.map((y) => y[0]),
      [0, 1, 1.5, 1.75],
      1e-14
    );
    // Delay equation x' = -x(t - 1) + u with a unit step: x = t up to t = 1,
    // then x = t - (t - 1)^2 / 2.
    const h = inputOutputResponse(
      delayss([[0]], [[1]], [[1]], null, [{ delay: 1, a: [[-1]] }]),
      () => 1,
      [0, 0.5, 1, 1.5, 2]
    );
    expectVector(
      h.y.map((y) => y[0]),
      [0, 0.5, 1, 1.375, 1.5],
      1e-5
    );
    expect(() => inputOutputResponse(sys, () => 0, [0, 1, 0.5])).toThrow(RangeError);
  });
});

describe('recursive filters (rows 13, 38, 62)', () => {
  const r = ref.filters;
  const f = (x: number[], u: readonly number[] | number): number[] => [
    x[0] + 0.1 * x[1],
    x[1] + 0.1 * ((1 - x[0] ** 2) * x[1] - x[0] + (u as number)),
  ];
  const h = (x: number[]): number[] => [Math.hypot(x[0], 1), x[1]];
  const opts = { processNoise: r.Q, measurementNoise: r.R, stateCovariance: r.P0 };

  it('extendedKalmanFilter with and without Jacobians', () => {
    const exact = extendedKalmanFilter(f, h, r.x0, {
      ...opts,
      stateTransitionJacobian: (x) => [
        [1, 0.1],
        [0.1 * (-2 * x[0] * x[1] - 1), 1 + 0.1 * (1 - x[0] ** 2)],
      ],
      measurementJacobian: (x) => [
        [x[0] / Math.hypot(x[0], 1), 0],
        [0, 1],
      ],
    });
    const numeric = extendedKalmanFilter(f, h, r.x0, opts);
    r.ys.forEach((y, k) => {
      const want = r.ekf[k];
      const p = exact.predict(0.3);
      expectVector(p.state, want.xp, 1e-12);
      expectMatrix(p.covariance, want.Pp, 1e-12);
      const c = exact.correct(y);
      expectVector(c.state, want.x, 1e-12);
      expectMatrix(c.covariance, want.P, 1e-12);
      numeric.predict(0.3);
      // Finite-difference Jacobians: about 1e-11 relative.
      expectVector(numeric.correct(y).state, want.x, 1e-9);
    });
    expect(() => exact.correct([1])).toThrow(RangeError);
    expect(() => extendedKalmanFilter(f, h, [Number.NaN, 0])).toThrow();
  });

  it('unscentedKalmanFilter', () => {
    const kf = unscentedKalmanFilter(f, h, r.x0, { ...opts, alpha: 0.5 });
    r.ys.forEach((y, k) => {
      const want = r.ukf[k];
      const p = kf.predict(0.3);
      expectVector(p.state, want.xp, 1e-12);
      expectMatrix(p.covariance, want.Pp, 1e-12);
      const e = kf.residual(y);
      expect(e.residual.length).toBe(2);
      const c = kf.correct(y);
      expectVector(c.state, want.x, 1e-12);
      expectMatrix(c.covariance, want.P, 1e-11);
    });
    expect(() => unscentedKalmanFilter(f, h, r.x0, { alpha: 0 })).toThrow(RangeError);
  });

  it('non-additive noise agrees with the additive form for a linear channel', () => {
    const add = unscentedKalmanFilter(
      (x) => [0.9 * x[0]],
      (x) => [x[0]],
      [1],
      {
        processNoise: 0.2,
        measurementNoise: 0.3,
      }
    );
    const non = unscentedKalmanFilter(
      (x, w) => [0.9 * x[0] + (w as number[])[0]],
      (x, v) => [x[0] + (v as number[])[0]],
      [1],
      {
        processNoise: 0.2,
        measurementNoise: 0.3,
        hasAdditiveProcessNoise: false,
        hasAdditiveMeasurementNoise: false,
      }
    );
    for (const y of [0.5, 1.2]) {
      add.predict();
      non.predict();
      // alpha = 1e-3 gives weights of 1e6, hence the loss of six digits.
      expect(non.correct([y]).state[0]).toBeCloseTo(add.correct([y]).state[0], 8);
      expect(non.stateCovariance[0][0]).toBeCloseTo(add.stateCovariance[0][0], 8);
    }
  });

  it('particleFilter approaches the Kalman filter on a linear Gaussian model', () => {
    for (const resamplingMethod of [
      'multinomial',
      'systematic',
      'stratified',
      'residual',
    ] as const) {
      const pf = particleFilter(
        (x, random) => [0.9 * x[0] + 0.3 * random.normal()],
        (x, y) => Math.exp((-0.5 * (y[0] - x[0]) ** 2) / 0.04),
        { seed: 7, resamplingMethod }
      ).initialize(20000, [0], 1);
      [0.4, 0.9, 0.2, -0.3, 0.6].forEach((y, k) => {
        pf.predict();
        const e = pf.correct([y]);
        const [m, v] = ref.scalarKalman[k];
        // Monte Carlo error: standard deviation about sqrt(v / N) = 1.3e-3; six of them.
        expect(Math.abs(e.state[0] - m)).toBeLessThan(8e-3);
        expect(Math.abs(e.covariance[0][0] - v)).toBeLessThan(0.05 * v);
      });
      expect(pf.weights.reduce((s, w) => s + w, 0)).toBeCloseTo(1, 12);
    }
    const run = (): number[] => {
      const pf = particleFilter(
        (x, q) => [x[0] + q.normal()],
        (x, y) => Math.exp(-((x[0] - y[0]) ** 2)),
        {
          seed: 3,
        }
      ).initializeUniform(50, [[-1, 1]]);
      pf.predict();
      return pf.correct(0.2).state;
    };
    expect(run()).toEqual(run());
    const pf = particleFilter(
      (x) => x,
      () => 0,
      { seed: 1 }
    );
    expect(() => pf.predict()).toThrow();
    pf.initialize(10, [0], 1);
    expect(() => pf.correct(1)).toThrow(RangeError); // all likelihoods are zero
  });
});

describe('delays (rows 45, 52, 53, 61)', () => {
  it('systemsModelDelay and its approximation', () => {
    expectResponse(systemsModelDelay(0.7), ref.s, ref.delay.pure, 1e-13);
    const P = systemsModelDelay(0.7, tf([2], [1, 1]));
    expect(totaldelay(P)).toEqual([[0.7]]);
    expectResponse(systemsModelDelayApproximate(P, 3), ref.s, ref.delay.pade, 1e-11);
    const z = systemsModelDelay(3, 1);
    expect(z.dt).toBe(1);
    expect(pole(systemsModelDelayApproximate(z))).toEqual([0, 0, 0].map(() => ({ re: 0, im: 0 })));
    expect(() => systemsModelDelay(-1)).toThrow(RangeError);
    expect(() => systemsModelDelay(0.5, 1)).toThrow(RangeError);
  });

  it('smithDelayCompensator takes the delay out of the loop', () => {
    const P = systemsModelDelay(0.7, tf([2], [1, 1]));
    const C = smithDelayCompensator(P, tf([1.5, 1], [1, 0]));
    expectResponse(C, ref.s, ref.smith.compensator, 1e-12);
    // Closed loop C P/(1 + C P) from the evaluated factors.
    points(ref.s).forEach((s, k) => {
      const [ce, pe] = [evalfr(C, s), evalfr(P, s)] as { re: number; im: number }[];
      const l = { re: ce.re * pe.re - ce.im * pe.im, im: ce.re * pe.im + ce.im * pe.re };
      const n = (1 + l.re) ** 2 + l.im ** 2;
      const t = { re: (l.re * (1 + l.re) + l.im ** 2) / n, im: l.im / n };
      expect(t.re).toBeCloseTo(ref.smith.closed.re[k][0], 12);
      expect(t.im).toBeCloseTo(ref.smith.closed.im[k][0], 12);
    });
    // Without a delay the compensator is the controller.
    expectSameSystem(smithDelayCompensator(tf([1], [1, 1]), tf([3], [1, 2])), tf([3], [1, 2]));
  });

  it('toContinuousTimeModel uses the bilinear rule by default', () => {
    const c0 = toContinuousTimeModel(tf([1, 1], [21, -19], { dt: 0.1 }));
    expectResponse(c0, ref.s, ref.tustin, 1e-12);
    expectSameSystem(c0, tf([1], [1, 1]), 1e-12);
    const z = toContinuousTimeModel(ss([[Math.exp(-0.2)]], [[1]], [[1]], [[0]], 0.1), 'zoh');
    expect(pole(z)[0].re).toBeCloseTo(-2, 12);
  });
});

describe('interconnection (rows 51, 54, 55, 57, 58, 59)', () => {
  it('connects, merges and adds systems', () => {
    const net = systemsConnectionsModel(
      [G1, G2],
      [
        { from: [0, 0], to: [1, 0] },
        { from: [1, 0], to: [0, 0], gain: -0.5 },
      ],
      [
        [0, 0],
        [1, 0],
      ],
      [[1, 0]]
    );
    expectResponse(net, ref.s, ref.network.loop);
    expectResponse(systemsModelMerge([G1, G2]), ref.s, ref.network.merge);
    expectResponse(systemsModelParallelConnect([G1, G2]), ref.s, ref.network.parallel);
    expectResponse(systemsModelParallelConnect([M, G2], [[1, 0]], [[1, 0]]), ref.s, ref.pairs);
    expect(() =>
      systemsConnectionsModel([G1], [{ from: [0, 3], to: [0, 0] }], [[0, 0]], [[0, 0]])
    ).toThrow(RangeError);
    // An algebraic loop with gain 1 is not well posed.
    const one = tf([1], [1]);
    expect(() =>
      systemsConnectionsModel([one], [{ from: [0, 0], to: [0, 0] }], [[0, 0]], [[0, 0]])
    ).toThrow(RangeError);
  });

  it('extracts and deletes channels and states', () => {
    const e = systemsModelExtract(M, { inputs: [1], outputs: [1, 0], states: [0, 2] }).toSs();
    expect(e.A).toEqual([
      [-1, 0],
      [0, -0.5],
    ]);
    expect(e.B).toEqual([[0], [-1]]);
    expect(e.C).toEqual([
      [0, -1],
      [1, 0],
    ]);
    expect(e.D).toEqual([[0], [0]]);
    const x = systemsModelDelete(M, { inputs: [0], states: [1, 3] }).toSs();
    expect(x.A).toEqual(e.A);
    expect(x.outputs).toBe(2);
    expect(() => systemsModelExtract(M, { inputs: [9] })).toThrow(RangeError);
  });

  it('state feedback and relative orders', () => {
    const K = [[1, 0, 0.5, 0]];
    const s = systemsModelStateFeedbackConnect(M, K, [0]);
    expectMatrix(
      s.A,
      a.map((r, i) => r.map((v, j) => v - b[i][0] * K[0][j]))
    );
    expectMatrix(
      s.C,
      c.map((r, i) => r.map((v, j) => v - d[i][0] * K[0][j]))
    );
    expect(s.B).toEqual(b);
    expect(systemsModelVectorRelativeOrders(M)).toEqual([1, 0]);
    expect(systemsModelVectorRelativeOrders(tf([1], [1, 3, 2]))).toEqual([2]);
    expect(systemsModelVectorRelativeOrders(ss([[-1]], [[0]], [[1]], [[0]]))).toEqual([
      Number.POSITIVE_INFINITY,
    ]);
    // Plain feedback and state feedback agree for y = x.
    const p = ss([[1]], [[1]], [[1]], [[0]]);
    expectSameSystem(
      systemsModelStateFeedbackConnect(p, [[3]]),
      feedback(p, ss([], [], [], [[3]]))
    );
  });
});
