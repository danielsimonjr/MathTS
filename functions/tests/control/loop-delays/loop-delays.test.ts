/**
 * Transport delays in control loops: margins, frequency and time responses, interconnections.
 *
 * The crossovers and the closed-loop characteristic roots come from `gen-loop-delays-ref.py`
 * (mpmath root solving on the loop formula, Chebyshev collocation of the delay-differential
 * equation, numpy.roots); time responses come from scipy.signal.lsim. The interconnection tests
 * compare with the complex formula of the loop at a few points.
 */
import { describe, it, expect } from 'vitest';
import {
  type ComplexPoint,
  type DelayStateSpaceModel,
  type LtiModel,
  TransferFunctionModel,
  absorbDelay,
  allmargin,
  augstate,
  bode,
  c2d,
  connect,
  covar,
  delayss,
  dlqr,
  dlsim,
  evalfr,
  feedback,
  freqresp,
  gainMargins,
  gainPhaseMargins,
  getPeakGain,
  impulse,
  initial,
  lft,
  lqr,
  lsim,
  margin,
  parallel,
  phaseMargins,
  seriesConnect,
  ss,
  stabilityMargins,
  step,
  stepinfo,
  tf,
} from '../../../src/index.js';
import { expectMatrix, expectVector } from '../model-checks.js';
import ref from './loop-delays-ref.json' with { type: 'json' };

type C = ComplexPoint;
const mul = (a: C, b: C): C => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const add = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im });
const div = (a: C, b: C): C => {
  const d = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
};
const exp = (a: C): C => ({
  re: Math.exp(a.re) * Math.cos(a.im),
  im: Math.exp(a.re) * Math.sin(a.im),
});
const real = (x: number): C => ({ re: x, im: 0 });
const poly = (c: readonly number[], s: C): C =>
  c.reduce<C>((v, k) => add(mul(v, s), real(k)), real(0));

function expectPoint(actual: unknown, expected: C, tol = 1e-12): void {
  const z = actual as C;
  const size = Math.max(1, Math.hypot(expected.re, expected.im));
  expect(Math.abs(z.re - expected.re)).toBeLessThanOrEqual(tol * size);
  expect(Math.abs(z.im - expected.im)).toBeLessThanOrEqual(tol * size);
}

interface PinnedCrossovers {
  gain: number[];
  phaseMargin: number[];
  phase: number[];
  gainMargin: number[];
}

/** The list of phase crossovers may stop once `|L|` only moves away from one. */
function expectMargins(
  sys: LtiModel | DelayStateSpaceModel,
  pinned: PinnedCrossovers,
  stable: boolean
): void {
  const m = allmargin(sys);
  expectVector(m.pmFrequency, pinned.gain, 1e-11);
  expectVector(m.phaseMargin, pinned.phaseMargin, 1e-10);
  const n = m.gmFrequency.length;
  expect(n).toBeGreaterThan(0);
  expectVector(m.gmFrequency, pinned.phase.slice(0, n), 1e-11);
  expectVector(m.gainMargin, pinned.gainMargin.slice(0, n), 1e-10);
  expect(m.stable).toBe(stable);
  const one = (v: number): number => Math.abs(Math.log(v));
  const nearest = Math.min(...m.gainMargin.map(one));
  // No pinned crossover beyond the list comes closer to instability.
  for (const g of pinned.gainMargin.slice(n)) expect(one(g)).toBeGreaterThan(nearest);
  if (m.pmFrequency.length > 0) {
    m.delayMargin.forEach((d, k) => {
      const turn = (((m.phaseMargin[k] % 360) + 360) % 360) * (Math.PI / 180);
      // Seconds, or samples in discrete time.
      const unit = sys.dt > 0 ? sys.dt : 1;
      expect(d).toBeCloseTo(turn / (m.dmFrequency[k] * unit), 9);
    });
  }
}

