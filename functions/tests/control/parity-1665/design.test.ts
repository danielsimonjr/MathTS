import { describe, it, expect } from 'vitest';
import {
  dlqr,
  dlti,
  kalmanEstimator,
  lqr,
  place,
  placePoles,
  place_poles,
  ss,
  stateFeedbackGains,
} from '../../../src/index.js';
import ref from './control-1665-ref.json' with { type: 'json' };

function expectMatrixClose(actual: number[][], expected: number[][], digits = 8): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i].length).toBe(expected[i].length);
    for (let j = 0; j < expected[i].length; j++) {
      expect(actual[i][j]).toBeCloseTo(expected[i][j], digits);
    }
  }
}

function expectPolesClose(
  actual: readonly { re: number; im: number }[],
  expected: readonly { re: number; im: number }[],
  digits = 7
): void {
  expect(actual.length).toBe(expected.length);
  const sortC = (arr: readonly { re: number; im: number }[]) =>
    arr.slice().sort((a, b) => (Math.abs(a.re - b.re) > 1e-6 ? a.re - b.re : a.im - b.im));
  const aS = sortC(actual);
  const eS = sortC(expected);
  for (let i = 0; i < eS.length; i++) {
    expect(aS[i].re).toBeCloseTo(eS[i].re, digits);
    expect(aS[i].im).toBeCloseTo(eS[i].im, digits);
  }
}

describe('optimal control design: lqr and dlqr (SciPy 1.18.1 ARE oracle)', () => {
  it('lqr solves continuous double integrator with and without cross-term N', () => {
    const A = [
      [0, 1],
      [0, 0],
    ];
    const B = [[0], [1]];
    const Q = [
      [1, 0],
      [0, 1],
    ];
    const R = [[1]];

    const res = lqr(A, B, Q, R);
    expectMatrixClose(res.K, ref.design.lqrDoubleInt.K, 9);
    expectMatrixClose(res.S, ref.design.lqrDoubleInt.S, 9);
    expectPolesClose(res.E, ref.design.lqrDoubleInt.E, 9);

    // Model overload lqr(sys, Q, R)
    const sys = ss(A, B, [[1, 0]], [[0]]);
    const resModel = lqr(sys, Q, 1);
    expectMatrixClose(resModel.K, ref.design.lqrDoubleInt.K, 9);

    // Cross-term N
    const resN = lqr(A, B, Q, R, [[0.2], [0.1]]);
    expectMatrixClose(resN.K, ref.design.lqrWithN.K, 9);
    expectMatrixClose(resN.S, ref.design.lqrWithN.S, 9);
    expectPolesClose(resN.E, ref.design.lqrWithN.E, 9);

    // Rejects non-PD R and discrete models
    expect(() => lqr(A, B, Q, [[0]])).toThrow(RangeError);
    expect(() => lqr(A, B, Q, [[-1]])).toThrow(RangeError);
    expect(() => lqr(dlti([0.5], [1, -0.5], { dt: 0.1 }), [[1]], [[1]])).toThrow(RangeError);
  });

  it('dlqr solves discrete double integrator and MIMO with cross-term N', () => {
    const A = [
      [1, 1],
      [0, 1],
    ];
    const B = [[0], [1]];
    const Q = [
      [1, 0],
      [0, 1],
    ];
    const R = [[1]];

    const res = dlqr(A, B, Q, R);
    expectMatrixClose(res.K, ref.design.dlqrDoubleInt.K, 9);
    expectMatrixClose(res.S, ref.design.dlqrDoubleInt.S, 9);
    expectPolesClose(res.E, ref.design.dlqrDoubleInt.E, 9);

    // MIMO discrete LQR with cross-term N
    const Am = [
      [0.9, 0.2],
      [0, 0.8],
    ];
    const Bm = [
      [1, 0],
      [0.5, 1],
    ];
    const Qm = [
      [2, 0],
      [0, 1],
    ];
    const Rm = [
      [1, 0.1],
      [0.1, 2],
    ];
    const Nm = [
      [0.1, 0],
      [0, 0.2],
    ];
    const resM = dlqr(Am, Bm, Qm, Rm, Nm);
    expectMatrixClose(resM.K, ref.design.dlqrMimoN.K, 8);
    expectMatrixClose(resM.S, ref.design.dlqrMimoN.S, 8);
    expectPolesClose(resM.E, ref.design.dlqrMimoN.E, 8);

    // Model overload dlqr(sysD, Q, R)
    const sysD = ss(A, B, [[1, 0]], [[0]], 0.1);
    const resModel = dlqr(sysD, Q, 1);
    expectMatrixClose(resModel.K, ref.design.dlqrDoubleInt.K, 9);

    // Rejects continuous model
    expect(() => dlqr(ss(A, B, [[1, 0]], [[0]], 0), Q, R)).toThrow(RangeError);
  });
});

