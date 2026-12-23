/**
 * Differential oracle tests for the smoothing curves of #1642:
 * generate_knots, make_splrep, make_splprep, splprep, make_lsq_spline and
 * make_smoothing_spline.
 *
 * Expected values are pinned from SciPy 1.18.1 by ./smoothing-curves-ref.py.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  generate_knots,
  make_lsq_spline,
  make_smoothing_spline,
  make_splprep,
  make_splrep,
  splprep,
  BSplineCurve,
} from '../../../src/numeric/dierckx-splines/index.js';

interface Ref {
  data: {
    x: number[];
    y: number[];
    w: number[];
    xp: number[];
    yp: number[];
    q: number[];
    curve: number[][];
    loop: number[][];
  };
  generateKnots: { data: 'open' | 'periodic'; k: number; s: number; knots: number[][] }[];
  makeSplrep: {
    data: 'open' | 'periodic';
    k: number;
    s: number;
    weighted: boolean;
    t: number[];
    values: number[];
    d1: number[];
  }[];
  makeSplprep: { k: number; s: number; t: number[]; u: number[]; values: number[][] }[];
  splprep: {
    k: number;
    s: number;
    per: 0 | 1;
    t: number[];
    fp: number;
    ier: number;
    u: number[];
    values: number[][];
  }[];
  splprepTask: { t: number[]; fp: number; ier: number; c: number[][] };
  makeLsqSpline: { k: number; weighted: boolean; t: number[]; c: number[] }[];
  makeSmoothingSpline: {
    lam: number | null;
    weighted: boolean;
    t: number[];
    values: number[];
    d2: number[];
  }[];
}

const ref = JSON.parse(
  readFileSync(new URL('./smoothing-curves-ref.json', import.meta.url), 'utf8')
) as Ref;
const { data } = ref;
const UQ = [0, 0.13, 0.4, 0.77, 1];

function close(got: readonly number[], want: readonly number[], tol: number): void {
  expect(got.length).toBe(want.length);
  const scale = Math.max(1, ...want.map(Math.abs));
  got.forEach((v, i) => {
    expect(Math.abs(v - want[i])).toBeLessThanOrEqual(tol * scale);
  });
}

const pick = (name: 'open' | 'periodic'): [number[], number[]] =>
  name === 'open' ? [data.x, data.y] : [data.xp, data.yp];
const boundary = (name: 'open' | 'periodic'): 'periodic' | undefined =>
  name === 'open' ? undefined : 'periodic';

describe('generate_knots against SciPy', () => {
  it.each(ref.generateKnots)('$data data, k = $k, s = $s', (row) => {
    const [x, y] = pick(row.data);
    const got = generate_knots(x, y, { k: row.k, s: row.s, bc_type: boundary(row.data) });
    expect(got.length).toBe(row.knots.length);
    row.knots.forEach((t, i) => close(got[i], t, 1e-14));
  });
});

describe('make_splrep against SciPy', () => {
  it.each(ref.makeSplrep)('$data data, k = $k, s = $s, weighted $weighted', (row) => {
    const [x, y] = pick(row.data);
    const spl = make_splrep(x, y, {
      k: row.k,
      s: row.s,
      w: row.weighted ? data.w : undefined,
      bc_type: boundary(row.data),
    });
    close(spl.t, row.t, 1e-14);
    close(spl.evaluate(data.q), row.values, 1e-9);
    close(spl.evaluate(data.q, 1), row.d1, 1e-9);
  });
});

describe('make_splprep and splprep against SciPy', () => {
  it.each(ref.makeSplprep)('make_splprep k = $k, s = $s', (row) => {
    const { spl, u } = make_splprep(data.curve, { k: row.k, s: row.s });
    expect(spl).toBeInstanceOf(BSplineCurve);
    close(u, row.u, 1e-14);
    close(spl.t, row.t, 1e-14);
    close(spl.evaluate(UQ).flat(), row.values.flat(), 1e-9);
  });

  it.each(ref.splprep)('splprep k = $k, s = $s, per = $per', (row) => {
    const out = splprep(row.per === 1 ? data.loop : data.curve, {
      k: row.k,
      s: row.s,
      per: row.per === 1,
    });
    close(out.u, row.u, 1e-14);
    close(out.tck.t, row.t, 1e-14);
    expect(out.ier).toBe(row.ier);
    close([out.fp], [row.fp], 1e-9);
    const curve = new BSplineCurve(out.tck.t, out.tck.c, out.tck.k, row.per === 1);
    close(curve.evaluate(UQ).flat(), row.values.flat(), 1e-9);
  });

  it('splprep task = -1 is the least-squares spline on the given knots', () => {
    const want = ref.splprepTask;
    const out = splprep(data.curve.slice(0, 2), { task: -1, t: want.t });
    close([out.fp], [want.fp], 1e-12);
    want.c.forEach((c, i) => close(out.tck.c[i], c, 1e-11));
  });
});

describe('make_lsq_spline against SciPy', () => {
  it.each(ref.makeLsqSpline)('k = $k, weighted $weighted', (row) => {
    const spl = make_lsq_spline(data.x, data.y, row.t, row.k, row.weighted ? data.w : undefined);
    close(spl.c, row.c, 1e-11);
  });
});

describe('make_smoothing_spline against SciPy', () => {
  it.each(ref.makeSmoothingSpline)('lam = $lam, weighted $weighted', (row) => {
    const spl = make_smoothing_spline(
      data.x,
      data.y,
      row.weighted ? data.w : undefined,
      row.lam ?? undefined
    );
    // With lam = null both sides search for the GCV minimum. A minimum found from
    // function values has a relative accuracy of about 1e-8.
    const tol = row.lam === null ? 1e-6 : 1e-9;
    close(spl.evaluate(data.q), row.values, tol);
    close(spl.evaluate(data.q, 2), row.d2, tol);
  });
});