describe('margins of loops with transport delays', () => {
  it('continuous loops, with the delay at the input, the output or the channel', () => {
    for (const r of ref.continuous) {
      const stable = r.rightmost < 0;
      for (const opts of [
        { inputDelay: [r.delay] },
        { outputDelay: [r.delay] },
        { ioDelay: [[r.delay]] },
        { inputDelay: [r.delay / 4], outputDelay: [r.delay / 4], ioDelay: [[r.delay / 2]] },
      ]) {
        const L = tf(r.num, r.den, opts);
        expectMargins(L, r, stable);
        expectMargins(L.toSs(), r, stable);
      }
      expectMargins(delayss(tf(r.num, r.den, { inputDelay: [r.delay] })), r, stable);
    }
  });

  it('discrete loops agree with the pole-zero form of the delay', () => {
    for (const r of ref.discrete) {
      const L = tf(r.num, r.den, { dt: r.dt, inputDelay: [r.delay] });
      const stable = r.spectralRadius < 1;
      expectMargins(L, r, stable);
      expectMargins(delayss(L), r, stable);
      expectMargins(tf(r.num, r.den, { dt: r.dt, outputDelay: [r.delay] }), r, stable);
      expectMargins(absorbDelay(L), r, stable);
      expectMargins(tf(r.num, [...r.den, ...Array<number>(r.delay).fill(0)], r.dt), r, stable);
    }
  });

  it('internal delays: a delayed inner loop and a delayed state', () => {
    const inner = feedback(delayss(tf([1], [1, 1], { inputDelay: [0.5] })), 1);
    const loop = seriesConnect(inner, tf([ref.innerLoop.gainOfIntegrator], [1, 0]));
    expectMargins(loop, ref.innerLoop, ref.innerLoop.rightmost < 0);
    const state = delayss([[-1]], [[1]], [[0]], null, [
      { delay: 1, a: [[-0.5]] },
      { delay: 0.3, c: [[4]] },
    ]);
    expectMargins(state, ref.stateDelay, ref.stateDelay.rightmost < 0);
  });

  it('margin picks the critical values', () => {
    const r = ref.continuous[0];
    const L = tf(r.num, r.den, { inputDelay: [r.delay] });
    for (const sys of [L, L.toSs(), delayss(L)]) {
      const m = margin(sys);
      expect(m.gm).toBeCloseTo(r.gainMargin[0], 11);
      expect(m.wcg).toBeCloseTo(r.phase[0], 11);
      expect(m.pm).toBeCloseTo(r.phaseMargin[0], 9);
      expect(m.wcp).toBeCloseTo(r.gain[0], 11);
      expect(m.stable).toBe(true);
    }
  });

  it('a pure integrator with delay T is stable below K = pi / (2 T)', () => {
    // The characteristic equation s + K exp(-s T) = 0 has imaginary roots at K T = pi/2.
    for (const T of [0.05, 1, 30]) {
      const limit = Math.PI / (2 * T);
      const at = (k: number) => tf([k * limit], [1, 0], { outputDelay: [T] });
      expect(allmargin(at(0.999)).stable).toBe(true);
      expect(allmargin(at(1.001)).stable).toBe(false);
      expect(allmargin(delayss(at(0.999))).stable).toBe(true);
      expect(allmargin(delayss(at(1.001))).stable).toBe(false);
      expect(margin(at(0.5)).gm).toBeCloseTo(2, 11);
      expect(margin(at(0.5)).pm).toBeCloseTo(45, 9);
    }
  });

  it('a pure gain with delay', () => {
    const m = allmargin(tf([0.5], [1], { inputDelay: [2] }));
    expect(m.gainMargin[0]).toBeCloseTo(2, 12);
    expect(m.gmFrequency[0]).toBeCloseTo(Math.PI / 2, 12);
    expect(m.phaseMargin).toEqual([]);
    expect(m.stable).toBe(true);
    expect(allmargin(tf([1.5], [1], { inputDelay: [2] })).stable).toBe(false);
  });

  it('gainMargins, phaseMargins, gainPhaseMargins and stabilityMargins', () => {
    for (const r of ref.continuous.slice(0, 6)) {
      const G = tf(r.num, r.den, { inputDelay: [r.delay] });
      const minus = tf(
        r.num.map((v) => -v),
        r.den,
        { inputDelay: [r.delay] }
      );
      for (const [sys, options] of [
        [G, {}],
        [delayss(G), {}],
        [minus, { feedbackType: 'positive' }],
        [delayss(minus), { feedbackType: 'positive' }],
      ] as const) {
        const gm = gainMargins(sys, options);
        expect(gm.length).toBeGreaterThan(0);
        const at = gm.map((v) => v.frequency);
        expectVector(at, r.phase.slice(0, at.length), 1e-11);
        expectVector(
          gm.map((v) => v.margin),
          r.gainMargin.slice(0, at.length),
          1e-10
        );
        const pm = phaseMargins(sys, options);
        expectVector(
          pm.map((v) => v.frequency),
          r.gain,
          1e-11
        );
        const both = gainPhaseMargins(sys, options);
        expect(both.gain).toEqual(gm);
        expect(both.phase).toEqual(pm);
        expect(stabilityMargins(sys, options).length).toBe(gm.length + pm.length);
      }
    }
  });

  it('lists the phase crossover at zero frequency', () => {
    for (const r of ref.zeroFrequency) {
      for (const sys of [tf(r.num, r.den), delayss(tf(r.num, r.den))]) {
        const m = allmargin(sys);
        expectVector(m.gainMargin, r.gm, 1e-12);
        expectVector(m.gmFrequency, r.wg, 1e-12);
        expectVector(m.pmFrequency, r.wp, 1e-11);
        // python-control reports the phase margin in (-180, 180].
        expectVector(m.phaseMargin, r.pm, 1e-10);
      }
    }
  });

  it('rejects models without a single loop', () => {
    const two = ss([[-1]], [[1, 1]], [[1]], [[0, 0]], { inputDelay: [1, 0] });
    expect(() => allmargin(two)).toThrow(RangeError);
    expect(() => allmargin(delayss(two))).toThrow(RangeError);
  });
});

