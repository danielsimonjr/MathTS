import { describe, it, expect } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGain,
  ZerosPolesGainModel,
  abcdNormalize,
  abcd_normalize,
  dlti,
  isLtiModel,
  lti,
  ss,
  ss2zpk,
  tf,
  zpk,
  zpk2ss,
} from '../../../src/index.js';
import ref from './control-1665-ref.json' with { type: 'json' };

function expectMatrixClose(actual: number[][], expected: number[][], digits = 10): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i].length).toBe(expected[i].length);
    for (let j = 0; j < expected[i].length; j++) {
      expect(actual[i][j]).toBeCloseTo(expected[i][j], digits);
    }
  }
}

function expectComplexSortedClose(
  actual: readonly { re: number; im: number }[],
  expected: readonly { re: number; im: number }[],
  digits = 9
): void {
  expect(actual.length).toBe(expected.length);
  const sortC = (arr: readonly { re: number; im: number }[]) =>
    arr.slice().sort((a, b) => (Math.abs(a.re - b.re) > 1e-8 ? a.re - b.re : a.im - b.im));
  const aS = sortC(actual);
  const eS = sortC(expected);
  for (let i = 0; i < eS.length; i++) {
    expect(aS[i].re).toBeCloseTo(eS[i].re, digits);
    expect(aS[i].im).toBeCloseTo(eS[i].im, digits);
  }
}

