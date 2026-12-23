/**
 * Differential oracle tests for RectSphereBivariateSpline (#1642).
 *
 * Expected values are pinned from SciPy 1.14.1 by ./rect-sphere-ref.py: the C
 * translation of FITPACK in SciPy 1.18.1 returns NaN when the pole gradient is
 * free.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  RectSphereBivariateSpline,
  type RectSphereBivariateSplineOptions,
} from '../../../src/numeric/dierckx-splines/index.js';

interface Ref {
  data: { u: number[]; v: number[]; r: number[][]; uq: number[]; vq: number[] };
  rows: {
    options: RectSphereBivariateSplineOptions;
    s: number;
    tu: number[];
    tv: number[];
    fp: number;
    values: number[][];
  }[];
}

const ref = JSON.parse(
  readFileSync(new URL('./rect-sphere-ref.json', import.meta.url), 'utf8')
) as Ref;
const { data } = ref;

function close(got: readonly number[], want: readonly number[], tol: number): void {
  expect(got.length).toBe(want.length);
  const scale = Math.max(1, ...want.map(Math.abs));
  got.forEach((v, i) => {
    expect(Math.abs(v - want[i])).toBeLessThanOrEqual(tol * scale);
  });
}

describe('RectSphereBivariateSpline against SciPy', () => {
  it.each(ref.rows)('$options, s = $s', (row) => {
    const f = new RectSphereBivariateSpline(data.u, data.v, data.r, { ...row.options, s: row.s });
    const [tu, tv] = f.getKnots();
    close(tu, row.tu, 1e-12);
    close(tv, row.tv, 1e-12);
    close([f.getResidual()], [row.fp], 1e-9);
    close((f.evaluate(data.uq, data.vq) as number[][]).flat(), row.values.flat(), 1e-9);
  });
});
