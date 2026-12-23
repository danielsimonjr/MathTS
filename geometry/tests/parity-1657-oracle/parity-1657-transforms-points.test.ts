/**
 * Issue #1657, transforms and point constructions. Expected values come from
 * `parity-1657-ref.py` (SciPy, SymPy); the remaining ones are identities.
 */
import { describe, it, expect } from 'vitest';
import {
  InfiniteLine,
  RigidTransform,
  Rotation,
  RotationSpline,
  ReflectionTransform,
  RescalingTransform,
  ShearingTransform,
  Simplex,
  midpoint,
  nearestFunction,
  negativelyOrientedPoints,
  normalizedSquaredEuclideanDistance,
  perpendicularBisector,
  positivelyOrientedPoints,
  rectangle,
  rollPitchYawAngles,
} from '../../src/index';
import ref from './parity-1657-ref.json';

type Nested = number | readonly Nested[];

function close(actual: Nested, expected: Nested, tol = 1e-12): void {
  if (typeof expected === 'number') {
    expect(typeof actual).toBe('number');
    expect(Math.abs((actual as number) - expected)).toBeLessThanOrEqual(
      tol * Math.max(1, Math.abs(expected))
    );
    return;
  }
  const a = actual as readonly Nested[];
  expect(a.length).toBe(expected.length);
  expected.forEach((e, i) => close(a[i], e, tol));
}

describe('RigidTransform (row 77)', () => {
  const r = ref.rigid;
  const tfs = r.quat.map((q, i) =>
    RigidTransform.from_components(r.translation[i], Rotation.from_quat(q))
  );

  it('converts like SciPy', () => {
    close(
      tfs.map((t) => t.as_matrix()),
      r.matrix
    );
    close(
      tfs.map((t) => t.as_exp_coords()),
      r.exp
    );
    // A dual quaternion and its negative are the same transform.
    tfs.forEach((t, i) => {
      const sign = Math.sign(t.as_dual_quat()[3] * r.dual[i][3]);
      close(
        t.as_dual_quat(),
        r.dual[i].map((x) => sign * x)
      );
      close(
        t.as_dual_quat({ scalar_first: true }),
        r.dualFirst[i].map((x) => sign * x)
      );
      expect(t.as_dual_quat({ canonical: true })[3]).toBeGreaterThanOrEqual(0);
    });
    close(RigidTransform.from_exp_coords(r.fromExpInput).as_matrix(), r.fromExp);
    close(RigidTransform.from_dual_quat(r.fromDualInput).as_matrix(), r.fromDual);
    close(RigidTransform.from_matrix(r.matrix[0]).as_matrix(), r.matrix[0]);
    const [t, q] = tfs[0].as_components();
    close(t, r.translation[0]);
    close(
      RigidTransform.from_translation(t).mul(RigidTransform.from_rotation(q)).as_matrix(),
      r.matrix[0]
    );
  });

  it('composes, inverts, raises to powers and averages like SciPy', () => {
    close(tfs[0].compose(tfs[1]).as_matrix(), r.product);
    close(tfs[2].inv().as_matrix(), r.inverse);
    for (const [n, m] of r.pow as [number, number[][]][])
      close(tfs[1].pow(n).as_matrix(), m, 1e-11);
    close(RigidTransform.mean(tfs).as_matrix(), r.mean, 1e-11);
    close(RigidTransform.mean(tfs, r.weights).as_matrix(), r.weightedMean, 1e-11);
    close(tfs[3].apply(r.points), r.applied);
    close(tfs[3].apply(r.points, { inverse: true }), r.appliedInverse);
    expect(RigidTransform.concatenate([tfs[0], [tfs[1], tfs[2]]])).toEqual(tfs.slice(0, 3));
  });

  it('keeps small rotations accurate', () => {
    const c = [1e-9, -2e-9, 1e-9, 1, 2, 3];
    close(RigidTransform.from_exp_coords(c).as_exp_coords(), c, 1e-15);
  });

  it('rejects bad input', () => {
    expect(() => RigidTransform.from_exp_coords([1, 2])).toThrow();
    expect(() => RigidTransform.from_exp_coords([1, 2, 3, 4, 5, NaN])).toThrow(RangeError);
    expect(() =>
      RigidTransform.from_matrix([
        [1, 0, 0, 0],
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 1, 1],
      ])
    ).toThrow(RangeError);
    expect(() => RigidTransform.mean([])).toThrow(RangeError);
    expect(() => RigidTransform.mean(tfs, [1, -1, 1, 1])).toThrow(RangeError);
    expect(() => tfs[0].pow(Infinity)).toThrow(RangeError);
  });
});

