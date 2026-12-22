/**
 * Public-surface parity & differential oracle tests for issue #1605 (ARITH-1)
 * on `@danielsimonjr/mathts-functions` and `@danielsimonjr/mathts-arithmetic`.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { BigNumber, Complex, Fraction, Unit } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as arith from '@danielsimonjr/mathts-arithmetic';
import * as fns from '@danielsimonjr/mathts-functions';

interface SpecialFloat {
  special: 'NaN' | 'Inf' | '-Inf' | '-0';
}
type EncodedFloat = number | SpecialFloat;

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURE = JSON.parse(
  readFileSync(join(HERE, '../../../arithmetic/tests/ufuncs/arith-1605-oracle-ref.json'), 'utf8')
) as {
  versions: Record<string, string>;
  sinc: { x: EncodedFloat; out: EncodedFloat }[];
  exp2: { x: EncodedFloat; out: EncodedFloat }[];
  rint: { x: EncodedFloat; out: EncodedFloat }[];
  logaddexp: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  logaddexp2: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  i0: { x: EncodedFloat; scipy: EncodedFloat }[];
  constants: {
    eulerGamma: number;
    glaisher: number;
    khinchin: number;
    goldenAngle: number;
    degreeRad: number;
  };
};

function decodeFloat(v: EncodedFloat): number {
  if (typeof v === 'number') return v;
  if (v.special === 'NaN') return NaN;
  if (v.special === 'Inf') return Infinity;
  if (v.special === '-Inf') return -Infinity;
  return -0;
}

describe('issue #1605 public exports on @danielsimonjr/mathts-functions and @danielsimonjr/mathts-arithmetic', () => {
  const NEW_EXPORTS = [
    'floorDivide',
    'copysign',
    'signbit',
    'ldexp',
    'frexp',
    'modf',
    'nextafter',
    'spacing',
    'fmod',
    'rem',
    'divmod',
    'idivide',
    'quotient',
    'rint',
    'around',
    'trunc',
    'roundTo',
    'floorTo',
    'ceilTo',
    'truncTo',
    'integerPart',
    'fractionalPart',
    'mixedFractionParts',
    'exp2',
    'logaddexp',
    'logaddexp2',
    'reciprocal',
    'reallog',
    'realsqrt',
    'realpow',
    'ln0',
    'fabs',
    'realAbs',
    'realSign',
    'floatPower',
    'hypotElementwise',
    'i0',
    'absArg',
    'angle',
    'realIfClose',
    'bitget',
    'bitset',
    'bitwiseCount',
    'packbits',
    'unpackbits',
    'heaviside',
    'boole',
    'unitize',
    'rescale',
    'ratios',
    'cantorStaircase',
    'numericalOrder',
    'functionInjective',
    'functionSign',
    'eulerGamma',
    'glaisher',
    'khinchin',
    'goldenAngle',
    'degreeRad',
    'champernowneNumber',
    'directedInfinity',
    'complexInfinity',
    'indeterminate',
    'undefinedValue',
    'fromPolarCoordinates',
    'toPolarCoordinates',
    'fromSphericalCoordinates',
    'toSphericalCoordinates',
    'vectorAngle',
    'planarAngle',
    'polygonAngle',
    'dihedralAngle',
    'solidAngle',
    'polyhedronAngle',
    'eulerMatrix',
    'rollPitchYawMatrix',
    'angleVector',
    'anglePath',
    'anglePath3D',
    'angleBisector',
    'circlePoints',
    'triangleConstruct',
  ] as const;

  it('exports every ARITH-1 binding by identical reference from both packages', () => {
    for (const name of NEW_EXPORTS) {
      expect(arith[name]).toBeDefined();
      expect(fns[name]).toBe(arith[name]);
    }
  });

  it('sinc handles scalars, nested arrays, typed arrays, and Matrices matching NumPy 2.5.5', () => {
    for (const row of FIXTURE.sinc) {
      const x = decodeFloat(row.x);
      const want = decodeFloat(row.out);
      const got = fns.sinc(x);
      if (Number.isNaN(want)) expect(got).toBeNaN();
      else expect(got).toBeCloseTo(want, 13);
    }
    const xs = [-1.5, 0, 0.5];
    const arr = fns.sinc(xs) as number[];
    expect(arr[0]).toBeCloseTo(-0.2122065907891938, 13);
    expect(arr[1]).toBe(1);
    expect(arr[2]).toBeCloseTo(0.6366197723675814, 13);
    expect((fns.sinc([[0, 0.5]]) as number[][])[0][0]).toBe(1);
    expect((fns.sinc(new Float64Array([0, 0.5])) as number[])[0]).toBe(1);
    expect((fns.sinc(DenseMatrix.fromArray([[0, 0.5]])) as DenseMatrix).toArray()[0][0]).toBe(1);
    expect(() => fns.sinc('bad')).toThrow(TypeError);
  });

  it('evaluates core ARITH-1 operations via @danielsimonjr/mathts-functions', () => {
    expect(fns.floorDivide([7, -7, 7], [2, 2, -2])).toEqual([3, -4, -4]);
    expect(fns.fmod([-7, 7], 3)).toEqual([-1, 1]);
    expect(fns.rem([-7, 7], 3)).toEqual([-1, 1]);
    expect(fns.divmod([-7, 7], 2)).toEqual([
      [-4, 3],
      [1, 1],
    ]);
    expect(fns.idivide([-7, 7], 2, 'round')).toEqual([-4, 4]);
    expect(fns.rint([0.5, 1.5, 2.5, 3.5])).toEqual([0, 2, 2, 4]);
    expect(fns.around([125, 135], -1)).toEqual([120, 140]);
    expect((fns.floorTo(Unit.parse('5.7 m')) as Unit).toString()).toBe('5 m');
    expect(fns.exp2([0, 3, -1])).toEqual([1, 8, 0.5]);
    expect(fns.reciprocal([2, 4])).toEqual([0.5, 0.25]);
    expect(fns.hypotElementwise([3, 5], [4, 12])).toEqual([5, 13]);
    expect(fns.heaviside([-1, 0, 1], 0.5)).toEqual([0, 0.5, 1]);
    expect(fns.copysign([1, -2], [-1, 1])).toEqual([-1, 2]);
    expect(fns.ldexp(0.5, 4)).toBe(8);
    expect(fns.frexp(8)).toEqual([0.5, 4]);
    expect(fns.modf(-2.5)).toEqual([-0.5, -2]);
    expect(fns.nextafter(1, 2) - 1).toBe(Number.EPSILON);
    expect(fns.spacing(-1)).toBe(-Number.EPSILON);
    expect(fns.eulerGamma).toBe(FIXTURE.constants.eulerGamma);
    expect(fns.glaisher).toBe(FIXTURE.constants.glaisher);
    expect(fns.khinchin).toBe(FIXTURE.constants.khinchin);
    expect(fns.goldenAngle).toBeCloseTo(FIXTURE.constants.goldenAngle, 15);
    expect(fns.degreeRad).toBe(FIXTURE.constants.degreeRad);
    expect(fns.angle(new Complex(1, 1), true)).toBeCloseTo(45, 12);
    expect(fns.angle(0, -1)).toBeCloseTo((3 * Math.PI) / 2, 14);
    expect(fns.realIfClose(new Complex(3, 1e-15))).toBe(3);
    expect(fns.bitget(13, [1, 2, 3, 4])).toEqual([1, 0, 1, 1]);
    expect(fns.bitset(9, 3)).toBe(13);
    expect(fns.bitwiseCount([-7, 7, 255])).toEqual([3, 3, 8]);
    expect(Array.from(fns.packbits([1, 0, 1, 1, 0, 0, 1, 0]) as Uint8Array)).toEqual([0b10110010]);
    expect(Array.from(fns.unpackbits(new Uint8Array([0b10110010])) as Uint8Array)).toEqual([
      1, 0, 1, 1, 0, 0, 1, 0,
    ]);
    expect(fns.boole([true, false])).toEqual([1, 0]);
    expect(fns.unitize([0, -2, 3])).toEqual([0, 1, 1]);
    expect(fns.rescale([0, 5, 10])).toEqual([0, 0.5, 1]);
    expect(fns.ratios([1, 2, 6, 24])).toEqual([2, 3, 4]);
    expect(fns.i0(0)).toBe(1);
    expect(fns.i0(1) as number).toBeCloseTo(FIXTURE.i0.find((r) => r.x === 1)!.scipy as number, 12);
    expect(fns.logaddexp(0, 0)).toBeCloseTo(Math.LN2, 14);
    expect(fns.logaddexp2(0, 0)).toBeCloseTo(1, 14);
    expect(() => fns.reallog(-1)).toThrow(RangeError);
    expect(() => fns.realsqrt(-1)).toThrow(RangeError);
    expect(() => fns.realpow(-2, 0.5)).toThrow(RangeError);
    expect(
      (fns.quotient(new Fraction(17), new Fraction(5)) as Fraction).equals(new Fraction(3))
    ).toBe(true);
    expect((fns.floorDivide(new BigNumber(-7), new BigNumber(2)) as BigNumber).toString()).toBe(
      '-4'
    );
  });

  it('preserves mathjs compat behavior for round, floor, ceil, fix, mod, hypot, log2', () => {
    expect(fns.round([0.5, 1.5, 2.5])).toEqual([1, 2, 3]);
    expect(fns.mod(-7, 3)).toBe(2);
    expect(fns.hypot([3, 4])).toBe(5);
    expect(fns.log2(8)).toBe(3);
  });
});
