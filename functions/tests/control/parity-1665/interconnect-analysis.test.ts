import { describe, it, expect } from 'vitest';
import {
  connect,
  controllabilityMatrix,
  ctrb,
  damp,
  dcgain,
  dlti,
  feedback,
  h2Norm,
  hinfNorm,
  ltiNorm,
  observabilityMatrix,
  obsv,
  parallel,
  pole,
  seriesConnect,
  ss,
  systemsModelFeedbackConnect,
  systemsModelSeriesConnect,
  tf,
  zero,
} from '../../../src/index.js';
import ref from './control-1665-ref.json' with { type: 'json' };

describe('interconnections: seriesConnect, parallel, feedback, connect', () => {
  it('seriesConnect and systemsModelSeriesConnect cascade SISO and MIMO models', () => {
    const G1 = tf([1], [1, 1]);
    const G2 = tf([2], [1, 2]);
    const G3 = tf([3], [1, 3]);

    const s12 = seriesConnect(G1, G2).toTf();
    expect(s12.num).toEqual([2]);
    expect(s12.den).toEqual([1, 3, 2]);

    const chain = systemsModelSeriesConnect(G1, G2, G3).toTf();
    expect(chain.num).toEqual([6]);
    expect(chain.den).toEqual([1, 6, 11, 6]);

    // MIMO state-space cascade (2->2 followed by 2->1)
    const M1 = ss(
      [
        [-1, 0],
        [0, -2],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [0, 2],
      ],
      [
        [0, 0],
        [0, 0],
      ]
    );
    const M2 = ss([[-3]], [[1, 1]], [[1]], [[0, 0]]);
    const M12 = seriesConnect(M1, M2);
    expect(M12.inputs).toBe(2);
    expect(M12.outputs).toBe(1);
    // At DC: M1(0) = diag(1, 1), M2(0) = [1/3, 1/3] -> M2(0)*M1(0) = [1/3, 1/3]
    const dc = M12.dcgain() as number[][];
    expect(dc[0][0]).toBeCloseTo(1 / 3, 12);
    expect(dc[0][1]).toBeCloseTo(1 / 3, 12);

    // Partial-index series connection
    const partial = seriesConnect(M1, ss([[-4]], [[1, 2]], [[1]], [[0, 0]]), [0], [1]);
    expect(partial.inputs).toBe(2);
    expect(partial.outputs).toBe(1);

    // Rejects dt mismatch and improper models
    expect(() => seriesConnect(G1, dlti([0.5], [1, -0.5], { dt: 0.1 }))).toThrow(RangeError);
    expect(() => seriesConnect(tf([1, 2, 3], [1, 1]), G2)).toThrow(RangeError);
    expect(() => systemsModelSeriesConnect()).toThrow(RangeError);
  });

  it('parallel supports full and partial channel interconnections', () => {
    const G1 = tf([1], [1, 1]);
    const G2 = tf([1], [1, 2]);
    const P = parallel(G1, G2).toTf();
    // (2s + 3) / (s^2 + 3s + 2)
    expect(P.num[0]).toBeCloseTo(2, 12);
    expect(P.num[1]).toBeCloseTo(3, 12);
    expect(P.den).toEqual([1, 3, 2]);

    // Partial parallel: 2-in/2-out + 2-in/2-out sharing input 0 and summing output 0
    const S1 = ss(
      [[-1]],
      [[1, 2]],
      [[1], [0]],
      [
        [0, 0],
        [0, 1],
      ]
    );
    const S2 = ss(
      [[-2]],
      [[1, 0]],
      [[2], [1]],
      [
        [0, 0],
        [0, 0],
      ]
    );
    const Pp = parallel(S1, S2, [0], [0], [0], [0]);
    expect(Pp.inputs).toBe(3); // freeIn1 (1) + shared (1) + freeIn2 (1)
    expect(Pp.outputs).toBe(3); // freeOut1 (1) + summed (1) + freeOut2 (1)
    expect(Pp.dcgain()).toBeDefined();

    // Dimension mismatch throws
    expect(() => parallel(S1, tf([1], [1, 1]))).toThrow(RangeError);
  });

  it('feedback and systemsModelFeedbackConnect handle negative, positive, unity, and MIMO feedthrough', () => {
    const G = tf([1], [1, 1]);
    const clNeg = feedback(G).toTf(); // 1 / (s + 2)
    expect(clNeg.num).toEqual([1]);
    expect(clNeg.den).toEqual([1, 2]);

    const clPos = systemsModelFeedbackConnect(G, 0.5, { sign: 1 }).toTf(); // 1 / (s + 0.5)
    expect(clPos.num).toEqual([1]);
    expect(clPos.den[1]).toBeCloseTo(0.5, 12);

    // MIMO with nonzero feedthrough D1, D2
    const P1 = ss([[-1]], [[1]], [[1]], [[0.5]]);
    const P2 = ss([[-2]], [[1]], [[1]], [[0.25]]);
    const clM = feedback(P1, P2, -1);
    // Compare state-space feedback against TF feedback at s = j * 2.5
    const clTf = feedback(P1.toTf(), P2.toTf(), -1);
    const vSs = clM.evalfr({ re: 0, im: 2.5 }) as { re: number; im: number };
    const vTf = clTf.evalfr({ re: 0, im: 2.5 }) as { re: number; im: number };
    expect(vSs.re).toBeCloseTo(vTf.re, 12);
    expect(vSs.im).toBeCloseTo(vTf.im, 12);

    // Singular algebraic loop throws RangeError
    expect(() => feedback(tf(1), tf(1), 1)).toThrow(RangeError);
    expect(() =>
      feedback(ss([[-1]], [[1]], [[1]], [[1]]), ss([[-2]], [[1]], [[1]], [[1]]), 1)
    ).toThrow(RangeError);
  });

  it('connect supports both named-signal (with sumBlocks and static sumblk) and index-based Q wiring', () => {
    const C = tf([2], [1, 0], { inputName: ['e'], outputName: ['u'] });
    const G = tf([1], [1, 1], { inputName: ['u'], outputName: ['y'] });

    // Mode 1a: declarative sumBlocks
    const clNamed = connect([C, G], {
      inputs: ['r'],
      outputs: ['y'],
      sumBlocks: [
        {
          output: 'e',
          terms: [
            { name: 'r', sign: 1 },
            { name: 'y', sign: -1 },
          ],
        },
      ],
    });
    expect(clNamed.inputName).toEqual(['r']);
    expect(clNamed.outputName).toEqual(['y']);
    const expected = feedback(seriesConnect(C, G), 1, -1).toTf();
    // Closed loop = 2 / (s^2 + s + 2)
    expect(clNamed.toTf().num[0]).toBeCloseTo(expected.num[0], 10);
    expect(clNamed.toTf().den[1]).toBeCloseTo(1, 10);
    expect(clNamed.toTf().den[2]).toBeCloseTo(2, 10);

    // Mode 1b: explicit static-gain sumblk
    const sumBlk = ss([[1, -1]], { inputName: ['r', 'y'], outputName: ['e'] });
    const clSum = connect([C, G, sumBlk], ['r'], ['y']);
    expect(clSum.dcgain()).toBeCloseTo(1, 12);

    // Mode 2: index-based Q matrix matching MATLAB connect(sys, Q, inputs, outputs)
    // Block 1 = C (in 1, out 1), Block 2 = G (in 2, out 2):
    // u_1 = r - y_2 => Q row [1, -2], u_2 = y_1 => Q row [2, 1], ext input [1], ext output [2]
    const clIdx = connect(
      [C, G],
      [
        [1, -2],
        [2, 1],
      ],
      [1],
      [2]
    );
    expect(clIdx.dcgain()).toBeCloseTo(1, 12);
    expect(clIdx.toTf().den[2]).toBeCloseTo(2, 10);

    // Error cases
    expect(() => connect([C, G], ['missing'], ['y'])).toThrow(RangeError);
    expect(() => connect([C, G], ['e'], ['missing'])).toThrow(RangeError);
  });
});