describe('RotationSpline (row 81)', () => {
  const r = ref.rotationSpline;
  const s = new RotationSpline(
    r.times,
    r.quat.map((q) => Rotation.from_quat(q))
  );

  it('matches scipy.spatial.transform.RotationSpline', () => {
    close(
      s.evaluate(r.at).map((x) => x.as_matrix()),
      r.matrix,
      1e-10
    );
    close(s.evaluate(r.at, 1), r.rate, 1e-9);
    close(s.evaluate(r.at, 2), r.acceleration, 1e-9);
    const two = new RotationSpline(
      [1, 3],
      r.quat.slice(0, 2).map((q) => Rotation.from_quat(q))
    );
    close(
      two.evaluate([1.5, 2.9]).map((x) => x.as_matrix()),
      r.two,
      1e-12
    );
    close(two.evaluate([1.5, 2.9], 1), r.twoRate, 1e-12);
    close(s.evaluate(0.3).as_matrix(), r.matrix[2], 1e-10);
  });

  it('rejects bad input', () => {
    const id = Rotation.identity();
    expect(() => new RotationSpline([0], [id])).toThrow(RangeError);
    expect(() => new RotationSpline([0, 0], [id, id])).toThrow(RangeError);
    expect(() => new RotationSpline([0, 1, 2], [id, id])).toThrow(RangeError);
    expect(() => new RotationSpline([0, NaN], [id, id])).toThrow(RangeError);
    expect(() => new RotationSpline([0, 1], [id, 3 as never])).toThrow(TypeError);
  });
});

describe('affine transforms', () => {
  it('ReflectionTransform mirrors in a plane (row 47)', () => {
    const r = ref.reflection;
    const t = ReflectionTransform(r.normal, r.point);
    close(
      r.points.map((p) => t.apply(p)),
      r.image
    );
    close(
      r.points.map((p) => t.apply(t.apply(p))),
      r.points
    );
    close(ReflectionTransform([0, 2]).apply([3, 4]), [3, -4]);
    expect(() => ReflectionTransform([0, 0])).toThrow(RangeError);
    expect(() => ReflectionTransform([1, NaN])).toThrow();
  });

  it('ShearingTransform shears by an angle (row 83)', () => {
    const r = ref.shear;
    const t = ShearingTransform(r.theta, r.direction, r.normal, r.point);
    close(
      r.points.map((p) => t.apply(p)),
      r.image
    );
    close(ShearingTransform(Math.PI / 4, [1, 0], [0, 1]).apply([1, 1]), [2, 1]);
    expect(() => ShearingTransform(0.1, [1, 0], [2, 0])).toThrow(RangeError);
    expect(() => ShearingTransform(Infinity, [1, 0], [0, 1])).toThrow(RangeError);
  });

  it('RescalingTransform maps ranges (row 76)', () => {
    const r = ref.rescale;
    const t = RescalingTransform(r.from as [number, number][], r.to as [number, number][]);
    close(
      r.points.map((p) => t.apply(p)),
      r.image
    );
    const u = RescalingTransform(r.from as [number, number][]);
    close(
      r.points.map((p) => u.apply(p)),
      r.unit
    );
    expect(() => RescalingTransform([[1, 1]])).toThrow(RangeError);
    expect(() =>
      RescalingTransform(
        [[0, 1]],
        [
          [0, 1],
          [0, 1],
        ]
      )
    ).toThrow(RangeError);
  });

  it('rollPitchYawAngles recovers fixed-axis angles (row 80)', () => {
    const r = ref.rollPitchYaw;
    close(
      r.matrix.map((m) => rollPitchYawAngles(m)),
      r.angles
    );
    close(
      r.zyxMatrix.map((m) => rollPitchYawAngles(m, [3, 2, 1])),
      r.angles
    );
    expect(() =>
      rollPitchYawAngles([
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, -1],
      ])
    ).toThrow(RangeError);
    expect(() =>
      rollPitchYawAngles([
        [1, 0],
        [0, 1],
      ])
    ).toThrow();
  });
});