describe('frequency responses with delays', () => {
  const w = [0.1, 0.9, 2.5, 7];

  it('bode adds the lag -w T to the unwrapped phase', () => {
    const plain = bode(tf([2], [1, 3, 1]), w);
    const late = bode(tf([2], [1, 3, 1], { inputDelay: [0.5], outputDelay: [1.5] }), w);
    expectVector(late.mag, plain.mag, 1e-14);
    expectVector(
      late.phase,
      plain.phase.map((p, k) => p - (2 * w[k] * 180) / Math.PI),
      1e-12
    );
  });

  it('freqresp and evalfr of a model with different channel delays', () => {
    const r = ref.responses;
    const G = ss(r.A, r.B, r.C, r.D, {
      inputDelay: r.inputDelay,
      outputDelay: r.outputDelay,
      ioDelay: r.ioDelay,
    });
    const plain = ss(r.A, r.B, r.C, r.D);
    for (const v of w) {
      const s = { re: 0.3, im: v };
      const late = evalfr(G, s) as C[][];
      const base = evalfr(plain, s) as C[][];
      const internal = evalfr(delayss(G), s) as C[][];
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          const tau = r.inputDelay[j] + r.outputDelay[i] + r.ioDelay[i][j];
          const expected = mul(base[i][j], exp({ re: -s.re * tau, im: -s.im * tau }));
          expectPoint(late[i][j], expected);
          expectPoint(internal[i][j], expected);
        }
      }
    }
    const L = tf([2], [1, 3, 1], { outputDelay: [0.7] });
    const { H } = freqresp(L, w);
    w.forEach((v, k) => {
      const s = { re: 0, im: v };
      const expected = mul(div(real(2), poly([1, 3, 1], s)), exp({ re: 0, im: -0.7 * v }));
      expectPoint(H[k], expected);
    });
  });
});