describe('pole placement: placePoles, place_poles, place, stateFeedbackGains', () => {
  it('places SISO real, complex-conjugate, and repeated poles exactly', () => {
    expect(place_poles).toBe(placePoles);
    const A = [
      [0, 1],
      [-2, -3],
    ];
    const B = [[0], [1]];

    // Real distinct poles [-4, -5]: char poly s^2 + 9s + 20 -> K = [[18, 6]]
    const r1 = placePoles(A, B, [-4, -5]);
    expectMatrixClose(r1.gainMatrix, [[18, 6]], 9);
    expectPolesClose(
      r1.computedPoles,
      [
        { re: -5, im: 0 },
        { re: -4, im: 0 },
      ],
      9
    );

    expectMatrixClose(place(A, B, [-4, -5]), [[18, 6]], 9);
    expectMatrixClose(stateFeedbackGains(ss(A, B, [[1, 0]], [[0]]), [-4, -5]), [[18, 6]], 9);

    // Complex conjugate poles -2 +/- 3i: char poly s^2 + 4s + 13 -> K = [[11, 1]]
    const r2 = placePoles(A, B, [
      { re: -2, im: 3 },
      { re: -2, im: -3 },
    ]);
    expectMatrixClose(r2.gainMatrix, [[11, 1]], 9);
    expectPolesClose(
      r2.computedPoles,
      [
        { re: -2, im: -3 },
        { re: -2, im: 3 },
      ],
      9
    );

    // Repeated SISO poles [-3, -3]: char poly s^2 + 6s + 9 -> K = [[7, 3]]
    const r3 = placePoles(A, B, [-3, -3]);
    expectMatrixClose(r3.gainMatrix, [[7, 3]], 9);
    expectPolesClose(
      r3.computedPoles,
      [
        { re: -3, im: 0 },
        { re: -3, im: 0 },
      ],
      6
    );
  });

  it('places SciPy 4x2 MIMO benchmark poles with both YT and KNV0 methods', () => {
    const { A, B, poles } = ref.design.placePolesMimo;

    const yt = placePoles(A, B, poles, { method: 'YT', rtol: 1e-3, maxiter: 30 });
    expectPolesClose(yt.computedPoles, ref.design.placePolesMimo.ytComputedPoles, 8);
    expect(yt.nbIter).toBeGreaterThanOrEqual(1);
    expect(yt.X.length).toBe(4);

    const knv = placePoles(A, B, poles, { method: 'KNV0', rtol: 1e-3, maxiter: 30 });
    expectPolesClose(knv.computedPoles, ref.design.placePolesMimo.knvComputedPoles, 8);

    // MIMO with complex conjugate pole pairs (YT & KNV0)
    const complexTargets = [
      { re: -1, im: 2 },
      { re: -1, im: -2 },
      { re: -3, im: 0 },
      { re: -4, im: 0 },
    ];
    const ytC = placePoles(A, B, complexTargets, { method: 'YT' });
    expectPolesClose(ytC.computedPoles, complexTargets, 7);

    const knvC = placePoles(A, B, complexTargets, { method: 'KNV0' });
    expectPolesClose(knvC.computedPoles, complexTargets, 7);
  });

  it('handles full-rank actuation, rank-deficient B, and rejects invalid inputs', () => {
    // Full rank(B) === n
    const Af = [
      [1, 2],
      [3, 4],
    ];
    const Bf = [
      [1, 0],
      [0, 1],
    ];
    const rFull = placePoles(Af, Bf, [-2, -3]);
    expectPolesClose(
      rFull.computedPoles,
      [
        { re: -3, im: 0 },
        { re: -2, im: 0 },
      ],
      11
    );

    // Rank-deficient B (2x2 of rank 1)
    const Brd = [
      [0, 0],
      [1, 2],
    ];
    const rRd = placePoles(
      [
        [0, 1],
        [-2, -3],
      ],
      Brd,
      [-4, -5]
    );
    expectPolesClose(
      rRd.computedPoles,
      [
        { re: -5, im: 0 },
        { re: -4, im: 0 },
      ],
      8
    );

    // Unpaired complex pole, uncontrollable pair, excess multiplicity on MIMO
    expect(() =>
      placePoles(
        [
          [0, 1],
          [-2, -3],
        ],
        [[0], [1]],
        [{ re: -1, im: 2 }, -3]
      )
    ).toThrow(RangeError);
    expect(() =>
      placePoles(
        [
          [1, 0],
          [0, 2],
        ],
        [[1], [0]],
        [-1, -2]
      )
    ).toThrow(RangeError);
    expect(() =>
      placePoles(ref.design.placePolesMimo.A, ref.design.placePolesMimo.B, [-1, -1, -1, -2])
    ).toThrow(RangeError);
  });
});

