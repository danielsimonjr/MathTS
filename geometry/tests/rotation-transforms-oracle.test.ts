/**
 * Differential oracle tests for `Rotation`, `RigidTransform`, `AffineTransform`,
 * `ScalingTransform`, and `TranslationTransform` against SciPy 1.18.1.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  Rotation,
  RigidTransform,
  AffineTransform,
  ScalingTransform,
  TranslationTransform,
} from '../src/index.js';

interface RotationFixture {
  rotation: {
    eulerCases: {
      seq: string;
      angles: number[];
      quat_xyzw: number[];
      quat_wxyz: number[];
      matrix: number[][];
      rotvec: number[];
      mrp: number[];
      as_euler: number[];
      magnitude: number;
      apply_vec: number[];
    }[];
    align: {
      a: number[][];
      b: number[][];
      weights: number[];
      unweighted: { matrix: number[][]; rmsd: number };
      weighted: { matrix: number[][]; rmsd: number };
    };
    mean: {
      eulers_xyz: number[][];
      weights: number[];
      unweightedMatrix: number[][];
      weightedMatrix: number[][];
    };
  };
}

const fixture: RotationFixture = JSON.parse(
  readFileSync(
    new URL(
      '../../functions/tests/fixtures/geometry-parity-1655/geometry-parity-1655-ref.json',
      import.meta.url
    ),
    'utf8'
  )
);

function expectMatClose(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly number[])[],
  digits = 11
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i]!.length).toBe(expected[i]!.length);
    for (let j = 0; j < expected[i]!.length; j++) {
      expect(actual[i]![j]!).toBeCloseTo(expected[i]![j]!, digits);
    }
  }
}

function expectVecClose(actual: readonly number[], expected: readonly number[], digits = 11): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(actual[i]!).toBeCloseTo(expected[i]!, digits);
  }
}

describe('Rotation (scipy.spatial.transform.Rotation 1.18.1 oracle)', () => {
  it('matches SciPy on all 24 intrinsic and extrinsic Euler sequences, quat, matrix, rotvec, MRP, and apply', () => {
    for (const c of fixture.rotation.eulerCases) {
      const r = Rotation.from_euler(c.seq, c.angles);
      expectMatClose(r.as_matrix(), c.matrix, 12);
      expectVecClose(r.as_rotvec(), c.rotvec, 12);
      expectVecClose(r.as_mrp(), c.mrp, 12);
      expectVecClose(r.as_euler(c.seq), c.as_euler, 12);
      expect(r.magnitude()).toBeCloseTo(c.magnitude, 12);
      expectVecClose(r.apply([1, -2, 0.5]), c.apply_vec, 12);

      // Quaternion matches up to sign (+/- q represent the same rotation).
      const qxyzw = r.as_quat();
      const sgn =
        qxyzw[0] * c.quat_xyzw[0]! +
          qxyzw[1] * c.quat_xyzw[1]! +
          qxyzw[2] * c.quat_xyzw[2]! +
          qxyzw[3] * c.quat_xyzw[3]! <
        0
          ? -1
          : 1;
      expectVecClose(
        qxyzw.map((v) => v * sgn),
        c.quat_xyzw,
        12
      );

      // Round-trip through from_quat, from_matrix, from_rotvec, from_mrp, degrees.
      expect(Rotation.from_quat(c.quat_xyzw).approxEquals(r, 1e-12)).toBe(true);
      expect(Rotation.from_quat(c.quat_wxyz, { scalar_first: true }).approxEquals(r, 1e-12)).toBe(
        true
      );
      expect(Rotation.from_matrix(c.matrix).approxEquals(r, 1e-12)).toBe(true);
      expect(Rotation.from_rotvec(c.rotvec).approxEquals(r, 1e-12)).toBe(true);
      expect(Rotation.from_mrp(c.mrp).approxEquals(r, 1e-12)).toBe(true);

      const degAngles = c.angles.map((a) => (a * 180) / Math.PI);
      expect(Rotation.from_euler(c.seq, degAngles, { degrees: true }).approxEquals(r, 1e-12)).toBe(
        true
      );
    }
  });

  it('matches SciPy align_vectors (unweighted and weighted) and mean', () => {
    const { a, b, weights, unweighted, weighted } = fixture.rotation.align;
    const resU = Rotation.align_vectors(a, b);
    expectMatClose(resU.rotation.as_matrix(), unweighted.matrix, 10);
    expect(resU.rmsd).toBeCloseTo(unweighted.rmsd, 10);

    const resW = Rotation.align_vectors(a, b, weights);
    expectMatClose(resW.rotation.as_matrix(), weighted.matrix, 10);
    expect(resW.rmsd).toBeCloseTo(weighted.rmsd, 10);

    const rots = fixture.rotation.mean.eulers_xyz.map((e) => Rotation.from_euler('xyz', e));
    expectMatClose(Rotation.mean(rots).as_matrix(), fixture.rotation.mean.unweightedMatrix, 10);
    expectMatClose(
      Rotation.mean(rots, fixture.rotation.mean.weights).as_matrix(),
      fixture.rotation.mean.weightedMatrix,
      10
    );
  });

  it('handles batch apply, inverse, compose, slerp, gimbal lock, and seeded random', () => {
    const r1 = Rotation.from_euler('z', Math.PI / 2);
    const r2 = Rotation.from_euler('x', Math.PI / 2);
    const comp = r1.compose(r2);
    const pts = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const mapped = comp.apply(pts);
    expectVecClose(mapped[0]!, r1.apply(r2.apply(pts[0]!)), 12);
    expectVecClose(mapped[1]!, r1.apply(r2.apply(pts[1]!)), 12);
    expectVecClose(comp.apply(mapped, { inverse: true })[0]!, pts[0]!, 12);
    expect(comp.mul(comp.inv()).approxEquals(Rotation.identity(), 1e-12)).toBe(true);

    // Slerp midpoint between identity and 90 deg about z is 45 deg about z.
    const mid = Rotation.identity().slerp(r1, 0.5);
    expect(mid.magnitude()).toBeCloseTo(Math.PI / 4, 12);

    // Gimbal lock round-trip (pitch = +pi/2 and -pi/2).
    const lockPos = Rotation.from_euler('xyz', [0.3, Math.PI / 2, 0.7]);
    expect(Rotation.from_euler('xyz', lockPos.as_euler('xyz')).approxEquals(lockPos, 1e-10)).toBe(
      true
    );
    const lockNeg = Rotation.from_euler('XYZ', [0.4, -Math.PI / 2, -0.2]);
    expect(Rotation.from_euler('XYZ', lockNeg.as_euler('XYZ')).approxEquals(lockNeg, 1e-10)).toBe(
      true
    );

    // Seeded random determinism.
    const ra = Rotation.random({ num: 5, seed: 42 });
    const rb = Rotation.random({ num: 5, seed: 42 });
    expect(ra.length).toBe(5);
    for (let i = 0; i < 5; i++) {
      expect(ra[i]!.approxEquals(rb[i]!, 1e-14)).toBe(true);
    }
    expect(Rotation.random({ seed: 7 }).magnitude()).toBeGreaterThanOrEqual(0);
  });

  it('rejects invalid inputs with clear errors', () => {
    expect(() => Rotation.from_quat([0, 0, 0, 0])).toThrow(RangeError);
    expect(() =>
      Rotation.from_matrix([
        [-1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ])
    ).toThrow(RangeError);
    expect(() => Rotation.from_euler('xX', [0, 0])).toThrow(RangeError);
    expect(() => Rotation.from_euler('xxz', [0, 0, 0])).toThrow(RangeError);
    expect(() => Rotation.from_rotvec([NaN, 0, 0])).toThrow(RangeError);
    expect(() => Rotation.from_mrp([Infinity, 0, 0])).toThrow(RangeError);
    expect(() => Rotation.mean([])).toThrow(RangeError);
  });
});

describe('RigidTransform & Affine/Scaling/TranslationTransform', () => {
  it('composes and inverts RigidTransform accurately on single and batch points', () => {
    const r = Rotation.from_euler('z', Math.PI / 2);
    const t = new RigidTransform(r, [3, 4, 5]);
    const p = [1, 0, 2];
    const q = t.apply(p);
    expectVecClose(q, [3, 5, 7], 12);
    expectVecClose(t.inv().apply(q), p, 12);
    expectVecClose(t.apply(q, { inverse: true }), p, 12);
    expect(t.determinant()).toBe(1);

    const rt = RigidTransform.from_matrix(t.as_matrix());
    expectVecClose(rt.apply(p), q, 12);

    const t2 = new RigidTransform(Rotation.from_euler('x', Math.PI / 2), [-1, 2, 0]);
    const comp = t.compose(t2);
    expectVecClose(comp.apply(p), t.apply(t2.apply(p)), 12);
    expectVecClose(RigidTransform.identity().apply(p), p, 12);
  });

  it('evaluates AffineTransform, ScalingTransform, and TranslationTransform with exact inverses', () => {
    const A = [
      [2, 1],
      [0, 3],
    ];
    const b = [4, -1];
    const aff = AffineTransform(A, b);
    const affTuple = AffineTransform([A, b]);
    expectVecClose(aff.apply([1, 2]), [8, 5], 12);
    expectVecClose(affTuple.apply([1, 2]), [8, 5], 12);
    expect(aff.determinant()).toBeCloseTo(6, 12);
    expectVecClose(aff.inverse().apply(aff.apply([1, 2])), [1, 2], 12);
    expect(aff.homogeneousMatrix()).toEqual([
      [2, 1, 4],
      [0, 3, -1],
      [0, 0, 1],
    ]);

    const sc = ScalingTransform([2, 3], [1, 1]);
    expectVecClose(sc.apply([3, 4]), [5, 10], 12);
    expectVecClose(sc.apply([1, 1]), [1, 1], 12);
    expectVecClose(sc.inverse().apply([5, 10]), [3, 4], 12);

    const tr = TranslationTransform([10, -5]);
    expectVecClose(tr.apply([1, 2]), [11, -3], 12);
    const comp = tr.compose(sc);
    expectVecClose(comp.apply([3, 4]), [15, 5], 12);

    // Batch apply.
    const batch = comp.apply([
      [1, 1],
      [3, 4],
    ]);
    expectVecClose(batch[0]!, [11, -4], 12);
    expectVecClose(batch[1]!, [15, 5], 12);

    // Singular matrix inverse throws.
    const singular = AffineTransform([
      [1, 2],
      [2, 4],
    ]);
    expect(() => singular.inverse()).toThrow(RangeError);
    expect(() => ScalingTransform([NaN, 1])).toThrow(RangeError);
    expect(() => TranslationTransform([])).toThrow(TypeError);
  });
});