describe('control conversions: abcdNormalize, ss2zpk, zpk2ss (SciPy 1.18.1 oracle)', () => {
  it('abcdNormalize / abcd_normalize fills omitted D and matches SciPy', () => {
    expect(abcd_normalize).toBe(abcdNormalize);
    const res = abcdNormalize(
      [
        [-1, 0.5],
        [0, -2],
      ],
      [[1], [0]],
      [[0, 1]],
      null
    );
    expectMatrixClose(res.A, ref.conversions.abcdNormalize.A, 12);
    expectMatrixClose(res.B, ref.conversions.abcdNormalize.B, 12);
    expectMatrixClose(res.C, ref.conversions.abcdNormalize.C, 12);
    expectMatrixClose(res.D, ref.conversions.abcdNormalize.D, 12);
  });

  it('abcdNormalize handles scalars, 1D arrays, DenseMatrix, Float64Array, and static gains', () => {
    const scalar = abcdNormalize(-1, 2, 3, 4);
    expect(scalar).toEqual({ A: [[-1]], B: [[2]], C: [[3]], D: [[4]] });

    const from1D = abcdNormalize([-2], new Float64Array([1]), [1], null);
    expect(from1D).toEqual({ A: [[-2]], B: [[1]], C: [[1]], D: [[0]] });

    const fromDm = abcdNormalize(
      DenseMatrix.fromArray([
        [-1, 0],
        [0, -2],
      ]),
      DenseMatrix.fromArray([[1], [1]]),
      DenseMatrix.fromArray([[1, 0]]),
      undefined
    );
    expect(fromDm.D).toEqual([[0]]);

    const staticGain = abcdNormalize([], [], [], [[5]]);
    expect(staticGain).toEqual({ A: [], B: [], C: [[]], D: [[5]] });
  });

  it('abcdNormalize rejects under-determined, mismatched, non-finite, and wrong-type inputs', () => {
    expect(() => abcdNormalize(null, null, null, [[5]])).toThrow(RangeError);
    expect(() => abcdNormalize([[-1]], null, [[1]], null)).toThrow(RangeError);
    expect(() => abcdNormalize([[-1]], [[1]], null, null)).toThrow(RangeError);
    expect(() => abcdNormalize([[1, 2]], [[1]], [[1, 0]], [[0]])).toThrow(RangeError);
    expect(() => abcdNormalize([[1]], [[1], [2]], [[1]], [[0]])).toThrow(RangeError);
    expect(() => abcdNormalize([[1]], [[1]], [[1, 2]], [[0]])).toThrow(RangeError);
    expect(() => abcdNormalize([[1]], [[1]], [[1]], [[1, 2]])).toThrow(RangeError);
    expect(() => abcdNormalize([[Number.NaN]], [[1]], [[1]], [[0]])).toThrow(RangeError);
    expect(() => abcdNormalize([[Number.POSITIVE_INFINITY]], [[1]], [[1]], [[0]])).toThrow(
      RangeError
    );
    expect(() => Reflect.apply(abcdNormalize, undefined, ['bad', 1, 1, 0])).toThrow(TypeError);
  });

  it('ss2zpk matches SciPy 1.18.1 for SISO, proper (D != 0), and multi-input channels', () => {
    const r1 = ss2zpk(
      [
        [-3, -2],
        [1, 0],
      ],
      [[1], [0]],
      [[0, 1]],
      [[0]]
    );
    expectComplexSortedClose(r1.z, ref.conversions.ss2zpkSiso.z, 10);
    expectComplexSortedClose(r1.p, ref.conversions.ss2zpkSiso.p, 10);
    expect(r1.k).toBeCloseTo(ref.conversions.ss2zpkSiso.k, 10);

    const r2 = ss2zpk([[-1]], [[1]], [[1]], [[2]]);
    expectComplexSortedClose(r2.z, ref.conversions.ss2zpkProper.z, 10);
    expectComplexSortedClose(r2.p, ref.conversions.ss2zpkProper.p, 10);
    expect(r2.k).toBeCloseTo(ref.conversions.ss2zpkProper.k, 10);

    const A = [
      [-1, 0],
      [0, -3],
    ];
    const B = [
      [1, 0],
      [0, 2],
    ];
    const C = [[1, 1]];
    const D = [[0, 0.5]];
    const m0 = ss2zpk(A, B, C, D, 0);
    expectComplexSortedClose(m0.z, ref.conversions.ss2zpkInput0.z, 10);
    expectComplexSortedClose(m0.p, ref.conversions.ss2zpkInput0.p, 10);
    expect(m0.k).toBeCloseTo(ref.conversions.ss2zpkInput0.k, 10);

    const m1 = ss2zpk(A, B, C, D, 1);
    expectComplexSortedClose(m1.z, ref.conversions.ss2zpkInput1.z, 10);
    expectComplexSortedClose(m1.p, ref.conversions.ss2zpkInput1.p, 10);
    expect(m1.k).toBeCloseTo(ref.conversions.ss2zpkInput1.k, 10);

    // Zero-gain system and static gain
    const zeroSys = ss2zpk([[-1]], [[0]], [[1]], [[0]]);
    expect(zeroSys.z).toEqual([]);
    expect(zeroSys.k).toBe(0);

    // Error handling: multi-output or out-of-range input index
    expect(() => ss2zpk([[-1]], [[1]], [[1], [2]], [[0], [0]])).toThrow(RangeError);
    expect(() => ss2zpk([[-1]], [[1]], [[1]], [[0]], 2)).toThrow(RangeError);
  });

  it('zpk2ss matches SciPy 1.18.1 for real, complex-conjugate, and static systems', () => {
    const r1 = zpk2ss([-1], [-2, -3], 4);
    expectMatrixClose(r1.A, ref.conversions.zpk2ssReal.A, 12);
    expectMatrixClose(r1.B, ref.conversions.zpk2ssReal.B, 12);
    expectMatrixClose(r1.C, ref.conversions.zpk2ssReal.C, 12);
    expectMatrixClose(r1.D, ref.conversions.zpk2ssReal.D, 12);

    const r2 = zpk2ss([-0.5], [new Complex(-1, 2), new Complex(-1, -2)], 3);
    expectMatrixClose(r2.A, ref.conversions.zpk2ssComplex.A, 10);
    expectMatrixClose(r2.B, ref.conversions.zpk2ssComplex.B, 10);
    expectMatrixClose(r2.C, ref.conversions.zpk2ssComplex.C, 10);
    expectMatrixClose(r2.D, ref.conversions.zpk2ssComplex.D, 10);

    const stat = zpk2ss([], [], 7);
    expect(stat).toEqual({ A: [], B: [], C: [], D: [[7]] });

    // Improper and unpaired complex roots throw
    expect(() => zpk2ss([-1, -2], [-3], 1)).toThrow(RangeError);
    expect(() => zpk2ss([], [{ re: -1, im: 2 }], 1)).toThrow(RangeError);
    expect(() => zpk2ss([], [-1], Number.NaN)).toThrow(RangeError);
    expect(() => Reflect.apply(zpk2ss, undefined, ['bad', [-1], 1])).toThrow(TypeError);
  });
});

