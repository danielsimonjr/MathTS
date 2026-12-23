/**
 * Differential oracle tests for the scattered bivariate and spherical splines
 * of #1642: SmoothBivariateSpline, LSQBivariateSpline,
 * SmoothSphereBivariateSpline and LSQSphereBivariateSpline.
 *
 * Expected values are pinned from SciPy 1.18.1 by ./smooth-surfaces-ref.py.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  LSQBivariateSpline,
  LSQSphereBivariateSpline,
  SmoothBivariateSpline,
  SmoothSphereBivariateSpline,
} from '../../../src/numeric/dierckx-splines/index.js';

interface Ref {
  data: { x: number[]; y: number[]; z: number[]; w: number[]; xq: number[]; yq: number[] };
  smooth: {
    kx: number;
    ky: number;
    s: number;
    weighted: boolean;
    tx: number[];
    ty: number[];
    fp: number;
    ier: number;
    values: number[][];
  }[];
  lsq: {
    kx: number;
    ky: number;
    weighted: boolean;
    fp: number;
    values: number[][];
    c: number[];
  }[];
  lsqDeficient: { keep: number[]; fp: number; c: number[] };
  sphereData: {
    theta: number[];
    phi: number[];
    r: number[];
    w: number[];
    tq: number[];
    pq: number[];
  };
  smoothSphere: {
    s: number;
    weighted: boolean;
    tt: number[];
    tp: number[];
    fp: number;
    values: number[][];
  }[];
  lsqSphere: {
    tt: number[];
    tp: number[];
    weighted: boolean;
    fp: number;
    values: number[][];
    c: number[];
  }[];
}

const ref = JSON.parse(
  readFileSync(new URL('./smooth-surfaces-ref.json', import.meta.url), 'utf8')
) as Ref;
const { data, sphereData: ball } = ref;

function close(got: readonly number[], want: readonly number[], tol: number): void {
  expect(got.length).toBe(want.length);
  const scale = Math.max(1, ...want.map(Math.abs));
  got.forEach((v, i) => {
    expect(Math.abs(v - want[i])).toBeLessThanOrEqual(tol * scale);
  });
}

describe('SmoothBivariateSpline against SciPy', () => {
  it.each(ref.smooth)('kx = $kx, ky = $ky, s = $s, weighted $weighted', (row) => {
    const f = new SmoothBivariateSpline(data.x, data.y, data.z, {
      kx: row.kx,
      ky: row.ky,
      s: row.s,
      w: row.weighted ? data.w : undefined,
    });
    const [tx, ty] = f.getKnots();
    close(tx, row.tx, 1e-12);
    close(ty, row.ty, 1e-12);
    if (row.ier > 0) expect(f.ier).toBe(row.ier);
    else expect(f.ier).toBeLessThanOrEqual(0);
    close([f.getResidual()], [row.fp], 1e-9);
    close((f.evaluate(data.xq, data.yq) as number[][]).flat(), row.values.flat(), 1e-9);
  });
});

describe('LSQBivariateSpline against SciPy', () => {
  const bbox = [0, 2, -1, 1] as const;

  it.each(ref.lsq)('kx = $kx, ky = $ky, weighted $weighted', (row) => {
    const f = new LSQBivariateSpline(data.x, data.y, data.z, [0.6, 1.3], [-0.2, 0.4], {
      kx: row.kx,
      ky: row.ky,
      bbox,
      w: row.weighted ? data.w : undefined,
    });
    expect(f.rank).toBe(row.c.length);
    close(f.getCoeffs(), row.c, 1e-9);
    close([f.getResidual()], [row.fp], 1e-12);
    close((f.evaluate(data.xq, data.yq) as number[][]).flat(), row.values.flat(), 1e-10);
  });

  it('returns the minimum-norm solution of a rank-deficient system', () => {
    const want = ref.lsqDeficient;
    const take = (v: readonly number[]): number[] => want.keep.map((i) => v[i]);
    const f = new LSQBivariateSpline(
      take(data.x),
      take(data.y),
      take(data.z),
      [0.7, 1.2, 1.6],
      [-0.3, 0.2, 0.5],
      { bbox }
    );
    expect(f.rank).toBeLessThan(want.c.length);
    close([f.getResidual()], [want.fp], 1e-9);
    close(f.getCoeffs(), want.c, 1e-8);
  });
});

describe('spherical splines against SciPy', () => {
  it.each(ref.smoothSphere)('SmoothSphereBivariateSpline s = $s, weighted $weighted', (row) => {
    const f = new SmoothSphereBivariateSpline(ball.theta, ball.phi, ball.r, {
      s: row.s,
      w: row.weighted ? ball.w : undefined,
    });
    const [tt, tp] = f.getKnots();
    close(tt, row.tt, 1e-12);
    close(tp, row.tp, 1e-12);
    close([f.getResidual()], [row.fp], 1e-9);
    close((f.evaluate(ball.tq, ball.pq) as number[][]).flat(), row.values.flat(), 1e-9);
  });

  it.each(ref.lsqSphere)('LSQSphereBivariateSpline tt = $tt, weighted $weighted', (row) => {
    const f = new LSQSphereBivariateSpline(ball.theta, ball.phi, ball.r, row.tt, row.tp, {
      w: row.weighted ? ball.w : undefined,
    });
    close([f.getResidual()], [row.fp], 1e-12);
    close(f.getCoeffs(), row.c, 1e-9);
    close((f.evaluate(ball.tq, ball.pq) as number[][]).flat(), row.values.flat(), 1e-10);
  });
});