describe('Kalman estimator: kalmanEstimator (continuous & discrete SciPy ARE oracle)', () => {
  it('designs continuous-time Kalman estimator matching dual CARE', () => {
    const A = [
      [0, 1],
      [-2, -3],
    ];
    const B = [[0], [1]];
    const C = [[1, 0]];
    const D = [[0]];
    const Q = [
      [1, 0],
      [0, 1],
    ];
    const R = [[0.5]];

    const sys = ss(A, B, C, D);
    const res = kalmanEstimator(sys, Q, R);
    expectMatrixClose(res.L, ref.design.kalmanCont.L, 9);
    expectMatrixClose(res.P, ref.design.kalmanCont.P, 9);
    expectPolesClose(res.poles, ref.design.kalmanCont.poles, 9);
    expect(res.M).toBeUndefined();
    expect(res.estimator.inputs).toBe(2); // [u, y]
    expect(res.estimator.outputs).toBe(3); // [y_hat, x1_hat, x2_hat]
    expect(res.estimator.states).toBe(2);

    // Autonomous matrix form kalmanEstimator(A, C, Q, R)
    const autoRes = kalmanEstimator(A, C, Q, R);
    expectMatrixClose(autoRes.L, ref.design.kalmanCont.L, 9);
    expectMatrixClose(autoRes.P, ref.design.kalmanCont.P, 9);
  });

  it('designs discrete-time Kalman predictor & innovation gain matching dual DARE', () => {
    const Ad = [
      [0.9, 0.1],
      [-0.2, 0.7],
    ];
    const Bd = [[0], [1]];
    const C = [[1, 0]];
    const D = [[0]];
    const Q = [
      [1, 0],
      [0, 1],
    ];
    const R = [[0.5]];

    const sysD = ss(Ad, Bd, C, D, 0.1);
    const res = kalmanEstimator(sysD, Q, R);
    expectMatrixClose(res.L, ref.design.kalmanDisc.L, 9);
    expectMatrixClose(res.P, ref.design.kalmanDisc.P, 9);
    expect(res.M).toBeDefined();
    expectMatrixClose(res.M!, ref.design.kalmanDisc.M, 9);
    expectPolesClose(res.poles, ref.design.kalmanDisc.poles, 9);
    expect(res.estimator.dt).toBe(0.1);

    // With explicit G and cross-covariance N
    const resGN = kalmanEstimator(sysD, [[1]], [[0.5]], [[0.1]], [[0], [1]]);
    expect(resGN.L.length).toBe(2);
    expect(resGN.poles.every((p) => Math.hypot(p.re, p.im) < 1)).toBe(true);
  });
});