describe('control analysis: ctrb, obsv, pole, zero, dcgain, damp, norms', () => {
  it('ctrb / controllabilityMatrix and obsv / observabilityMatrix compute exact stacks', () => {
    const A = [
      [0, 1],
      [-2, -3],
    ];
    const B = [[0], [1]];
    const C = [[1, 0]];
    expect(ctrb(A, B)).toEqual([
      [0, 1],
      [1, -3],
    ]);
    expect(controllabilityMatrix(ss(A, B, C, [[0]]))).toEqual([
      [0, 1],
      [1, -3],
    ]);
    expect(obsv(A, C)).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(observabilityMatrix(ss(A, B, C, [[0]]))).toEqual([
      [1, 0],
      [0, 1],
    ]);
    // Dimension validation
    expect(() => ctrb(A, [[1]])).toThrow(RangeError);
    expect(() => obsv(A, [[1]])).toThrow(RangeError);
  });

  it('pole, zero, dcgain, and damp work on continuous and discrete models', () => {
    const G = tf([1, 2], [1, 5, 6]); // (s + 2) / ((s + 2)(s + 3))
    expect(pole(G).map((p) => p.re)).toEqual([-3, -2]);
    expect(zero(G)[0].re).toBeCloseTo(-2, 12);
    expect(dcgain(G)).toBeCloseTo(2 / 6, 12);

    // Integrator DC gain -> Infinity; zero cancellation at origin
    expect(dcgain(tf([3], [1, 2, 0]))).toBe(Number.POSITIVE_INFINITY);
    expect(dcgain(tf([-3], [1, 2, 0]))).toBe(Number.NEGATIVE_INFINITY);
    expect(dcgain(tf([2, 0], [1, 4, 0]))).toBeCloseTo(0.5, 12);

    // Discrete DC gain H(1)
    const Gd = dlti([0.5], [1, -0.5], { dt: 0.1 });
    expect(dcgain(Gd)).toBeCloseTo(1, 12);
    expect(dcgain(dlti([1], [1, -1], { dt: 0.1 }))).toBe(Number.POSITIVE_INFINITY);

    // Square MIMO transmission zeros with invertible D
    const mimoInvD = ss(
      [
        [-1, 0],
        [0, -2],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [0, 2],
      ]
    );
    const zMimo = zero(mimoInvD);
    expect(zMimo.map((c) => c.re)).toEqual([-2.5, -2]);

    // Continuous damp: s^2 + 2s + 4 -> wn = 2, zeta = 0.5, tau = 1
    const dCont = damp(tf([4], [1, 2, 4]));
    expect(dCont.wn[0]).toBeCloseTo(2, 12);
    expect(dCont.zeta[0]).toBeCloseTo(0.5, 12);
    expect(dCont.timeConstant[0]).toBeCloseTo(1, 12);

    // Discrete damp: z = exp(-0.1 * (1 +/- 2i)) -> wn = sqrt(5), zeta = 1/sqrt(5)
    const dt = 0.1;
    const z1 = { re: Math.exp(-dt) * Math.cos(2 * dt), im: Math.exp(-dt) * Math.sin(2 * dt) };
    const z2 = { re: z1.re, im: -z1.im };
    const dDisc = damp([z1, z2], dt);
    expect(dDisc.wn[0]).toBeCloseTo(Math.sqrt(5), 11);
    expect(dDisc.zeta[0]).toBeCloseTo(1 / Math.sqrt(5), 11);

    // Special poles in damp: s=0, discrete z=0 (deadbeat), z=1
    const dZero = damp([0], 0);
    expect(dZero.wn[0]).toBe(0);
    expect(dZero.zeta[0]).toBe(-1);
    expect(dZero.timeConstant[0]).toBe(Number.POSITIVE_INFINITY);

    const dDeadbeat = damp([0, 1], 0.1);
    expect(dDeadbeat.wn[0]).toBe(0);
    expect(dDeadbeat.wn[1]).toBe(Number.POSITIVE_INFINITY);
    expect(dDeadbeat.timeConstant[1]).toBe(0);
  });

  it('h2Norm, hinfNorm, and ltiNorm match SciPy/analytical oracles (continuous & discrete, SISO & MIMO)', () => {
    const G = tf([1], [1, 0.4, 1]);
    expect(h2Norm(G)).toBeCloseTo(ref.norms.h2ContSiso, 11);
    expect(ltiNorm(G, 2)).toBeCloseTo(ref.norms.h2ContSiso, 11);
    expect(G.norm(2)).toBeCloseTo(ref.norms.h2ContSiso, 11);

    const hi = hinfNorm(G);
    expect(hi.norm).toBeCloseTo(ref.norms.hinfContSiso, 8);
    expect(hi.frequency).toBeCloseTo(ref.norms.wpeakContSiso, 6);
    expect(ltiNorm(G, Number.POSITIVE_INFINITY)).toBeCloseTo(ref.norms.hinfContSiso, 8);
    expect(G.norm('Hinf')).toBeCloseTo(ref.norms.hinfContSiso, 8);

    // Continuous MIMO H2
    const Gm = ss(
      [
        [-1, 0.5],
        [-0.5, -2],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [1, 0.5],
        [0, 1],
      ],
      [
        [0, 0],
        [0, 0],
      ]
    );
    expect(h2Norm(Gm)).toBeCloseTo(ref.norms.h2ContMimo, 11);

    // Continuous proper (D != 0): H2 = Infinity, Hinf = finite!
    const Gprop = tf([1, 2], [1, 1]); // 1 + 1/(s+1): peak = 2 at w = 0
    expect(h2Norm(Gprop)).toBe(Number.POSITIVE_INFINITY);
    const hiProp = hinfNorm(Gprop);
    expect(hiProp.norm).toBeCloseTo(2, 8);

    // Unstable system: both H2 and Hinf = Infinity
    const Gunstable = tf([1], [1, -1]);
    expect(h2Norm(Gunstable)).toBe(Number.POSITIVE_INFINITY);
    expect(hinfNorm(Gunstable).norm).toBe(Number.POSITIVE_INFINITY);

    // Discrete H2 & Hinf (with and without D)
    const Gd = dlti([0.5], [1, -0.5], { dt: 0.1 });
    expect(h2Norm(Gd)).toBeCloseTo(ref.norms.h2DiscSiso, 11);
    const hiD = hinfNorm(Gd);
    expect(hiD.norm).toBeCloseTo(1, 8);
    expect(hiD.frequency).toBeCloseTo(0, 6);

    const GdFeed = ss([[0.5]], [[1]], [[0.5]], [[0.25]], 0.1);
    expect(h2Norm(GdFeed)).toBeCloseTo(ref.norms.h2DiscWithD, 11);
    expect(hinfNorm(GdFeed).norm).toBeCloseTo(1.25, 8);

    // Unstable discrete system
    expect(h2Norm(dlti([1], [1, -1.5], { dt: 0.1 }))).toBe(Number.POSITIVE_INFINITY);
    expect(hinfNorm(dlti([1], [1, -1.5], { dt: 0.1 })).norm).toBe(Number.POSITIVE_INFINITY);
  });
});
