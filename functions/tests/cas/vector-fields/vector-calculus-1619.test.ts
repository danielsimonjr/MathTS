/**
 * Issue #1619 rows 1, 6, 12, 16, 18, 19, 24-26, 29, 44-48: vector calculus.
 *
 * Oracle: SymPy derivatives and mpmath quadrature of the pulled-back integrands
 * (`../calculus/calculus-1619-ref.py`). Potentials are checked by the identities
 * `grad(potential) = F` and `curl(vectorPotential) = F`.
 */
import { describe, expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  ArcCurvature,
  Area,
  Ball,
  curl,
  Disk,
  divergence,
  hessian,
  jacobian,
  laplacian,
  LineIntegrate,
  NLineIntegrate,
  Normalize,
  NSurfaceIntegrate,
  potential,
  SurfaceIntegrate,
  TransformedField,
  vectorPotential,
  Volume,
} from '../../../src/index.js';
import { hessian as numericHessian } from '../../../src/numeric/elementwise-and-fitting/gradient-and-hessian.js';
import ref from '../calculus/calculus-1619-ref.json';
import { near, valueOf } from '../calculus/ref-1619.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

const V = ['x', 'y', 'z'];
const at = ref.vector.point;

describe('differential operators against SymPy', () => {
  const { field, scalar } = ref.vector;
  it('jacobian', () => {
    const J = jacobian(field, V) as string[][];
    J.forEach((r, i) => r.forEach((e, j) => near(valueOf(e, at), ref.vector.jacobian[i][j])));
    expect(jacobian(['x*y', 'x + y'], ['x', 'y'])).toEqual([
      ['y', 'x'],
      ['1', '1'],
    ]);
  });
  it('divergence, curl and laplacian', () => {
    near(valueOf(divergence(field, V) as string, at), ref.vector.divergence);
    (curl(field, V) as string[]).forEach((e, i) => near(valueOf(e, at), ref.vector.curl[i]));
    near(valueOf(laplacian(scalar, V) as string, at), ref.vector.laplacian);
  });
  it('hessian, symbolic and numeric', () => {
    const H = hessian(scalar, V);
    H.forEach((r, i) => r.forEach((e, j) => near(valueOf(e, at), ref.vector.hessian[i][j])));
    const n = hessian((v: number[]) => v[0] * v[0] * v[1], [1, 2]);
    // Central differences: absolute error about 1e-8
    [4, 2, 2, 0].forEach((e, i) => near(n.flat()[i], e, 1e-6));
    // The front door hands this call to the numeric definition unchanged
    const f = (v: number[]): number => Math.sin(v[0]) * v[1] ** 3;
    expect(hessian(f, [0.4, 1.7])).toEqual(numericHessian(f, [0.4, 1.7]));
    expect(hessian(f, [0.4, 1.7], 1e-3)).toEqual(numericHessian(f, [0.4, 1.7], 1e-3));
    // A matrix point keeps its storage
    const M = invokeRuntime(hessian, f, DenseMatrix.fromArray([[0.4], [1.7]]));
    expect(M).toBeInstanceOf(DenseMatrix);
  });
  it('rejects wrong input', () => {
    expect(() => invokeRuntime(hessian, 'x^2', [1, 2])).toThrow(TypeError);
    expect(() => curl(['x', 'y'], ['x', 'y'])).toThrow('exactly 3');
  });
});

describe('potentials', () => {
  it('potential: the gradient is the field', () => {
    const F = ['2*x*y + z', 'x^2 + cos(y)', 'x + exp(z)'];
    const p = potential(F, V) as string;
    const [g] = jacobian([p], V) as string[][];
    g.forEach((e, i) => near(valueOf(e, at), valueOf(F[i], at)));
    expect(potential(['y', '-x'], ['x', 'y'])).toBeNull();
    const q = potential(['x', 'y'], ['x', 'y'], [1, 2]) as string;
    near(valueOf(q, { x: 1, y: 2 }), 0);
  });
  it('vectorPotential: the curl is the field', () => {
    const F = ['x^2*y', '-1/2*y^2*x', '-x*y*z'];
    const A = vectorPotential(F, V) as string[];
    (curl(A, V) as string[]).forEach((e, i) => near(valueOf(e, at), valueOf(F[i], at)));
    expect(vectorPotential(['x', 'y', 'z'], V)).toBeNull();
  });
});

describe('ArcCurvature and Normalize', () => {
  it.each(ref.curvature)('curvature of $r', ({ r, t, value }) => {
    near(valueOf(ArcCurvature(r, 't'), { t }), value, 1e-11);
  });
  it('has the closed form of a circle and accepts a graph', () => {
    expect(ArcCurvature(['3*cos(t)', '3*sin(t)'], 't')).toBe('1 / 3');
    near(valueOf(ArcCurvature('x^2', 'x'), { x: 0.5 }), 2 / 2 ** 1.5);
    // A circle of radius 3 in polar coordinates
    near(valueOf(ArcCurvature('3', 't', 'Polar'), { t: 1 }), 1 / 3);
  });
  it('Normalize', () => {
    Normalize([3, 4]).forEach((v, i) => near(v, [0.6, 0.8][i]));
    expect(Normalize([0, 0])).toEqual([0, 0]);
    const [a, b] = Normalize(['a', 'b']).map((e) => valueOf(e, { a: 3, b: 4 }));
    near(a, 0.6);
    near(b, 0.8);
    expect(Normalize([1, -4], (v) => Math.max(...v.map(Math.abs)))).toEqual([0.25, -1]);
    expect(() => invokeRuntime(Normalize, 'x')).toThrow(TypeError);
  });
});