describe('LTI/DLTI models & factories: tf, ss, zpk, lti, dlti', () => {
  it('tf creates SISO and MIMO models with normalized denominators, metadata, and conversions', () => {
    const G = tf([2, 4], [2, 6, 4], { name: 'plant', inputName: ['u'], outputName: ['y'] });
    expect(G).toBeInstanceOf(TransferFunctionModel);
    expect(isLtiModel(G)).toBe(true);
    expect(isLtiModel({})).toBe(false);
    expect(G.num).toEqual([1, 2]);
    expect(G.den).toEqual([1, 3, 2]);
    expect(G.dt).toBe(0);
    expect(G.Ts).toBe(0);
    expect(G.isContinuous).toBe(true);
    expect(G.isDiscrete).toBe(false);
    expect(G.isSiso).toBe(true);
    expect(G.isProper).toBe(true);
    expect(G.isStrictlyProper).toBe(true);
    expect(G.name).toBe('plant');
    expect(G.toString()).toContain('TransferFunction(');

    // Static gain shorthand
    const kSys = tf(5, 0.2);
    expect(kSys.num).toEqual([5]);
    expect(kSys.den).toEqual([1]);
    expect(kSys.dt).toBe(0.2);
    expect(kSys.isStrictlyProper).toBe(false);

    // MIMO transfer function matrix (2x2)
    const Gmimo = tf(
      [
        [[1], [2]],
        [[0], [3]],
      ],
      [
        [
          [1, 1],
          [1, 2],
        ],
        [[1], [1, 3]],
      ],
      {
        inputName: ['u1', 'u2'],
        outputName: ['y1', 'y2'],
        inputDelay: [0.1, 0],
        outputDelay: [0, 0.2],
      }
    );
    expect(Gmimo.outputs).toBe(2);
    expect(Gmimo.inputs).toBe(2);
    expect(Gmimo.isSiso).toBe(false);
    expect(Gmimo.entry(0, 1).num).toEqual([2]);
    expect(Gmimo.entry(0, 1).den).toEqual([1, 2]);
    const ssMimo = Gmimo.toSs();
    expect(ssMimo.outputs).toBe(2);
    expect(ssMimo.inputs).toBe(2);
    const ev = ssMimo.evalfr({ re: 0, im: 1 }) as { re: number; im: number }[][];
    const evTf = Gmimo.evalfr({ re: 0, im: 1 }) as { re: number; im: number }[][];
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        expect(ev[i][j].re).toBeCloseTo(evTf[i][j].re, 10);
        expect(ev[i][j].im).toBeCloseTo(evTf[i][j].im, 10);
      }
    }

    // Round-trip tf -> ss -> tf and tf -> zpk -> tf
    const rtTf = G.toSs().toTf();
    expect(rtTf.num.length).toBe(2);
    expect(rtTf.num[0]).toBeCloseTo(1, 10);
    expect(rtTf.num[1]).toBeCloseTo(2, 10);
    const rtZpk = G.toZpk().toTf();
    expect(rtZpk.num[0]).toBeCloseTo(1, 10);
    expect(rtZpk.den[1]).toBeCloseTo(3, 10);
  });

  it('ss creates StateSpaceModel, preserves metadata, and discretizes matching SciPy cont2discrete', () => {
    const sys = ss(
      [
        [-1, 1],
        [0, -2],
      ],
      [[0], [1]],
      [[1, 0]],
      [[0]],
      { stateName: ['x1', 'x2'], inputName: ['u'], outputName: ['y'] }
    );
    expect(sys).toBeInstanceOf(StateSpaceModel);
    expect(sys.states).toBe(2);
    expect(sys.inputs).toBe(1);
    expect(sys.outputs).toBe(1);
    expect(sys.isProper).toBe(true);
    expect(sys.isStrictlyProper).toBe(true);
    expect(sys.toString()).toContain('StateSpaceModel(');

    const zoh = sys.toDiscrete(0.1, 'zoh');
    expect(zoh.dt).toBe(0.1);
    expectMatrixClose(zoh.A, ref.conversions.cont2discreteZoh.A, 12);
    expectMatrixClose(zoh.B, ref.conversions.cont2discreteZoh.B, 12);
    expectMatrixClose(zoh.C, ref.conversions.cont2discreteZoh.C, 12);
    expectMatrixClose(zoh.D, ref.conversions.cont2discreteZoh.D, 12);

    const bil = sys.toDiscrete(0.1, 'bilinear');
    expectMatrixClose(bil.A, ref.conversions.cont2discreteBilinear.A, 12);
    expectMatrixClose(bil.B, ref.conversions.cont2discreteBilinear.B, 12);
    expectMatrixClose(bil.C, ref.conversions.cont2discreteBilinear.C, 12);
    expectMatrixClose(bil.D, ref.conversions.cont2discreteBilinear.D, 12);

    const euler = sys.toDiscrete(0.01, 'euler');
    expect(euler.A[0][0]).toBeCloseTo(0.99, 12);

    // Static gain ss(D)
    const gainSs = ss(3, 0.5);
    expect(gainSs.states).toBe(0);
    expect(gainSs.D).toEqual([[3]]);
    expect(gainSs.dt).toBe(0.5);

    // Record conversion ss({ A, B, C, D })
    const fromRec = ss({ A: [[-2]], B: [[1]], C: [[1]], D: [[0]] });
    expect(fromRec.A).toEqual([[-2]]);
  });

  it('zpk and ZerosPolesGain alias support arithmetic, conversions, and discretization', () => {
    expect(ZerosPolesGain).toBe(ZerosPolesGainModel);
    const G = zpk([-1], [-2, -3], 4);
    expect(G).toBeInstanceOf(ZerosPolesGainModel);
    expect(G.z.length).toBe(1);
    expect(G.p.length).toBe(2);
    expect(G.k).toBe(4);
    expect(G.dcgain()).toBeCloseTo(4 / 6, 12);
    expect(G.negate().k).toBe(-4);
    expect(G.scale(2).k).toBe(8);
    expect(G.toString()).toContain('ZerosPolesGainModel(');

    const G2 = zpk([-4], [-5], 2);
    const ser = G.series(G2);
    expect(ser).toBeInstanceOf(ZerosPolesGainModel);
    expect((ser as ZerosPolesGainModel).k).toBe(8);
    expect((ser as ZerosPolesGainModel).p.length).toBe(3);

    const Gd = G.toDiscrete(0.1, 'zoh');
    expect(Gd.dt).toBe(0.1);
    expect(Gd.dcgain()).toBeCloseTo(G.dcgain(), 10);
  });

  it('lti and dlti dispatch cleanly across 2-, 3-, and 4-argument SciPy forms', () => {
    const cTf = lti([1], [1, 2]);
    expect(cTf).toBeInstanceOf(TransferFunctionModel);
    expect(cTf.dt).toBe(0);

    const cZpk = lti([-1], [-2, -3], 5);
    expect(cZpk).toBeInstanceOf(ZerosPolesGainModel);
    expect(cZpk.dt).toBe(0);

    const cSs = lti([[-1]], [[1]], [[1]], [[0]]);
    expect(cSs).toBeInstanceOf(StateSpaceModel);
    expect(cSs.dt).toBe(0);

    const dTf = dlti([0.5], [1, -0.5]);
    expect(dTf).toBeInstanceOf(TransferFunctionModel);
    expect(dTf.dt).toBe(1);

    const dTf2 = dlti([0.5], [1, -0.5], { dt: 0.1 });
    expect(dTf2.dt).toBe(0.1);

    const dZpk = dlti([-0.2], [0.5], 2, 0.25);
    expect(dZpk).toBeInstanceOf(ZerosPolesGainModel);
    expect(dZpk.dt).toBe(0.25);

    const dSs = dlti([[0.5]], [[1]], [[1]], [[0]], 0.05);
    expect(dSs).toBeInstanceOf(StateSpaceModel);
    expect(dSs.dt).toBe(0.05);

    // Reject mismatches
    expect(() => lti(dTf2)).toThrow(RangeError);
    expect(() => dlti(cTf)).toThrow(RangeError);
    expect(() => dlti([0.5], [1, -0.5], { dt: -1 })).toThrow(RangeError);
    expect(() => tf([1], [0])).toThrow(RangeError);
    expect(() => tf([], [1, 1])).toThrow(RangeError);
    expect(() => tf([Number.NaN], [1, 1])).toThrow(RangeError);
    expect(() => tf(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('model arithmetic (add, sub, mul, negate, scale) satisfies rational identities', () => {
    const G1 = tf([1], [1, 1]);
    const G2 = tf([2], [1, 2]);
    const sum = G1.add(G2);
    // 1/(s+1) + 2/(s+2) = (3s + 4) / (s^2 + 3s + 2)
    expect(sum.num[0]).toBeCloseTo(3, 12);
    expect(sum.num[1]).toBeCloseTo(4, 12);
    expect(sum.den[1]).toBeCloseTo(3, 12);
    expect(sum.den[2]).toBeCloseTo(2, 12);

    const diff = G1.sub(G2);
    // 1/(s+1) - 2/(s+2) = (-s) / (s^2 + 3s + 2)
    expect(diff.num[0]).toBeCloseTo(-1, 12);
    expect(diff.num[1]).toBeCloseTo(0, 12);

    const prod = G1.mul(G2);
    expect(prod.num).toEqual([2]);
    expect(prod.den).toEqual([1, 3, 2]);

    const s1 = G1.toSs();
    const s2 = G2.toSs();
    const sSum = s1.add(s2);
    expect(sSum.dcgain()).toBeCloseTo(2, 12);
    expect(s1.sub(1).dcgain()).toBeCloseTo(0, 12);
    expect(s1.mul(3).dcgain()).toBeCloseTo(3, 12);
  });

  it('exercises all model methods across TransferFunctionModel, StateSpaceModel, and ZerosPolesGainModel', () => {
    const Gtf = tf([1], [1, 3, 2], {
      dt: 0,
      inputDelay: [0.1],
      outputDelay: [0.2],
      ioDelay: [[0.05]],
    });
    const Gss = Gtf.toSs();
    const Gzpk = Gtf.toZpk();
    // A delay inside a loop or next to an undelayed branch has no LTI form (it used to be
    // dropped); the interconnections below use the delay-free plant.
    const Hss = ss(Gss.A, Gss.B, Gss.C, Gss.D);
    const Htf = tf([1], [1, 3, 2]);
    const Hzpk = Htf.toZpk();
    for (const G of [Gtf, Gss, Gzpk]) {
      expect(() => G.parallel(1)).toThrow(RangeError);
      expect(() => G.feedback()).toThrow(RangeError);
    }

    // Common methods on TF
    expect(Gtf.toTf().den).toEqual(Gtf.den);
    expect(Gtf.poles().length).toBe(2);
    expect(Gtf.zeros().length).toBe(0);
    expect(Gtf.damp().wn.length).toBe(2);
    expect(Gtf.norm(2)).toBeGreaterThan(0);
    expect(Gtf.freqresp([1, 2]).H.length).toBe(2);
    expect(Gtf.bode([1, 2]).mag.length).toBe(2);
    expect(Gtf.step({ n: 10 }).t.length).toBe(10);
    expect(Gtf.impulse({ n: 10 }).t.length).toBe(10);
    expect(Gtf.lsim([1, 1, 1], [0, 1, 2]).t.length).toBe(3);
    expect(Gtf.toDiscrete(0.1).isDiscrete).toBe(true);
    expect(Gtf.negate().dcgain()).toBeCloseTo(-0.5, 12);
    expect(Htf.parallel(1).dcgain()).toBeCloseTo(1.5, 12);
    expect(Htf.feedback().dcgain()).toBeCloseTo(1 / 3, 12);
    expect(Htf.feedback(2, -1).dcgain()).toBeCloseTo(0.25, 12);
    expect(Gtf.series(2).dcgain()).toBeCloseTo(1, 12);

    // Common methods on SS
    expect(Gss.toSs().states).toBe(2);
    expect(Gss.ctrb().length).toBe(2);
    expect(Gss.obsv().length).toBe(2);
    expect(Gss.damp().wn.length).toBe(2);
    expect(Gss.norm(2)).toBeCloseTo(Gtf.norm(2), 10);
    expect(Gss.freqresp([1, 2]).H.length).toBe(2);
    expect(Gss.bode([1, 2]).mag.length).toBe(2);
    expect(Gss.step({ n: 10 }).t.length).toBe(10);
    expect(Gss.impulse({ n: 10 }).t.length).toBe(10);
    expect(Gss.initial([1, 0], { n: 10 }).t.length).toBe(10);
    expect(Gss.lsim([1, 1, 1], [0, 1, 2]).t.length).toBe(3);
    expect(Gss.negate().dcgain()).toBeCloseTo(-0.5, 12);
    expect(Gss.scale(2).dcgain()).toBeCloseTo(1, 12);
    expect(Hss.parallel(1).dcgain()).toBeCloseTo(1.5, 12);
    expect(Gss.series(2).dcgain()).toBeCloseTo(1, 12);
    expect(Hss.feedback().dcgain()).toBeCloseTo(1 / 3, 12);
    expect(Hss.feedback(2, -1).dcgain()).toBeCloseTo(0.25, 12);
    expect(Hss.feedback(tf(2)).dcgain()).toBeCloseTo(0.25, 12);

    // Common methods on ZPK
    expect(Gzpk.toZpk().k).toBeCloseTo(1, 12);
    expect(Gzpk.Ts).toBe(0);
    expect(Gzpk.isSiso).toBe(true);
    expect(Gzpk.isContinuous).toBe(true);
    expect(Gzpk.isDiscrete).toBe(false);
    expect(Gzpk.isProper).toBe(true);
    expect(Gzpk.isStrictlyProper).toBe(true);
    expect(Gzpk.poles().length).toBe(2);
    expect(Gzpk.zeros().length).toBe(0);
    expect(Gzpk.damp().wn.length).toBe(2);
    expect(Gzpk.norm(2)).toBeCloseTo(Gtf.norm(2), 10);
    expect(Gzpk.evalfr({ re: 0, im: 0 }).re).toBeCloseTo(0.5, 12);
    expect(Hzpk.add(1).dcgain()).toBeCloseTo(1.5, 12);
    expect(Hzpk.sub(1).dcgain()).toBeCloseTo(-0.5, 12);
    expect(Gzpk.mul(2).dcgain()).toBeCloseTo(1, 12);
    expect(Gzpk.mul(Gzpk).dcgain()).toBeCloseTo(0.25, 12);
    expect(Gzpk.parallel(Gtf).dcgain()).toBeCloseTo(1, 12);
    expect(Hzpk.feedback().dcgain()).toBeCloseTo(1 / 3, 12);
    expect(Gzpk.freqresp([1, 2]).H.length).toBe(2);
    expect(Gzpk.bode([1, 2]).mag.length).toBe(2);
    expect(Gzpk.step({ n: 10 }).t.length).toBe(10);
    expect(Gzpk.impulse({ n: 10 }).t.length).toBe(10);
    expect(Gzpk.lsim([1, 1, 1], [0, 1, 2]).t.length).toBe(3);

    // Discrete model methods on TF, SS, ZPK
    const Dtf = dlti([0.5], [1, -0.5], { dt: 0.1 }) as TransferFunctionModel;
    const Dss = Dtf.toSs();
    const Dzpk = Dtf.toZpk();
    expect(Dtf.freqresp([0.1, 0.5]).H.length).toBe(2);
    expect(Dtf.bode([1, 5]).mag.length).toBe(2);
    expect(Dtf.step({ n: 5 }).t.length).toBe(5);
    expect(Dtf.impulse({ n: 5 }).t.length).toBe(5);
    expect(Dtf.lsim([1, 1, 1]).t.length).toBe(3);
    expect(Dss.freqresp([0.1, 0.5]).H.length).toBe(2);
    expect(Dss.bode([1, 5]).mag.length).toBe(2);
    expect(Dss.step({ n: 5 }).t.length).toBe(5);
    expect(Dss.impulse({ n: 5 }).t.length).toBe(5);
    expect(Dss.lsim([1, 1, 1]).t.length).toBe(3);
    expect(Dzpk.freqresp([0.1, 0.5]).H.length).toBe(2);
    expect(Dzpk.bode([1, 5]).mag.length).toBe(2);
    expect(Dzpk.step({ n: 5 }).t.length).toBe(5);
    expect(Dzpk.impulse({ n: 5 }).t.length).toBe(5);
    expect(Dzpk.lsim([1, 1, 1]).t.length).toBe(3);
    expect(Dzpk.dcgain()).toBeCloseTo(1, 12);

    // ZPK pole at origin -> infinite DC gain, zero at origin -> 0 DC gain, cancelling -> finite
    expect(zpk([], [0, -1], 2).dcgain()).toBe(Number.POSITIVE_INFINITY);
    expect(zpk([0], [-1, -2], 2).dcgain()).toBe(0);
    expect(zpk([0], [0, -2], 4).dcgain()).toBeCloseTo(2, 12);

    // Conversions via factory functions tf(sys), ss(sys), zpk(sys), lti(sys), dlti(sys)
    expect(tf(Gss).den).toEqual(Gtf.den);
    expect(tf({ A: [[-1]], B: [[1]], C: [[1]], D: [[0]] }).den).toEqual([1, 1]);
    expect(ss(Gtf).states).toBe(2);
    expect(zpk(Gtf).p.length).toBe(2);
    expect(zpk({ A: [[-1]], B: [[1]], C: [[1]], D: [[0]] }).p[0].re).toBeCloseTo(-1, 12);
    expect(lti(Gtf).dt).toBe(0);
    expect(lti(Gss).dt).toBe(0);
    expect(lti(Gzpk).dt).toBe(0);
    expect(dlti(Dtf).dt).toBe(0.1);
    expect(dlti(Dss).dt).toBe(0.1);
    expect(dlti(Dzpk).dt).toBe(0.1);
    expect(dlti({ A: [[0.5]], B: [[1]], C: [[1]], D: [[0]] }, 0.2).dt).toBe(0.2);

    // Metadata & validation errors
    expect(() => tf([1], [1, 1], { inputName: ['a', 'b'] })).toThrow(RangeError);
    expect(() => tf([1], [1, 1], { outputName: ['a', 'b'] })).toThrow(RangeError);
    expect(() => tf([1], [1, 1], { inputDelay: [-1] })).toThrow(RangeError);
    expect(() => tf([1], [1, 1], { outputDelay: [-1] })).toThrow(RangeError);
    expect(() => tf([1], [1, 1], { ioDelay: [[-1]] })).toThrow(RangeError);
    expect(() => Dtf.toDiscrete(0.1)).toThrow(RangeError);
    expect(() => Dss.toDiscrete(0.1)).toThrow(RangeError);
    expect(() => Dzpk.toDiscrete(0.1)).toThrow(RangeError);
    expect(() => Gtf.entry(5, 0)).toThrow(RangeError);
  });
});
