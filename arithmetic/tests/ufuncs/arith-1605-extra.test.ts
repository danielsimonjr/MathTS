/**
 * Differential oracle & full-branch coverage tests for issue #1605 (ARITH-1):
 * bits/predicates/scaling/sequences, constants/symbolic quantities, and coordinates/angles/rotations/triangles.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { denseOfSize } from '@danielsimonjr/mathts-matrix/internal';
import {
  bitget,
  bitset,
  bitwiseCount,
  packbits,
  unpackbits,
  heaviside,
  boole,
  unitize,
  rescale,
  ratios,
  cantorStaircase,
  numericalOrder,
  functionInjective,
  functionSign,
  eulerGamma,
  glaisher,
  khinchin,
  goldenAngle,
  degreeRad,
  champernowneNumber,
  directedInfinity,
  complexInfinity,
  indeterminate,
  undefinedValue,
  fromPolarCoordinates,
  toPolarCoordinates,
  fromSphericalCoordinates,
  toSphericalCoordinates,
  vectorAngle,
  planarAngle,
  polygonAngle,
  dihedralAngle,
  solidAngle,
  polyhedronAngle,
  eulerMatrix,
  rollPitchYawMatrix,
  angleVector,
  anglePath,
  anglePath3D,
  angleBisector,
  circlePoints,
  triangleConstruct,
  type PolyhedronEdgeAngle,
  type GeometricCircle,
  type GeometricRay,
  type TriangleConstructType,
} from '../../src/index.js';

interface SpecialFloat {
  special: 'NaN' | 'Inf' | '-Inf' | '-0';
}
type EncodedFloat = number | SpecialFloat;

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURE = JSON.parse(readFileSync(join(HERE, 'arith-1605-oracle-ref.json'), 'utf8')) as {
  constants: {
    eulerGamma: number;
    eulerGammaMp: number;
    glaisher: number;
    khinchin: number;
    goldenAngle: number;
    degreeRad: number;
    champernowne: Record<string, number>;
  };
  bitwiseCount: { x: number; out: number }[];
  packbits: {
    big1d: number[];
    little1d: number[];
    axis0: number[][];
    axis1: number[][];
    axis1Little: number[][];
  };
  unpackbits: {
    big: number[];
    little: number[];
    count5: number[];
    count20: number[];
    countNeg3: number[];
    axis1: number[][];
    axis0Count10: number[][];
  };
  heaviside: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  cantorStaircase: { x: number; out: number }[];
  rotations: {
    angles: [number, number, number];
    eulerZYZ: number[][];
    eulerZYX: number[][];
    rpy123: number[][];
  };
  triangle: {
    vertices: [[number, number], [number, number], [number, number]];
    centroid: [number, number];
    circumcenter: [number, number];
    circumradius: number;
    incenter: [number, number];
    inradius: number;
    orthocenter: [number, number];
    ninePointCenter: [number, number];
    ninePointRadius: number;
  };
  polyhedra: {
    tetraDihedral: number;
    tetraVertexSolid: number;
    cubeDihedral: number;
    cubeVertexSolid: number;
  };
};

function decodeFloat(v: EncodedFloat): number {
  if (typeof v === 'number') return v;
  if (v.special === 'NaN') return NaN;
  if (v.special === 'Inf') return Infinity;
  if (v.special === '-Inf') return -Infinity;
  return -0;
}

describe('bits, packing, predicates, scaling, sequences, and function analysis', () => {
  it('bitget and bitset match MATLAB 1-based bit semantics and broadcasting', () => {
    expect(bitget(13, 1)).toBe(1);
    expect(bitget(13, 2)).toBe(0);
    expect(bitget(13, 3)).toBe(1);
    expect(bitget(13, 4)).toBe(1);
    expect(bitget(13, [1, 2, 3, 4])).toEqual([1, 0, 1, 1]);
    expect(bitget([13, 6], 2)).toEqual([0, 1]);
    expect(bitget(13n, 3n)).toBe(1n);
    expect(bitget(13n, 2)).toBe(0n);
    expect(() => bitget(1.5, 1)).toThrow(Error);
    expect(() => bitget(13, 0)).toThrow(RangeError);
    expect(() => bitget(13, 54)).toThrow(RangeError);
    expect(() => bitget(13n, 0n)).toThrow(RangeError);

    expect(bitset(9, 3)).toBe(13);
    expect(bitset(13, 3, 0)).toBe(9);
    expect(bitset(9, 3, true)).toBe(13);
    expect(bitset(13, 3, false)).toBe(9);
    expect(bitset(9n, 3n)).toBe(13n);
    expect(bitset(13n, 3n, 0)).toBe(9n);
    expect(bitset(9n, 3)).toBe(13n);
    expect(bitset(13n, 3, 0)).toBe(9n);
    expect(bitset([9, 8], [3, 1])).toEqual([13, 9]);
    expect(bitset([13, 9], [3, 1], 0)).toEqual([9, 8]);
    expect(bitset([9, 8], 3)).toEqual([13, 12]);
    expect(bitset([13, 12], 3, 0)).toEqual([9, 8]);
    expect(bitset(9, [2, 3])).toEqual([11, 13]);
    expect(bitset(15, [1, 2], 0)).toEqual([14, 13]);
    expect(() => bitset(9, 3, 2)).toThrow(RangeError);
    expect(() => bitset(9n, 0n)).toThrow(RangeError);
  });

  it('bitwiseCount matches NumPy 2.5.5 popcount of |x|', () => {
    for (const row of FIXTURE.bitwiseCount) {
      expect(bitwiseCount(row.x)).toBe(row.out);
    }
    expect(bitwiseCount(-255n)).toBe(8);
    expect(bitwiseCount(0n)).toBe(0);
    expect(Array.from(bitwiseCount(new Int32Array([-7, 0, 15])) as Uint8Array)).toEqual([3, 0, 4]);
    expect(Array.from(bitwiseCount(new Uint32Array([7, 255])) as Uint8Array)).toEqual([3, 8]);
    expect(Array.from(bitwiseCount(new Uint8Array([0, 3, 255])) as Uint8Array)).toEqual([0, 2, 8]);
    expect(
      bitwiseCount([
        [7, -7],
        [0, 15],
      ])
    ).toEqual([
      [3, 3],
      [0, 4],
    ]);
    expect((bitwiseCount(DenseMatrix.fromArray([[7, -7]])) as DenseMatrix).toArray()).toEqual([
      [3, 3],
    ]);
    expect(() => bitwiseCount(1.5)).toThrow(Error);
  });

  it('packbits and unpackbits match NumPy 2.5.5 across bitorders, counts, and axes', () => {
    const bits1d = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0];
    const bits2d = [
      [1, 0, 1],
      [0, 1, 0],
    ];
    expect(Array.from(packbits(bits1d) as Uint8Array)).toEqual(FIXTURE.packbits.big1d);
    expect(Array.from(packbits(bits1d, { bitorder: 'little' }) as Uint8Array)).toEqual(
      FIXTURE.packbits.little1d
    );
    expect(packbits(bits2d, { axis: 0 })).toEqual(FIXTURE.packbits.axis0);
    expect(packbits(bits2d, { axis: 1 })).toEqual(FIXTURE.packbits.axis1);
    expect(packbits(bits2d, { axis: -1, bitorder: 'little' })).toEqual(
      FIXTURE.packbits.axis1Little
    );
    expect(Array.from(packbits([true, false, true]) as Uint8Array)).toEqual([0b10100000]);
    expect(Array.from(packbits(new Uint8Array([1, 0, 1])) as Uint8Array)).toEqual([0b10100000]);
    expect(packbits([[true, false]], { axis: 1 })).toEqual([[128]]);
    expect(packbits([], { axis: 0 })).toEqual([]);
    expect(Array.from(packbits([]) as Uint8Array)).toEqual([]);
    expect(() => packbits(bits1d, { bitorder: 'mid' as 'big' })).toThrow(RangeError);
    expect(() => packbits(42)).toThrow(TypeError);
    expect(() => packbits(['bad'])).toThrow(TypeError);
    expect(() => packbits([1, 2], { axis: 0 })).toThrow(TypeError);
    expect(() => packbits([['bad']], { axis: 0 })).toThrow(TypeError);
    expect(() => packbits(bits2d, { axis: 2 })).toThrow(RangeError);

    const u = new Uint8Array([0b10110010, 0b01010101]);
    const u2d = DenseMatrix.fromArray([[2], [7], [23]]);
    expect(Array.from(unpackbits(u) as Uint8Array)).toEqual(FIXTURE.unpackbits.big);
    expect(Array.from(unpackbits(u, { bitorder: 'little' }) as Uint8Array)).toEqual(
      FIXTURE.unpackbits.little
    );
    expect(Array.from(unpackbits(u, { count: 5 }) as Uint8Array)).toEqual(
      FIXTURE.unpackbits.count5
    );
    expect(Array.from(unpackbits(u, { count: 20 }) as Uint8Array)).toEqual(
      FIXTURE.unpackbits.count20
    );
    expect(Array.from(unpackbits(u, { count: -3 }) as Uint8Array)).toEqual(
      FIXTURE.unpackbits.countNeg3
    );
    expect(Array.from(unpackbits(u, { count: 0 }) as Uint8Array)).toEqual([]);
    expect(unpackbits(u2d, { axis: 1 })).toEqual(FIXTURE.unpackbits.axis1);
    expect(unpackbits(u2d, { axis: 0, count: 10, bitorder: 'little' })).toEqual(
      FIXTURE.unpackbits.axis0Count10
    );
    expect(unpackbits([], { axis: 0 })).toEqual([]);
    expect(() => unpackbits([256])).toThrow(RangeError);
    expect(() => unpackbits([1], { count: 1.5 })).toThrow(RangeError);
    expect(() => unpackbits(u, { count: -20 })).toThrow(RangeError);
    expect(() => unpackbits(u2d, { axis: 3 })).toThrow(RangeError);
  });

  it('heaviside, boole, unitize, rescale, ratios, cantorStaircase, numericalOrder', () => {
    for (const row of FIXTURE.heaviside) {
      const got = heaviside(decodeFloat(row.a), decodeFloat(row.b)) as number;
      const want = decodeFloat(row.out);
      if (Number.isNaN(want)) expect(got).toBeNaN();
      else expect(got).toBe(want);
    }
    expect(
      (heaviside(new Fraction(-1), new Fraction(1, 2)) as Fraction).equals(new Fraction(0))
    ).toBe(true);
    expect(
      (heaviside(new Fraction(0), new Fraction(1, 2)) as Fraction).equals(new Fraction(1, 2))
    ).toBe(true);
    expect(
      (heaviside(new Fraction(2), new Fraction(1, 2)) as Fraction).equals(new Fraction(1))
    ).toBe(true);
    expect((heaviside(new BigNumber(-1), new BigNumber('0.5')) as BigNumber).toString()).toBe('0');
    expect((heaviside(new BigNumber(0), new BigNumber('0.5')) as BigNumber).toString()).toBe('0.5');
    expect((heaviside(new BigNumber(2), new BigNumber('0.5')) as BigNumber).toString()).toBe('1');
    expect((heaviside(new BigNumber(NaN), new BigNumber('0.5')) as BigNumber).isNaN()).toBe(true);
    expect(heaviside([-1, 0, 1], 0.5)).toEqual([0, 0.5, 1]);

    // boole
    expect(boole(true)).toBe(1);
    expect(boole(false)).toBe(0);
    expect(
      boole([
        [true, false],
        [false, true],
      ])
    ).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(
      (boole(denseOfSize([[true, false]], [1, 2])) as { toArray(): unknown }).toArray()
    ).toEqual([[1, 0]]);
    // A SparseMatrix holds a boolean as 0 or 1 (the form of a sparse boolean result).
    const sparseBool = boole(SparseMatrix.fromDense(DenseMatrix.fromArray([[1, 0, 2]])));
    expect(sparseBool).toBeInstanceOf(SparseMatrix);
    expect((sparseBool as { toArray(): unknown }).toArray()).toEqual([[1, 0, 1]]);
    expect(() => Reflect.apply(boole, undefined, [1])).toThrow(TypeError);

    // unitize
    expect(unitize(0)).toBe(0);
    expect(unitize(-0)).toBe(0);
    expect(unitize(3.5)).toBe(1);
    expect(unitize(NaN)).toBeNaN();
    expect(unitize(0n)).toBe(0);
    expect(unitize(5n)).toBe(1);
    expect(unitize(new Fraction(0))).toBe(0);
    expect(unitize(new Fraction(1, 2))).toBe(1);
    expect(unitize(new BigNumber(0))).toBe(0);
    expect(unitize(new BigNumber(3))).toBe(1);
    expect(unitize(new BigNumber(NaN))).toBeNaN();
    expect(unitize(new Complex(0, 0))).toBe(0);
    expect(unitize(new Complex(0, 1))).toBe(1);
    expect(unitize(new Complex(NaN, 0))).toBeNaN();
    expect(Array.from(unitize(new Float64Array([0, -2, 3])) as Float64Array)).toEqual([0, 1, 1]);
    expect(unitize([0, -2, 3])).toEqual([0, 1, 1]);

    // rescale
    expect(rescale(5, [0, 10])).toBe(0.5);
    expect(rescale(5, [0, 10], [-1, 1])).toBe(0);
    expect(rescale(5, [5, 5], [2, 6])).toBe(4);
    expect(rescale(6, [5, 5], [2, 6])).toBeNaN();
    expect(rescale(NaN, [0, 10])).toBeNaN();
    expect(rescale([0, 5, 10])).toEqual([0, 0.5, 1]);
    expect(rescale([5, 5])).toEqual([0.5, 0.5]);
    expect(rescale([])).toEqual([]);
    expect(
      rescale([
        [0, 5],
        [10, 20],
      ])
    ).toEqual([
      [0, 0.25],
      [0.5, 1],
    ]);
    expect(rescale([0, 5, 10], [0, 20], [10, 20])).toEqual([10, 12.5, 15]);
    expect(rescale([NaN, 1])).toEqual([NaN, NaN]);
    expect(Array.from(rescale(new Float64Array([0, 5, 10])) as Float64Array)).toEqual([0, 0.5, 1]);
    expect(Array.from(rescale(new Float64Array([])) as Float64Array)).toEqual([]);
    expect(Array.from(rescale(new Float64Array([0, 5]), [0, 10]) as Float64Array)).toEqual([
      0, 0.5,
    ]);
    expect((rescale(new Float64Array([NaN, 1])) as Float64Array)[0]).toBeNaN();
    expect(
      (
        rescale(
          DenseMatrix.fromArray([
            [0, 5],
            [10, 20],
          ])
        ) as DenseMatrix
      ).toArray()
    ).toEqual([
      [0, 0.25],
      [0.5, 1],
    ]);
    const emptyRescaled = rescale(DenseMatrix.zeros(0, 2)) as DenseMatrix;
    expect([emptyRescaled.rows, emptyRescaled.cols]).toEqual([0, 2]);
    expect(() => rescale(5, [0])).toThrow(TypeError);
    expect(() => rescale(['bad'])).toThrow(TypeError);
    expect(() => rescale(['bad'], [0, 1])).toThrow(TypeError);

    // ratios
    expect(ratios([1, 2, 4, 8])).toEqual([2, 2, 2]);
    expect(ratios([1, 2, 6, 24], 2)).toEqual([1.5, 4 / 3]);
    expect(ratios([1, 2, 3], 0)).toEqual([1, 2, 3]);
    expect(ratios([5])).toEqual([]);
    expect(ratios([], 2)).toEqual([]);
    expect(Array.from(ratios(new Float64Array([2, 6, 18])) as Float64Array)).toEqual([3, 3]);
    expect(Array.from(ratios(new Float64Array([2, 6]), 0) as Float64Array)).toEqual([2, 6]);
    expect(Array.from(ratios(new Float64Array([2]), 1) as Float64Array)).toEqual([]);
    expect(ratios(DenseMatrix.fromArray([[2, 4]]))).toEqual([]);
    expect((ratios([new BigNumber(2), new BigNumber(6)]) as BigNumber[])[0].toString()).toBe('3');
    expect(
      (ratios([new Fraction(1, 2), new Fraction(3, 4)]) as Fraction[])[0].equals(new Fraction(3, 2))
    ).toBe(true);
    expect((ratios([new Complex(1, 0), new Complex(0, 1)]) as Complex[])[0].im).toBeCloseTo(1, 14);
    expect(() => ratios([1, 2], -1)).toThrow(RangeError);
    expect(() => ratios(42)).toThrow(TypeError);
    expect(() => ratios([1, 'x'])).toThrow(TypeError);

    // cantorStaircase
    for (const row of FIXTURE.cantorStaircase) {
      expect(cantorStaircase(row.x) as number).toBeCloseTo(row.out, 14);
    }
    expect(cantorStaircase(NaN)).toBeNaN();
    expect(Array.from(cantorStaircase(new Float64Array([0, 0.5, 1])) as Float64Array)).toEqual([
      0, 0.5, 1,
    ]);
    expect(cantorStaircase([0, 0.5, 1])).toEqual([0, 0.5, 1]);

    // numericalOrder (Mathematica: 1 if a < b, 0 if equal, -1 if a > b)
    expect(numericalOrder(1, 2)).toBe(1);
    expect(numericalOrder(2, 2)).toBe(0);
    expect(numericalOrder(3, 2)).toBe(-1);
    expect(numericalOrder(NaN, 1)).toBeNaN();
    expect(numericalOrder(1n, 2n)).toBe(1);
    expect(numericalOrder(2n, 2n)).toBe(0);
    expect(numericalOrder(3n, 2n)).toBe(-1);
    expect(numericalOrder(new Fraction(1, 3), new Fraction(1, 2))).toBe(1);
    expect(numericalOrder(new Fraction(1, 2), new Fraction(1, 2))).toBe(0);
    expect(numericalOrder(new Fraction(2, 3), new Fraction(1, 2))).toBe(-1);
    expect(numericalOrder(new BigNumber(1), new BigNumber(2))).toBe(1);
    expect(numericalOrder(new BigNumber(2), new BigNumber(2))).toBe(0);
    expect(numericalOrder(new BigNumber(3), new BigNumber(2))).toBe(-1);
    expect(numericalOrder(new BigNumber(NaN), new BigNumber(2))).toBeNaN();
    expect(numericalOrder(new Complex(1, 2), new Complex(1, 3))).toBe(1);
    expect(numericalOrder(new Complex(1, 3), new Complex(1, 2))).toBe(-1);
    expect(numericalOrder(new Complex(2, 0), new Complex(1, 9))).toBe(-1);
    expect(numericalOrder(new Complex(1, 0), new Complex(2, 0))).toBe(1);
    expect(numericalOrder(new Complex(1, 2), new Complex(1, 2))).toBe(0);
    expect(numericalOrder(new Complex(NaN, 0), new Complex(1, 0))).toBeNaN();
    expect(numericalOrder(new Complex(1, 0), 2)).toBe(1);
    expect(numericalOrder(2, new Complex(1, 0))).toBe(-1);
  });

  it('functionInjective and functionSign detect monotonicity, collisions, and constant signs', () => {
    expect(functionInjective((x) => x ** 3)).toBe(true);
    expect(functionInjective((x) => -2 * x + 1, [-5, 5])).toBe(true);
    expect(functionInjective((x) => x * x, [-2, 2])).toBe(false);
    expect(functionInjective((x) => Math.sin(x), [-Math.PI / 2, Math.PI / 2])).toBe(true);
    expect(functionInjective((x) => Math.sin(x), [0, Math.PI])).toBe(false);
    expect(functionInjective(() => 5, [0, 1])).toBe(false);
    expect(functionInjective(() => NaN, [0, 1])).toBe(false);
    // Non-monotonic with distinct grid values (turning point with jittered values)
    expect(functionInjective((x) => Math.abs(x - 0.123456), [-1, 1], { samples: 25 })).toBe(false);

    expect(functionSign((x) => x * x + 1)).toBe(1);
    expect(functionSign((x) => -(x * x) - 1)).toBe(-1);
    expect(functionSign(() => 0)).toBe(0);
    expect(functionSign((x) => x, [-1, 1])).toBeNull();
    expect(functionSign((x) => x * x, [-1, 1])).toBeNull();
    expect(functionSign(() => NaN, [0, 1])).toBeNull();

    expect(() => Reflect.apply(functionInjective, undefined, [42])).toThrow(TypeError);
    expect(() => functionInjective((x) => x, [5, 1])).toThrow(RangeError);
    expect(() => functionInjective((x) => x, [0, 1], { samples: 2 })).toThrow(RangeError);
  });
});

describe('constants and Mathematica extended symbolic quantities', () => {
  it('matches mpmath/NumPy reference constants to full IEEE-754 precision', () => {
    expect(eulerGamma).toBe(FIXTURE.constants.eulerGamma);
    expect(eulerGamma).toBe(FIXTURE.constants.eulerGammaMp);
    expect(glaisher).toBe(FIXTURE.constants.glaisher);
    expect(khinchin).toBe(FIXTURE.constants.khinchin);
    expect(goldenAngle).toBeCloseTo(FIXTURE.constants.goldenAngle, 15);
    expect(degreeRad).toBe(FIXTURE.constants.degreeRad);
    expect(champernowneNumber()).toBeCloseTo(FIXTURE.constants.champernowne['10'], 15);
    for (const [bStr, want] of Object.entries(FIXTURE.constants.champernowne)) {
      expect(champernowneNumber(Number(bStr))).toBeCloseTo(want, 14);
    }
    expect(champernowneNumber(NaN)).toBeNaN();
    expect(() => champernowneNumber(1)).toThrow(RangeError);
    expect(() => champernowneNumber(2.5)).toThrow(RangeError);
  });

  it('directedInfinity, complexInfinity, indeterminate, undefinedValue behave cleanly', () => {
    const posInf = directedInfinity(5);
    const negInf = directedInfinity(-3);
    const iInf = directedInfinity(new Complex(0, 4));
    expect(posInf.toNumber()).toBe(Infinity);
    expect(posInf.toString()).toBe('Infinity');
    expect(posInf.negate().toNumber()).toBe(-Infinity);
    expect(negInf.toNumber()).toBe(-Infinity);
    expect(negInf.toString()).toBe('-Infinity');
    expect(iInf.direction?.re).toBeCloseTo(0, 15);
    expect(iInf.direction?.im).toBeCloseTo(1, 15);
    expect(iInf.toNumber()).toBeNaN();
    expect(iInf.toString()).toContain('DirectedInfinity(');
    expect(iInf.negate().direction?.im).toBeCloseTo(-1, 15);

    expect(directedInfinity()).toBe(complexInfinity);
    expect(directedInfinity(0)).toBe(complexInfinity);
    expect(directedInfinity(new Complex(0, 0))).toBe(complexInfinity);
    expect(complexInfinity.direction).toBeNull();
    expect(complexInfinity.negate()).toBe(complexInfinity);
    expect(complexInfinity.toNumber()).toBeNaN();
    expect(complexInfinity.toString()).toBe('ComplexInfinity');

    expect(() => directedInfinity(NaN)).toThrow(RangeError);
    expect(() => directedInfinity(new Complex(NaN, 1))).toThrow(RangeError);
    expect(() => Reflect.apply(directedInfinity, undefined, ['bad'])).toThrow(TypeError);

    expect(indeterminate.kind).toBe('Indeterminate');
    expect(indeterminate.valueOf()).toBeNaN();
    expect(indeterminate.toString()).toBe('Indeterminate');

    expect(undefinedValue.kind).toBe('Undefined');
    expect(undefinedValue.valueOf()).toBeNaN();
    expect(undefinedValue.toString()).toBe('Undefined');
  });
});

describe('coordinates, angles, rotations, paths, circle points, and triangle constructs', () => {
  it('polar and spherical coordinate conversions round-trip cleanly on points, lists, and Matrices', () => {
    const cart2 = fromPolarCoordinates([2, Math.PI / 3]) as number[];
    expect(cart2[0]).toBeCloseTo(1, 14);
    expect(cart2[1]).toBeCloseTo(Math.sqrt(3), 14);
    const back2 = toPolarCoordinates(cart2) as number[];
    expect(back2[0]).toBeCloseTo(2, 14);
    expect(back2[1]).toBeCloseTo(Math.PI / 3, 14);
    expect(toPolarCoordinates([0, 0])).toEqual([0, 0]);
    expect(fromPolarCoordinates([])).toEqual([]);
    expect(
      (
        toPolarCoordinates([
          [1, 0],
          [0, 1],
        ]) as number[][]
      )[1][1]
    ).toBeCloseTo(Math.PI / 2, 14);
    expect(
      (
        toPolarCoordinates(
          DenseMatrix.fromArray([
            [1, 0],
            [0, 1],
          ])
        ) as DenseMatrix
      ).toArray()
    ).toEqual([
      [1, 0],
      [1, Math.PI / 2],
    ]);
    const emptyPolar = toPolarCoordinates(DenseMatrix.zeros(0, 2)) as DenseMatrix;
    expect([emptyPolar.rows, emptyPolar.cols]).toEqual([0, 2]);
    expect(
      (fromPolarCoordinates(DenseMatrix.fromArray([[1, 0]])) as DenseMatrix).toArray()
    ).toEqual([[1, 0]]);
    expect(() => fromPolarCoordinates(42)).toThrow(TypeError);
    expect(() => fromPolarCoordinates([1, 2, 3])).toThrow(RangeError);

    const cart3 = fromSphericalCoordinates([2, Math.PI / 3, Math.PI / 4]) as number[];
    expect(cart3[0]).toBeCloseTo(2 * Math.sin(Math.PI / 3) * Math.cos(Math.PI / 4), 14);
    expect(cart3[1]).toBeCloseTo(2 * Math.sin(Math.PI / 3) * Math.sin(Math.PI / 4), 14);
    expect(cart3[2]).toBeCloseTo(2 * Math.cos(Math.PI / 3), 14);
    const back3 = toSphericalCoordinates(cart3) as number[];
    expect(back3[0]).toBeCloseTo(2, 14);
    expect(back3[1]).toBeCloseTo(Math.PI / 3, 14);
    expect(back3[2]).toBeCloseTo(Math.PI / 4, 14);
    expect(toSphericalCoordinates([0, 0, 0])).toEqual([0, 0, 0]);
    expect(toSphericalCoordinates([0, 0, 5])).toEqual([5, 0, 0]);
  });

  it('vectorAngle, planarAngle, polygonAngle, dihedralAngle, solidAngle, polyhedronAngle', () => {
    expect(vectorAngle([1, 0], [0, 1])).toBeCloseTo(Math.PI / 2, 14);
    expect(vectorAngle([1, 0], [-1, 0])).toBeCloseTo(Math.PI, 14);
    expect(vectorAngle([1, 0, 0], [1, 1e-10, 0])).toBeCloseTo(1e-10, 14);
    expect(vectorAngle([1e200, 0], [0, 1e200])).toBeCloseTo(Math.PI / 2, 14);
    expect(vectorAngle([0, 0], [1, 0])).toBeNaN();
    expect(vectorAngle([NaN, 1], [1, 0])).toBeNaN();
    expect(vectorAngle([Infinity, 0], [1, 0])).toBeNaN();
    expect(vectorAngle(new Float64Array([1, 0]), new Float64Array([0, 1]))).toBeCloseTo(
      Math.PI / 2,
      14
    );
    expect(vectorAngle(DenseMatrix.fromArray([[1, 0]]).toArray()[0], [0, 1])).toBeCloseTo(
      Math.PI / 2,
      14
    );
    expect(
      vectorAngle([new Complex(1, 0), new Complex(0, 1)], [new Complex(1, 0), new Complex(0, -1)])
    ).toBeCloseTo(Math.PI / 2, 14);
    expect(vectorAngle([new Complex(1, 0), 0], [1, 0])).toBeCloseTo(0, 14);
    expect(vectorAngle([new Complex(0, 0), 0], [1, 0])).toBeNaN();
    expect(() => vectorAngle([new Complex(1, 0), 'bad'], [1, 0])).toThrow(TypeError);
    expect(() => vectorAngle(42, [1])).toThrow(TypeError);
    expect(() => vectorAngle([1, 2], [1])).toThrow(RangeError);

    expect(planarAngle([0, 0], [1, 0], [0, 1])).toBeCloseTo(Math.PI / 2, 14);
    expect(planarAngle([0, 0], [1, 0], [0, -1], 'counterclockwise')).toBeCloseTo(
      (3 * Math.PI) / 2,
      14
    );
    expect(planarAngle([0, 0], [1, 0], [0, -1], 'clockwise')).toBeCloseTo(Math.PI / 2, 14);
    expect(planarAngle([0, 0], [1, 0], [1, 0], 'counterclockwise')).toBe(0);
    expect(planarAngle([0, 0], [1, 0], [1, 0], 'clockwise')).toBe(0);
    expect(planarAngle([0, 0], [0, 0], [1, 0], 'counterclockwise')).toBeNaN();
    expect(() => planarAngle([0, 0, 0], [1, 0, 0], [0, 1, 0], 'clockwise')).toThrow(RangeError);
    expect(() => planarAngle([0], [1], [2])).toThrow(RangeError);
    expect(() => planarAngle([0, 0], [1, 0], [0, 1], 'bad' as 'unsigned')).toThrow(RangeError);

    // Polygon angles: square (CCW & CW) and concave L-shape
    const sqCCW = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    const sqCW = [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ];
    expect(polygonAngle(sqCCW) as number[]).toEqual(sqCCW.map(() => Math.PI / 2));
    expect((polygonAngle(sqCW) as number[]).every((a) => Math.abs(a - Math.PI / 2) < 1e-13)).toBe(
      true
    );
    expect(polygonAngle(sqCCW, { type: 'exterior', vertex: 0 }) as number).toBeCloseTo(
      Math.PI / 2,
      14
    );
    const lShape = [
      [0, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ];
    expect(polygonAngle(lShape, { vertex: 3 }) as number).toBeCloseTo((3 * Math.PI) / 2, 14);
    expect(() =>
      polygonAngle([
        [0, 0],
        [1, 0],
      ])
    ).toThrow(RangeError);
    expect(() => polygonAngle(sqCCW, { type: 'bad' as 'interior' })).toThrow(RangeError);
    expect(() => polygonAngle(sqCCW, { vertex: 9 })).toThrow(RangeError);

    // Dihedral & solid angle
    expect(dihedralAngle([1, 0, 0], [0, 1, 0])).toBeCloseTo(Math.PI / 2, 14);
    expect(dihedralAngle([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0])).toBeCloseTo(Math.PI / 2, 14);
    expect(dihedralAngle([0, 0, 0], [0, 0, 0], [1, 0, 0], [0, 1, 0])).toBeNaN();
    expect(() => dihedralAngle([1, 0, 0], [0, 1, 0], [0, 0, 1])).toThrow(TypeError);

    expect(
      solidAngle(
        [0, 0, 0],
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ]
      )
    ).toBeCloseTo(Math.PI / 2, 14);
    // Cube face from center -> 2*pi/3
    expect(
      solidAngle(
        [0, 0, 0],
        [
          [1, 1, 1],
          [1, -1, 1],
          [1, -1, -1],
          [1, 1, -1],
        ]
      )
    ).toBeCloseTo((2 * Math.PI) / 3, 13);
    expect(
      solidAngle(
        [0, 0, 0],
        [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
        ]
      )
    ).toBeNaN();
    expect(() =>
      solidAngle(
        [0, 0, 0],
        [
          [1, 0, 0],
          [0, 1, 0],
        ]
      )
    ).toThrow(RangeError);

    // Regular tetrahedron & cube polyhedronAngle
    const tetraVerts = [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ];
    const tetraFaces = [
      [0, 1, 2],
      [0, 2, 3],
      [0, 3, 1],
      [1, 3, 2],
    ];
    const tetraDihedrals = polyhedronAngle(tetraVerts, tetraFaces) as PolyhedronEdgeAngle[];
    expect(tetraDihedrals).toHaveLength(6);
    for (const e of tetraDihedrals) {
      expect(e.angle).toBeCloseTo(FIXTURE.polyhedra.tetraDihedral, 12);
    }
    const tetraSolids = polyhedronAngle(tetraVerts, tetraFaces, 'solid') as number[];
    expect(tetraSolids).toHaveLength(4);
    for (const s of tetraSolids) {
      expect(s).toBeCloseTo(FIXTURE.polyhedra.tetraVertexSolid, 12);
    }
    expect(() => polyhedronAngle(tetraVerts.slice(0, 3), tetraFaces)).toThrow(RangeError);
    expect(() => polyhedronAngle(tetraVerts, tetraFaces.slice(0, 3))).toThrow(RangeError);
    expect(() =>
      polyhedronAngle(tetraVerts, [
        [0, 1],
        [0, 2, 3],
        [0, 3, 1],
        [1, 3, 2],
      ])
    ).toThrow(RangeError);
    expect(() =>
      polyhedronAngle(tetraVerts, [
        [0, 1, 9],
        [0, 2, 3],
        [0, 3, 1],
        [1, 3, 2],
      ])
    ).toThrow(RangeError);
    expect(() => polyhedronAngle(tetraVerts, tetraFaces, 'bad' as 'dihedral')).toThrow(RangeError);
  });

  it('eulerMatrix and rollPitchYawMatrix match SymPy exact rotation matrices', () => {
    const [a, b, g] = FIXTURE.rotations.angles;
    const zyz = eulerMatrix([a, b, g]);
    const zyx = eulerMatrix([a, b, g], [3, 2, 1]);
    const rpy = rollPitchYawMatrix([a, b, g]);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        expect(zyz[i][j]).toBeCloseTo(FIXTURE.rotations.eulerZYZ[i][j], 14);
        expect(zyx[i][j]).toBeCloseTo(FIXTURE.rotations.eulerZYX[i][j], 14);
        expect(rpy[i][j]).toBeCloseTo(FIXTURE.rotations.rpy123[i][j], 14);
      }
    }
    expect(() => eulerMatrix([0, 0, 0], [1, 2, 4])).toThrow(RangeError);
  });

  it('angleVector, anglePath, anglePath3D, angleBisector, circlePoints, triangleConstruct', () => {
    // angleVector
    const av1 = angleVector(Math.PI / 2);
    expect(av1[0]).toBeCloseTo(0, 14);
    expect(av1[1]).toBeCloseTo(1, 14);
    expect(angleVector(2, 0)).toEqual([2, 0]);
    expect(angleVector([1, 2], 0)).toEqual([2, 2]);
    expect(angleVector([1, 2], [3, Math.PI / 2])[1]).toBeCloseTo(5, 14);
    expect(() => Reflect.apply(angleVector, undefined, [1, [2, 3]])).toThrow(TypeError);
    expect(() => Reflect.apply(angleVector, undefined, [[1, 2], 'bad'])).toThrow(TypeError);

    // anglePath (unit square via 4 turns of pi/2)
    const sqPath = anglePath([0, Math.PI / 2, Math.PI / 2, Math.PI / 2]);
    expect(sqPath).toHaveLength(5);
    expect(sqPath[4][0]).toBeCloseTo(0, 14);
    expect(sqPath[4][1]).toBeCloseTo(0, 14);
    const scaledPath = anglePath(
      [
        [2, 0],
        [3, Math.PI / 2],
      ],
      { origin: [1, 1], initialAngle: 0 }
    );
    expect(scaledPath[2][0]).toBeCloseTo(3, 14);
    expect(scaledPath[2][1]).toBeCloseTo(4, 14);
    expect(() => Reflect.apply(anglePath, undefined, [42])).toThrow(TypeError);
    expect(() => Reflect.apply(anglePath, undefined, [[1, 'bad']])).toThrow(TypeError);

    // anglePath3D
    const p3 = anglePath3D([
      [0, 0, 0],
      [Math.PI / 2, 0, 0],
      [2, 0, -Math.PI / 2, 0],
    ]);
    expect(p3[1][0]).toBeCloseTo(1, 14);
    expect(p3[2][1]).toBeCloseTo(1, 14);
    expect(p3[3][2]).toBeCloseTo(2, 14);
    expect(() => Reflect.apply(anglePath3D, undefined, [42])).toThrow(TypeError);
    expect(() => Reflect.apply(anglePath3D, undefined, [[[1, 2]]])).toThrow(TypeError);

    // angleBisector
    const bi = angleBisector([1, 0], [0, 0], [0, 1]);
    expect(bi.direction[0]).toBeCloseTo(Math.SQRT1_2, 14);
    expect(bi.direction[1]).toBeCloseTo(Math.SQRT1_2, 14);
    const be = angleBisector([1, 0], [0, 0], [0, 1], 'exterior');
    expect(be.direction[0]).toBeCloseTo(Math.SQRT1_2, 14);
    expect(be.direction[1]).toBeCloseTo(-Math.SQRT1_2, 14);
    const straight = angleBisector([1, 0], [0, 0], [-1, 0]);
    expect(straight.direction).toEqual([0, 1]);
    expect(() => angleBisector([1, 0, 0], [0, 0, 0], [-1, 0, 0])).toThrow(RangeError);
    expect(() => angleBisector([0, 0], [0, 0], [1, 0])).toThrow(RangeError);
    expect(() => angleBisector([1], [0], [2])).toThrow(RangeError);
    expect(() => angleBisector([1, 0], [0, 0], [0, 1], 'bad' as 'interior')).toThrow(RangeError);

    // circlePoints (Mathematica phase: CirclePoints[3] bottom edge horizontal)
    expect(circlePoints(0)).toEqual([]);
    const cp3 = circlePoints(3);
    expect(cp3[0][0]).toBeCloseTo(Math.sqrt(3) / 2, 14);
    expect(cp3[0][1]).toBeCloseTo(-0.5, 14);
    expect(cp3[1][0]).toBeCloseTo(0, 14);
    expect(cp3[1][1]).toBeCloseTo(1, 14);
    const cpCustom = circlePoints(4, { radius: 2, startAngle: 0, center: [1, -1] });
    expect(cpCustom[0][0]).toBeCloseTo(3, 14);
    expect(cpCustom[0][1]).toBeCloseTo(-1, 14);
    expect(() => circlePoints(-1)).toThrow(RangeError);

    // triangleConstruct vs SymPy exact triangle centers
    const tri = FIXTURE.triangle.vertices;
    const cent = triangleConstruct(tri, 'Centroid') as number[];
    expect(cent[0]).toBeCloseTo(FIXTURE.triangle.centroid[0], 13);
    expect(cent[1]).toBeCloseTo(FIXTURE.triangle.centroid[1], 13);

    const cc = triangleConstruct(tri, 'Circumcenter') as number[];
    expect(cc[0]).toBeCloseTo(FIXTURE.triangle.circumcenter[0], 13);
    expect(cc[1]).toBeCloseTo(FIXTURE.triangle.circumcenter[1], 13);
    const ccir = triangleConstruct(tri, 'Circumcircle') as GeometricCircle;
    expect(ccir.radius).toBeCloseTo(FIXTURE.triangle.circumradius, 13);

    const ic = triangleConstruct(tri, 'Incenter') as number[];
    expect(ic[0]).toBeCloseTo(FIXTURE.triangle.incenter[0], 13);
    expect(ic[1]).toBeCloseTo(FIXTURE.triangle.incenter[1], 13);
    const icir = triangleConstruct(tri, 'Incircle') as GeometricCircle;
    expect(icir.radius).toBeCloseTo(FIXTURE.triangle.inradius, 13);

    const oc = triangleConstruct(tri, 'Orthocenter') as number[];
    expect(oc[0]).toBeCloseTo(FIXTURE.triangle.orthocenter[0], 13);
    expect(oc[1]).toBeCloseTo(FIXTURE.triangle.orthocenter[1], 13);

    const npc = triangleConstruct(tri, 'NinePointCenter') as number[];
    expect(npc[0]).toBeCloseTo(FIXTURE.triangle.ninePointCenter[0], 13);
    expect(npc[1]).toBeCloseTo(FIXTURE.triangle.ninePointCenter[1], 13);
    const npcir = triangleConstruct(tri, 'NinePointCircle') as GeometricCircle;
    expect(npcir.radius).toBeCloseTo(FIXTURE.triangle.ninePointRadius, 13);

    expect(triangleConstruct(tri, 'MedialTriangle')).toHaveLength(3);
    expect(triangleConstruct(tri, 'Median')).toHaveLength(3);
    expect(triangleConstruct(tri, 'OrthicTriangle')).toHaveLength(3);
    expect(triangleConstruct(tri, 'Altitude')).toHaveLength(3);
    expect(triangleConstruct(tri, 'AngleBisector') as GeometricRay[]).toHaveLength(3);
    expect(triangleConstruct(tri, 'PerpendicularBisector') as GeometricRay[]).toHaveLength(3);

    // 3-D triangle support + error checks
    const tri3 = [
      [0, 0, 0],
      [2, 0, 0],
      [0, 2, 0],
    ];
    expect((triangleConstruct(tri3, 'Circumcenter') as number[])[0]).toBeCloseTo(1, 14);
    expect(() => triangleConstruct(tri3, 'PerpendicularBisector')).toThrow(RangeError);
    expect(() =>
      triangleConstruct(
        [
          [0, 0],
          [1, 1],
          [2, 2],
        ],
        'Circumcenter'
      )
    ).toThrow(RangeError);
    expect(() =>
      triangleConstruct(
        [
          [0, 0],
          [1, 0],
        ],
        'Centroid'
      )
    ).toThrow(RangeError);
    expect(() => triangleConstruct([[0], [1], [2]], 'Centroid')).toThrow(RangeError);
    expect(() => triangleConstruct(tri, 'Unknown' as TriangleConstructType)).toThrow(RangeError);
  });
});