describe('interconnections of delayed models', () => {
  const s = { re: 0.2, im: 1.3 };
  const lag = (T: number): C => exp({ re: -T * s.re, im: -T * s.im });
  const G1 = tf([1], [1, 1], { inputDelay: [0.5] });
  const G2 = tf([2], [1, 3], { outputDelay: [0.2] });
  const g1 = mul(div(real(1), poly([1, 1], s)), lag(0.5));
  const g2 = mul(div(real(2), poly([1, 3], s)), lag(0.2));

  it('exact models with internal delays', () => {
    expectPoint(evalfr(seriesConnect(G1, G2), s), mul(g1, g2));
    const one = real(1);
    expectPoint(evalfr(feedback(delayss(G1), G2), s), div(g1, add(one, mul(g1, g2))));
    expectPoint(
      evalfr(feedback(G1, delayss(G2), 1), s),
      div(g1, add(one, mul(real(-1), mul(g1, g2))))
    );
    expectPoint(evalfr(parallel(delayss(G1), G2), s), add(g1, g2));
    // u1 = r - y2, u2 = y1: the loop of the feedback form.
    const wired = connect(
      [delayss(G1), G2],
      [
        [1, -2],
        [2, 1],
      ],
      [1],
      [1]
    );
    expectPoint(evalfr(wired, s), div(g1, add(one, mul(g1, g2))));
  });

  it('continuous LTI results need an exact model', () => {
    for (const f of [
      () => feedback(G1, G2),
      () => feedback(G1, 1),
      () => parallel(G1, G2),
      () => G1.feedback(),
      () => G1.parallel(G2),
    ]) {
      expect(f).toThrow(/delayss/);
    }
    // Equal delays stay on the channel.
    const sum = parallel(G1, tf([2], [1, 3], { inputDelay: [0.5] }));
    expectPoint(evalfr(sum, s), mul(lag(0.5), add(div(g1, lag(0.5)), div(g2, lag(0.2)))));
  });

  it('discrete delays become states', () => {
    const z = { re: 0.4, im: 1.1 };
    const zinv = div(real(1), z);
    const H1 = tf([0.5], [1, -0.5], { dt: 0.1, inputDelay: [2] });
    const H2 = tf([0.2], [1, -0.3], { dt: 0.1, outputDelay: [1] });
    const h1 = mul(div(real(0.5), poly([1, -0.5], z)), mul(zinv, zinv));
    const h2 = mul(div(real(0.2), poly([1, -0.3], z)), zinv);
    const closed = div(h1, add(real(1), mul(h1, h2)));
    expectPoint(evalfr(feedback(H1, H2), z), closed, 1e-11);
    expectPoint(evalfr(H1.feedback(H2), z), closed, 1e-11);
    expectPoint(evalfr(parallel(H1, H2), z), add(h1, h2), 1e-11);
    expectPoint(evalfr(H1.toSs().parallel(H2), z), add(h1, h2), 1e-11);
    const P = ss(
      [[0.5]],
      [[1, 1]],
      [[1], [1]],
      [
        [0, 0],
        [0, 0],
      ],
      { dt: 0.1, inputDelay: [0, 1] }
    );
    // All four channels are p = 1/(z - 0.5), the second input is one sample late.
    const p = div(real(1), poly([1, -0.5], z));
    const late = mul(p, zinv);
    const lower = add(p, div(mul(mul(late, h2), p), add(real(1), mul(real(-1), mul(h2, late)))));
    expectPoint(evalfr(lft(P, H2), z), lower, 1e-11);
  });
});

describe('time responses with delays', () => {
  const r = ref.responses;
  const io = ss(r.A, r.B, r.C, r.D, {
    inputDelay: r.inputDelay,
    outputDelay: r.outputDelay,
    ioDelay: r.ioDelay,
  });

  it('lsim, step and initial of a model with channel delays', () => {
    expectMatrix(lsim(io, r.u, r.t).y as number[][], r.foh, 1e-11);
    expectMatrix(lsim(io, r.u, r.t, undefined, { interp: false }).y as number[][], r.zoh, 1e-11);
    expectMatrix(initial(io, r.x0, r.t).y as number[][], r.initial, 1e-12);
    for (let j = 0; j < 2; j++) {
      const { y } = step(io, { t: r.t, input: j });
      expectMatrix(y as number[][], r.step[j], 1e-11);
    }
  });

  it('first-order lag: closed form', () => {
    const G = tf([3], [1, 2], { inputDelay: [0.35] });
    const t = Array.from({ length: 31 }, (_, k) => k * 0.1);
    const late = t.map((v) => Math.max(0, v - 0.35));
    const on = t.map((v) => (v >= 0.35 ? 1 : 0));
    expectVector(
      step(G, { t }).y as number[],
      late.map((v) => 1.5 * (1 - Math.exp(-2 * v))),
      1e-12
    );
    expectVector(
      impulse(G, { t }).y as number[],
      late.map((v, k) => 3 * on[k] * Math.exp(-2 * v)),
      1e-12
    );
    // The settling time of exp(-2 t) to 2% is ln(50)/2; every absolute time moves by the delay.
    // `stepinfo` interpolates between samples, which limits both to about 3e-6.
    const info = stepinfo(G);
    expect(info.riseTime).toBeCloseTo(Math.log(9) / 2, 5);
    expect(info.settlingTime).toBeCloseTo(Math.log(50) / 2 + 0.35, 5);
  });

  it('dlsim delays the input by whole samples', () => {
    const u = [1, -2, 3, 0.5, 0, 0, 1, 2];
    const H = tf([0.5], [1, -0.5], { dt: 0.1, inputDelay: [2] });
    const y: number[] = [];
    let x = 0;
    for (let k = 0; k < u.length; k++) {
      y.push(0.5 * x);
      x = 0.5 * x + (k >= 2 ? u[k - 2] : 0);
    }
    expectVector(dlsim(H, u).y as number[], y, 1e-13);
  });
});