describe('line and surface integrals against mpmath', () => {
  const helix = { r: ['cos(t)', 'sin(t)', 't/2'], t: ['t', 0, '2*pi'] as const };
  const bowl = {
    r: ['u*cos(v)', 'u*sin(v)', 'u^2'],
    u: ['u', 0, 1] as const,
    v: ['v', 0, '2*pi'] as const,
  };
  it('LineIntegrate and NLineIntegrate', () => {
    near(valueOf(LineIntegrate('x^2 + z', V, helix)), ref.curve.scalar);
    near(valueOf(LineIntegrate(['y*z', 'x', 'y'], V, helix)), ref.curve.vector);
    near(NLineIntegrate('x^2 + z', V, helix), ref.curve.scalar, 1e-9);
    near(NLineIntegrate(['y*z', 'x', 'y'], V, helix), ref.curve.vector, 1e-9);
    expect(LineIntegrate(['-y', 'x'], ['x', 'y'], { type: 'circle', radius: 'R' })).toBe(
      '2 * pi * R^2'
    );
    near(
      valueOf(
        LineIntegrate(
          'x*y',
          ['x', 'y'],
          [
            [0, 0],
            [1, 1],
          ]
        )
      ),
      Math.SQRT2 / 3
    );
  });
  it('SurfaceIntegrate and NSurfaceIntegrate', () => {
    near(valueOf(SurfaceIntegrate('z', V, bowl)), ref.curve.surface);
    near(NSurfaceIntegrate('z', V, bowl), ref.curve.surface, 1e-9);
    near(valueOf(SurfaceIntegrate(['x', 'y', 'z'], V, bowl)), ref.curve.flux);
    near(NSurfaceIntegrate(['x', 'y', 'z'], V, bowl), ref.curve.flux, 1e-9);
    // Gauss: the flux of the position vector is 3 times the volume
    near(
      valueOf(SurfaceIntegrate(V, V, { type: 'sphere', radius: 2 })),
      3 * ((4 / 3) * Math.PI * 8)
    );
  });
  it('Area and Volume', () => {
    near(valueOf(Area(bowl)), ref.curve.paraboloidArea);
    const torus = {
      r: ['(3 + cos(v))*cos(u)', '(3 + cos(v))*sin(u)', 'sin(v)'],
      u: ['u', 0, '2*pi'] as const,
      v: ['v', 0, '2*pi'] as const,
    };
    near(valueOf(Area(torus)), ref.curve.torusArea);
    const disk = { r: ['r*cos(t)', 'r*sin(t)'], u: ['r', 0, 'R'], v: ['t', 0, '2*pi'] } as const;
    expect(Area(disk)).toBe('pi * R^2');
    near(Area(Disk([0, 0], 2)), 4 * Math.PI);
    // A cone with radius 2 and height 5
    const cone = {
      r: ['r*cos(t)', 'r*sin(t)', 'z'],
      u: ['z', 0, 5] as const,
      v: ['r', 0, '2*z/5'] as const,
      w: ['t', 0, '2*pi'] as const,
    };
    near(valueOf(Volume(cone)), ref.curve.coneVolume);
    near(Volume(Ball([0, 0, 0], 1)), (4 / 3) * Math.PI);
  });
  it('rejects wrong input', () => {
    expect(() => LineIntegrate('x', ['x', 'y'], [[0, 0]])).toThrow(RangeError);
    expect(() => LineIntegrate(['x'], ['x', 'y'], helix)).toThrow(RangeError);
  });
});

describe('TransformedField', () => {
  it('transforms scalars and vectors at a point', () => {
    const [x, y] = [0.8, -1.7];
    const r = Math.hypot(x, y);
    const t = Math.atan2(y, x);
    const s = TransformedField('Polar', 'Cartesian', 'r^2*cos(t)', ['r', 't'], ['x', 'y']);
    near(valueOf(s, { x, y }), r * r * Math.cos(t));
    // Components in the orthonormal basis: rotate (x^2, y) by -t
    const w = TransformedField('Cartesian', 'Polar', ['x^2', 'y'], ['x', 'y'], ['r', 't']);
    near(valueOf(w[0], { r, t }), x * x * Math.cos(t) + y * Math.sin(t));
    near(valueOf(w[1], { r, t }), -x * x * Math.sin(t) + y * Math.cos(t));
  });
  it('spherical coordinates: the position vector is radial', () => {
    const f = TransformedField('Cartesian', 'Spherical', V, V, ['r', 'a', 'b']);
    const p = { r: 1.3, a: 0.7, b: 2.1 };
    [1.3, 0, 0].forEach((e, i) => near(valueOf(f[i], p), e));
  });
});