describe('points', () => {
  it('midpoint and perpendicularBisector (rows 19, 33)', () => {
    close(midpoint([0, 1, 2], [2, 5, -2]), [1, 3, 0]);
    close(
      midpoint(
        Simplex([
          [1, 1],
          [3, 5],
        ])
      ),
      [2, 3]
    );
    expect(midpoint([1e308], [1.5e308])).toEqual([1.25e308]);
    const line = perpendicularBisector([0, 0], [4, 2]);
    for (const s of [-3, 0, 2.5]) expect(line.contains([2 - s, 1 + 2 * s])).toBe(true);
    expect(line.contains([2.1, 1])).toBe(false);
    const plane = perpendicularBisector([
      [0, 0, 0],
      [2, 2, 2],
    ]);
    expect(plane.contains([3, 0, 0])).toBe(true);
    expect(plane.contains([1, 1, 1.1])).toBe(false);
    expect(() => midpoint([1, 2], [1])).toThrow();
    expect(() => midpoint(InfiniteLine([0, 0], [1, 0]))).toThrow();
    expect(() => perpendicularBisector([1, 2], [1, 2])).toThrow(RangeError);
  });

  it('orientation tests are exact (rows 24, 40)', () => {
    const ccw = [
      [0, 0],
      [1, 0],
      [0, 1],
    ];
    expect(positivelyOrientedPoints(ccw)).toBe(true);
    expect(negativelyOrientedPoints(ccw)).toBe(false);
    expect(negativelyOrientedPoints([...ccw].reverse())).toBe(true);
    // One ulp off a line: the naive determinant evaluates to 0.
    const e = 2 ** -53;
    const near = [
      [0.5, 0.5],
      [12, 12],
      [24, 24 + 2 ** -48],
    ];
    expect(positivelyOrientedPoints(near)).toBe(true);
    expect(
      negativelyOrientedPoints([
        [0.5 + e, 0.5],
        [12, 12],
        [24, 24],
      ])
    ).toBe(true);
    const flat = [
      [0.1, 0.1],
      [0.2, 0.2],
      [0.3, 0.3],
    ];
    expect(positivelyOrientedPoints(flat) || negativelyOrientedPoints(flat)).toBe(false);
    expect(
      positivelyOrientedPoints([
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ])
    ).toBe(true);
    expect(() =>
      positivelyOrientedPoints([
        [0, 0],
        [1, 1],
      ])
    ).toThrow(RangeError);
    expect(() =>
      negativelyOrientedPoints([
        [0, NaN],
        [1, 1],
        [2, 2],
      ])
    ).toThrow();
  });

  it('nearestFunction matches scipy.spatial.cKDTree (row 21)', () => {
    const r = ref.nearest;
    const index = r.data.map((_, i) => i);
    for (const [p, want] of Object.entries(r.four)) {
      const f = nearestFunction(r.data, { values: index, distance: Number(p) });
      expect(r.query.map((q) => f(q, 4))).toEqual(want);
    }
    const f = nearestFunction(r.data, { values: index });
    expect(r.query.map((q) => f(q, Infinity, r.radius).sort((a, b) => a - b))).toEqual(r.within);
    const sum = nearestFunction(r.data, {
      values: index,
      distance: (a: readonly number[], b: readonly number[]) =>
        a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0),
    });
    expect(r.query.map((q) => sum(q, 4))).toEqual(r.four['1']);
    // Ties are all returned.
    expect(nearestFunction([[0], [2], [5]])([1])).toEqual([[0], [2]]);
    expect([f.size, f.dimension]).toEqual([60, 3]);
    expect(() => nearestFunction([])).toThrow(RangeError);
    expect(() => f([1, 2])).toThrow(RangeError);
    expect(() => f([1, 2, NaN])).toThrow();
    expect(() => nearestFunction(r.data, { values: [1] })).toThrow(RangeError);
  });

  it('normalizedSquaredEuclideanDistance (row 25)', () => {
    const r = ref.dissimilarity;
    close(normalizedSquaredEuclideanDistance(r.x, r.y), r.normalizedSquaredEuclidean);
    close(normalizedSquaredEuclideanDistance([1, 2, 3], [3, 2, 1]), 1);
    expect(normalizedSquaredEuclideanDistance([0.1, 0.1, 0.1], [5, 5, 5])).toBe(0);
    expect(normalizedSquaredEuclideanDistance([], [])).toBe(0);
    expect(normalizedSquaredEuclideanDistance([1, NaN], [1, 2])).toBeNaN();
    expect(() => normalizedSquaredEuclideanDistance([1], [1, 2])).toThrow(RangeError);
    expect(() => normalizedSquaredEuclideanDistance(['a'] as never, [1])).toThrow(TypeError);
  });
});

describe('rectangle (row 46)', () => {
  const r = ref.rectangle;
  const a = rectangle([0, 1, -1], [3, 4, 1]);
  const b = rectangle([6, 9, 5], [5, 2, 0.5]);

  it('matches scipy.spatial.Rectangle', () => {
    expect([a.mins, a.maxes, b.mins]).toEqual([
      [0, 1, -1],
      [3, 4, 1],
      [5, 2, 0.5],
    ]);
    close([a.volume(), a.measure()], [r.volume, r.volume]);
    close(
      [1, 2, 3].map((p) => a.minDistancePoint(r.point, p)),
      r.minPoint
    );
    close(
      [1, 2, 3].map((p) => a.maxDistancePoint(r.point, p)),
      r.maxPoint
    );
    close(
      [1, 2, 3].map((p) => a.minDistanceRectangle(b, p)),
      r.minRect
    );
    close(
      [1, 2, 3].map((p) => a.maxDistanceRectangle(b, p)),
      r.maxRect
    );
    const [less, greater] = a.split(1, 2.5);
    close([less.maxes, greater.mins], r.split);
  });

  it('has a unit default and rejects bad input', () => {
    expect(rectangle().maxes).toEqual([1, 1]);
    expect(rectangle([1, 2, 3]).maxes).toEqual([2, 3, 4]);
    expect(() => rectangle([0, 0], [1])).toThrow();
    expect(() => rectangle([0, NaN], [1, 1])).toThrow();
    expect(() => a.minDistancePoint(r.point, 0.5)).toThrow(RangeError);
  });
});