describe('conversions, norms and design functions with delays', () => {
  it('toDiscrete converts seconds to samples', () => {
    const G = tf([1], [1, 1], { inputDelay: [0.3] });
    const H = G.toDiscrete(0.1);
    expect(H.inputDelay).toEqual([3]);
    const a = Math.exp(-0.1);
    const z = { re: 0.6, im: 0.9 };
    const zinv = div(real(1), z);
    const h = mul(div(real(1 - a), poly([1, -a], z)), mul(zinv, mul(zinv, zinv)));
    expectPoint(evalfr(H, z), h);
    expectPoint(evalfr(c2d(G, 0.1), z), h);
    // Fractional delay 0.25 = 2.5 samples: y at a sample mixes two input values.
    const half = Math.exp(-0.05);
    const mix = add(real(1 - half), mul(real(half - a), zinv));
    const F = tf([1], [1, 1], { inputDelay: [0.25] });
    const f = mul(div(mix, poly([1, -a], z)), mul(zinv, zinv));
    expectPoint(evalfr(F.toDiscrete(0.1), z), f);
    expectPoint(evalfr(c2d(F, 0.1), z), f);
    expect(() => F.toDiscrete(0.1, 'bilinear')).toThrow(RangeError);
  });

  it('entry keeps the delay of its channel', () => {
    const G = tf(
      [[[1], [2]]],
      [
        [
          [1, 1],
          [1, 3],
        ],
      ],
      { inputDelay: [0.5, 0.2], outputDelay: [0.1] }
    );
    const s = { re: 0.1, im: 0.8 };
    if (!(G instanceof TransferFunctionModel)) throw new Error('expected a transfer function');
    const lag = exp({ re: -0.03, im: -0.24 });
    expectPoint(evalfr(G.entry(0, 1), s), mul(div(real(2), poly([1, 3], s)), lag));
  });

  it('getPeakGain with delays that do not move to the inputs and outputs', () => {
    // Discrete channel delays become states: the peak over a dense grid is a lower bound.
    const G = ss(
      [[0.5]],
      [[1, 1]],
      [[1], [1]],
      [
        [0, 0],
        [0, 0],
      ],
      {
        dt: 1,
        ioDelay: [
          [0, 1],
          [1, 0],
        ],
      }
    );
    // At z = 1 every channel is 2, and the matrix of twos has the norm 4.
    expect(getPeakGain(G).gpeak).toBeCloseTo(4, 9);
    const wrong = ss([[-1]], [[1, 1]], [[1], [1]], null, {
      ioDelay: [
        [0, 1],
        [1, 0],
      ],
    });
    expect(() => getPeakGain(wrong)).toThrow(RangeError);
  });

  it('covar and augstate', () => {
    // A delay of the single channel does not change the stationary output variance.
    expectMatrix([[covar(tf([1], [1, 1], { inputDelay: [2] }), 1).P[0][0]]], [[0.5]], 1e-12);
    const s = { re: 0.4, im: 0.6 };
    const lateIn = augstate(ss([[-1]], [[1]], [[2]], [[0]], { inputDelay: [0.5] }));
    const x = mul(div(real(1), poly([1, 1], s)), exp({ re: -0.2, im: -0.3 }));
    const H = evalfr(lateIn, s) as C[][];
    expectPoint(H[0][0], mul(real(2), x));
    expectPoint(H[1][0], x);
  });

  it('state-feedback designs reject delays instead of dropping them', () => {
    expect(() => lqr(ss([[-1]], [[1]], [[1]], [[0]], { inputDelay: [1] }), [[1]], [[1]])).toThrow(
      RangeError
    );
    const late = ss([[0.5]], [[1]], [[1]], [[0]], { dt: 1, inputDelay: [2] });
    expect(() => dlqr(late, [[1]], [[1]])).toThrow(RangeError);
  });
});
