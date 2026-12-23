import { expect } from 'vitest';
import {
  type ComplexPoint,
  type EvaluableSystem,
  type StateSpaceModel,
  evalfr,
  ss,
} from '../../src/index.js';

/** Transfer matrices at a list of points: one row per point, channels in column-major order. */
export interface PinnedResponse {
  re: number[] | number[][];
  im: number[] | number[][];
}

/** Complex numbers with separate real and imaginary lists. */
export interface PinnedComplex {
  re: number | number[];
  im: number | number[];
}

/** A scalar that `jsonencode` or NumPy wrote as `x`, `[x]` or `[[x]]`, as a matrix. */
export function asMatrix(
  v: number | readonly number[] | readonly (readonly number[])[]
): number[][] {
  if (typeof v === 'number') return [[v]];
  if (v.length > 0 && typeof v[0] === 'number') return [[...(v as readonly number[])]];
  return (v as readonly (readonly number[])[]).map((r) => [...r]);
}

/** A vector that Octave wrote as a row, a column or a scalar, as a column matrix. */
export function asColumn(
  v: number | readonly number[] | readonly (readonly number[])[]
): number[][] {
  return typeof v === 'number' ? [[v]] : v.map((e) => (typeof e === 'number' ? [e] : [...e]));
}

/** Points of a pinned complex list. */
export function points(z: PinnedComplex): ComplexPoint[] {
  const re = Array.isArray(z.re) ? z.re : [z.re];
  const im = Array.isArray(z.im) ? z.im : [z.im];
  return re.map((v, i) => ({ re: v, im: im[i] }));
}

/** Largest entry of a matrix, at least 1e-300. */
const scaleOf = (M: readonly (readonly number[])[]): number =>
  Math.max(1e-300, ...M.map((r) => Math.max(0, ...r.map(Math.abs))));

/** Compare matrices to a tolerance relative to the largest expected entry. */
export function expectMatrix(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly number[])[],
  tol = 1e-12
): void {
  expect(actual.length).toBe(expected.length);
  const bound = tol * scaleOf(expected);
  actual.forEach((r, i) => {
    expect(r.length).toBe(expected[i].length);
    r.forEach((v, j) => {
      if (Number.isFinite(expected[i][j])) {
        expect(Math.abs(v - expected[i][j]), `entry ${i}, ${j}: ${v}`).toBeLessThanOrEqual(bound);
      } else expect(v).toBe(expected[i][j]);
    });
  });
}

/** Compare numbers to a tolerance relative to the largest expected entry. */
export function expectVector(
  actual: readonly number[],
  expected: readonly number[],
  tol = 1e-12
): void {
  expectMatrix([actual], [expected], tol);
}

/** Compare two sets of complex numbers without regard to their order. */
export function expectPoints(
  actual: readonly ComplexPoint[],
  expected: readonly ComplexPoint[],
  tol = 1e-10
): void {
  expect(actual.length).toBe(expected.length);
  const left = [...actual];
  const scale = Math.max(1, ...expected.map((z) => Math.hypot(z.re, z.im)));
  for (const e of expected) {
    const d = left.map((a) => Math.hypot(a.re - e.re, a.im - e.im));
    const i = d.indexOf(Math.min(...d));
    expect(d[i], `closest value to ${e.re} + ${e.im}i`).toBeLessThanOrEqual(tol * scale);
    left.splice(i, 1);
  }
}

/** Compare the transfer matrix of a model with pinned values at sample points. */
export function expectResponse(
  sys: EvaluableSystem,
  at: PinnedComplex,
  expected: PinnedResponse,
  tol = 1e-11
): void {
  const re: number[][] = [];
  const im: number[][] = [];
  for (const s of points(at)) {
    const v = evalfr(sys, s);
    const H = Array.isArray(v) ? v : [[v]];
    const flat = H[0].flatMap((_, j) => H.map((r) => r[j]));
    re.push(flat.map((z) => z.re));
    im.push(flat.map((z) => z.im));
  }
  // Octave writes a single channel as a plain list.
  const wantRe = asColumn(expected.re);
  const wantIm = asColumn(expected.im);
  const scale = Math.max(scaleOf(wantRe), scaleOf(wantIm));
  const cmp = (a: number[][], e: number[][]): void => {
    expect(a.length).toBe(e.length);
    a.forEach((r, i) => {
      expect(r.length).toBe(e[i].length);
      r.forEach((v, j) => {
        expect(Math.abs(v - e[i][j]), `point ${i}, channel ${j}: ${v}`).toBeLessThanOrEqual(
          tol * scale
        );
      });
    });
  };
  cmp(re, wantRe);
  cmp(im, wantIm);
}

/** Check that two models have the same transfer matrix at a few points. */
export function expectSameSystem(
  a: EvaluableSystem,
  b: EvaluableSystem,
  tol = 1e-11,
  at: PinnedComplex = { re: [0, 0, 0.5, -0.2], im: [0.3, 2, 1.5, 0.9] }
): void {
  const re: number[][] = [];
  const im: number[][] = [];
  for (const s of points(at)) {
    const v = evalfr(b, s);
    const H = Array.isArray(v) ? v : [[v]];
    const flat = H[0].flatMap((_, j) => H.map((r) => r[j]));
    re.push(flat.map((z) => z.re));
    im.push(flat.map((z) => z.im));
  }
  expectResponse(a, at, { re, im }, tol);
}

/** State-space model of a pinned plant. */
export function plantModel(p: {
  a: number[][];
  b: number[] | number[][];
  c: number[] | number[][];
  d: number | number[][];
  dt?: number;
}): StateSpaceModel {
  const n = p.a.length;
  const c = asMatrix(p.c);
  return ss(p.a, asColumn(p.b), c[0].length === n ? c : asColumn(p.c), asMatrix(p.d), p.dt ?? 0);
}
