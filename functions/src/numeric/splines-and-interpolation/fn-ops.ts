/**
 * MATLAB Curve Fitting Toolbox `fn*` spline manipulation suite:
 * - {@link fnval} — evaluate any spline form (`pp`, `pp2d`, `B-`, `B-2d`, `rp`, `rB`, `st`, `PPoly`, `BSpline`, `BPoly`)
 * - {@link fnbrk} — inspect parts or restrict a spline to a subinterval
 * - {@link fnchg} — modify metadata/dimension/interval of a spline
 * - {@link fn2fm} — convert between `pp`, `B-`, `rp`, and `rB` forms
 * - {@link fncmb} — scalar scaling, linear combination, arithmetic (`+`, `-`, `*`), and matrix transforms
 * - {@link fnder} — differentiate univariate or multivariate splines
 * - {@link fndir} — directional derivative of multivariate splines
 * - {@link fnint} — indefinite integration of univariate splines
 * - {@link fnjmp} — jump discontinuities `f(x+) - f(x-)` at given sites
 * - {@link fnmin} — exact global minimum and minimizer over an interval
 * - {@link fnrfn} — exact break/knot refinement (Taylor shift for `pp`, Boehm insertion for `B-`)
 * - {@link fntlr} — Taylor derivatives `[f(x), f'(x), ..., f^(dorder-1)(x)]`
 * - {@link fnxtr} — order-`k` polynomial extrapolation outside the basic interval
 * - {@link fnzeros} — find all real zeros on an interval
 *
 * @packageDocumentation
 */

import {
  assertFiniteArray,
  assertFiniteScalar,
  bracketSegment,
  hornerDesc,
  isNumericSequence,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from './helpers.js';
import {
  PPoly,
  evalPPForm2DScalar,
  mkpp,
  ppval,
  type ExtrapolateMode,
  type PPForm,
  type PPForm2D,
} from './ppoly.js';
import { BPoly } from './bpoly.js';
import { BSpline, type BForm, type BForm2D } from './bspline-ops.js';
import { differentiateSTForm, evalSTPoint } from './tpaps-rbf.js';
import { rpmak, rsmak, type RBForm, type RPForm, type SplineForm } from './matlab-forms.js';

/** Result of {@link fnmin}: minimum value and location. */
export interface FnMinResult {
  /** Minimum value attained on the interval. */
  minval: number;
  /** Coordinate where the minimum is attained. */
  minsite: number;
}

/** Extract component `r` (`0 <= r < pp.dim`) from a `PPForm` as a scalar `PPoly`. */
function ppComponentToPPoly(pp: PPForm, comp: number): PPoly {
  const m = pp.pieces;
  const k = pp.order;
  const c: number[][] = Array.from({ length: k }, (_, r) => {
    const row = new Array<number>(m);
    for (let i = 0; i < m; i++) {
      row[i] = pp.coefs[i * pp.dim + comp][r];
    }
    return row;
  });
  return new PPoly(c, pp.breaks, pp.extrapolate ?? true);
}

/** Pack scalar `PPoly` components sharing identical breaks into a `PPForm`. */
function ppolysToPPForm(polys: readonly PPoly[], extrapolate?: ExtrapolateMode): PPForm {
  const dim = polys.length;
  const breaks = [...polys[0].x];
  const pieces = breaks.length - 1;
  const order = Math.max(...polys.map((p) => p.order));
  const coefs: number[][] = [];
  for (let i = 0; i < pieces; i++) {
    for (let d = 0; d < dim; d++) {
      const p = polys[d];
      const pad = order - p.order;
      const row = new Array<number>(order).fill(0);
      for (let r = 0; r < p.order; r++) {
        row[pad + r] = p.c[r][i];
      }
      coefs.push(row);
    }
  }
  return {
    form: 'pp',
    breaks,
    coefs,
    pieces,
    order,
    dim,
    extrapolate: extrapolate ?? polys[0].extrapolate,
  };
}

/** Extract component `r` of a `BForm` as a scalar `BSpline`. */
function bFormComponentToBSpline(bf: BForm, comp: number): BSpline {
  const k = bf.order - 1;
  const row =
    bf.dim === 1 && !Array.isArray(bf.coefs[0])
      ? (bf.coefs as number[])
      : (bf.coefs as number[][])[comp];
  return new BSpline(bf.knots, row, k, true);
}

/** Pack scalar `BSpline` components (with identical knots & degree) into a `BForm`. */
function bsplinesToBForm(splines: readonly BSpline[]): BForm {
  const dim = splines.length;
  const knots = [...splines[0].t];
  const order = splines[0].k + 1;
  const num = splines[0].c.length;
  const coefs: number[] | number[][] = dim === 1 ? [...splines[0].c] : splines.map((s) => [...s.c]);
  return {
    form: 'B-',
    knots,
    coefs,
    number: num,
    order,
    dim,
  };
}

/** Normalize any univariate polynomial/B-spline form to `PPForm`. */
function toUnivariatePPForm(f: SplineForm, fnName: string): PPForm {
  if (f instanceof PPoly) return f.toPPForm();
  if (f instanceof BSpline) return f.toPPoly().toPPForm();
  if (f instanceof BPoly) return f.toPowerBasis().toPPForm();
  if (f.form === 'pp') return f;
  if (f.form === 'B-') {
    const polys: PPoly[] = [];
    for (let d = 0; d < f.dim; d++) {
      polys.push(bFormComponentToBSpline(f, d).toPPoly());
    }
    return ppolysToPPForm(polys);
  }
  throw new TypeError(`${fnName}: form '${f.form}' cannot be converted to univariate pp-form`);
}

/** Taylor-shift polynomial `coeffsDesc` (descending powers of `u`) to `u = shift + v`. */
function shiftPolyDesc(coeffsDesc: readonly number[], shift: number): number[] {
  const k = coeffsDesc.length;
  if (shift === 0) return [...coeffsDesc];
  // Synthetic division repeated k times gives Taylor coefficients at `shift`
  const work = [...coeffsDesc];
  const out = new Array<number>(k);
  for (let m = k - 1; m >= 0; m--) {
    for (let j = 1; j <= m; j++) {
      work[j] = work[j - 1] * shift + work[j];
    }
    out[m] = work[m];
  }
  return out;
}

/** Multiply two descending-power polynomials. */
function polyMulDesc(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      out[i + j] += a[i] * b[j];
    }
  }
  return out;
}

/** Differentiate a descending-power polynomial once. */
function polyDerivDesc(a: readonly number[]): number[] {
  const k = a.length;
  if (k <= 1) return [0];
  const out = new Array<number>(k - 1);
  for (let i = 0; i < k - 1; i++) {
    out[i] = a[i] * (k - 1 - i);
  }
  return out;
}

/** Add two descending-power polynomials (`scaleA * a + scaleB * b`). */
function polyLinCombDesc(
  a: readonly number[],
  scaleA: number,
  b: readonly number[],
  scaleB: number
): number[] {
  const k = Math.max(a.length, b.length);
  const padA = k - a.length;
  const padB = k - b.length;
  const out = new Array<number>(k);
  for (let i = 0; i < k; i++) {
    const va = i >= padA ? a[i - padA] : 0;
    const vb = i >= padB ? b[i - padB] : 0;
    out[i] = scaleA * va + scaleB * vb;
  }
  return out;
}

/** Merge two strictly increasing breakpoint sequences into a unique sorted union. */
function mergeSortedUnique(a: readonly number[], b: readonly number[], tol = 1e-12): number[] {
  const merged = [...a, ...b].sort((u, v) => u - v);
  const out: number[] = [];
  for (const v of merged) {
    if (out.length === 0 || Math.abs(v - out[out.length - 1]) > tol * Math.max(1, Math.abs(v))) {
      out.push(v);
    }
  }
  return out;
}

/** Refine a `PPForm` onto a superset of breakpoints `newBreaks`. */
function refinePPFormToBreaks(pp: PPForm, allBreaks: readonly number[]): PPForm {
  const newPieces = allBreaks.length - 1;
  const dim = pp.dim;
  const order = pp.order;
  const newCoefs: number[][] = [];
  for (let i = 0; i < newPieces; i++) {
    const mid = 0.5 * (allBreaks[i] + allBreaks[i + 1]);
    const origIdx = bracketSegment(pp.breaks, mid);
    const shift = allBreaks[i] - pp.breaks[origIdx];
    for (let d = 0; d < dim; d++) {
      const origRow = pp.coefs[origIdx * dim + d];
      newCoefs.push(shiftPolyDesc(origRow, shift));
    }
  }
  return {
    form: 'pp',
    breaks: [...allBreaks],
    coefs: newCoefs,
    pieces: newPieces,
    order,
    dim,
    extrapolate: pp.extrapolate,
  };
}

/** Evaluate a `BForm2D` at scalar point `(qx, qy)`. */
function evalBForm2DScalar(bf: BForm2D, qx: number, qy: number): number {
  if (Number.isNaN(qx) || Number.isNaN(qy)) return NaN;
  const [tx, ty] = bf.knots;
  const [nx] = bf.number;
  const [ox, oy] = bf.order;
  const kx = ox - 1;
  const ky = oy - 1;
  // Evaluate along y for each x-basis index, then along x
  const yVals = new Array<number>(nx);
  for (let ix = 0; ix < nx; ix++) {
    const splY = new BSpline(ty, bf.coefs[ix], ky, true);
    yVals[ix] = splY.evaluate(qy);
  }
  const splX = new BSpline(tx, yVals, kx, true);
  return splX.evaluate(qx);
}

/** Evaluate an `RPForm` at scalar `x`. */
function evalRPFormScalar(rp: RPForm, x: number): number | number[] {
  if (Number.isNaN(x)) {
    return rp.dim === 1 ? NaN : new Array<number>(rp.dim).fill(NaN);
  }
  const idx = bracketSegment(rp.breaks, x);
  const dx = x - rp.breaks[idx];
  const stride = rp.dim + 1;
  const denom = hornerDesc(rp.coefs[idx * stride + rp.dim], dx);
  if (rp.dim === 1) {
    const num = hornerDesc(rp.coefs[idx * stride], dx);
    return num / denom;
  }
  const out = new Array<number>(rp.dim);
  for (let d = 0; d < rp.dim; d++) {
    out[d] = hornerDesc(rp.coefs[idx * stride + d], dx) / denom;
  }
  return out;
}

/** Evaluate an `RBForm` at scalar `x`. */
function evalRBFormScalar(rb: RBForm, x: number): number | number[] {
  if (Number.isNaN(x)) {
    return rb.dim === 1 ? NaN : new Array<number>(rb.dim).fill(NaN);
  }
  const k = rb.order - 1;
  const denomSpl = new BSpline(rb.knots, rb.coefs[rb.dim], k, true);
  const denom = denomSpl.evaluate(x);
  if (rb.dim === 1) {
    const numSpl = new BSpline(rb.knots, rb.coefs[0], k, true);
    return numSpl.evaluate(x) / denom;
  }
  const out = new Array<number>(rb.dim);
  for (let d = 0; d < rb.dim; d++) {
    const numSpl = new BSpline(rb.knots, rb.coefs[d], k, true);
    out[d] = numSpl.evaluate(x) / denom;
  }
  return out;
}

/**
 * Evaluate any spline form (`pp`, `pp2d`, `B-`, `B-2d`, `rp`, `rB`, `st`, `PPoly`, `BSpline`,
 * `BPoly`) at scalar, array, or grid coordinates, matching MATLAB `fnval(f, x)`.
 *
 * @param f - Spline structure or object
 * @param x - Evaluation point(s): scalar, 1-D vector, 2-D `[xs, ys]` grid pair, or `[m, d]` points
 * @returns Evaluated value(s)
 *
 * @example
 * const pp = csapi([0, 1, 2, 3], [0, 1, 4, 9]);
 * fnval(pp, 1.5); // 2.25
 */
export function fnval(
  f: SplineForm,
  x:
    | number
    | SplineVectorInput
    | readonly [number, number]
    | readonly [SplineVectorInput, SplineVectorInput]
    | readonly (readonly number[])[]
): number | number[] | number[][] {
  if (f instanceof PPoly || f instanceof BSpline || f instanceof BPoly) {
    if (typeof x === 'number') return f.evaluate(x);
    return f.evaluate(toNumericArray('fnval', x, 'x'));
  }

  switch (f.form) {
    case 'pp': {
      if (typeof x === 'number') return ppval(f, x);
      return ppval(f, toNumericArray('fnval', x, 'x'));
    }

    case 'pp2d': {
      if (
        Array.isArray(x) &&
        x.length === 2 &&
        typeof x[0] === 'number' &&
        typeof x[1] === 'number'
      ) {
        return evalPPForm2DScalar(f, x[0], x[1]);
      }
      if (
        Array.isArray(x) &&
        x.length === 2 &&
        isNumericSequence(x[0]) &&
        isNumericSequence(x[1])
      ) {
        const xs = toNumericArray('fnval', x[0], 'x[0]');
        const ys = toNumericArray('fnval', x[1], 'x[1]');
        return xs.map((qx) => ys.map((qy) => evalPPForm2DScalar(f, qx, qy)));
      }
      const pts = toNumericMatrix('fnval', x, 'x');
      return pts.map((p) => evalPPForm2DScalar(f, p[0], p[1]));
    }

    case 'B-': {
      const splines = Array.from({ length: f.dim }, (_, d) => bFormComponentToBSpline(f, d));
      if (typeof x === 'number') {
        return f.dim === 1 ? splines[0].evaluate(x) : splines.map((s) => s.evaluate(x));
      }
      const pts = toNumericArray('fnval', x, 'x');
      if (f.dim === 1) return splines[0].evaluate(pts);
      return pts.map((q) => splines.map((s) => s.evaluate(q)));
    }

    case 'B-2d': {
      if (
        Array.isArray(x) &&
        x.length === 2 &&
        typeof x[0] === 'number' &&
        typeof x[1] === 'number'
      ) {
        return evalBForm2DScalar(f, x[0], x[1]);
      }
      if (
        Array.isArray(x) &&
        x.length === 2 &&
        isNumericSequence(x[0]) &&
        isNumericSequence(x[1])
      ) {
        const xs = toNumericArray('fnval', x[0], 'x[0]');
        const ys = toNumericArray('fnval', x[1], 'x[1]');
        return xs.map((qx) => ys.map((qy) => evalBForm2DScalar(f, qx, qy)));
      }
      const pts = toNumericMatrix('fnval', x, 'x');
      return pts.map((p) => evalBForm2DScalar(f, p[0], p[1]));
    }

    case 'rp': {
      if (typeof x === 'number') return evalRPFormScalar(f, x);
      const pts = toNumericArray('fnval', x, 'x');
      if (f.dim === 1) return pts.map((q) => evalRPFormScalar(f, q) as number);
      return pts.map((q) => evalRPFormScalar(f, q) as number[]);
    }

    case 'rB': {
      if (typeof x === 'number') return evalRBFormScalar(f, x);
      const pts = toNumericArray('fnval', x, 'x');
      if (f.dim === 1) return pts.map((q) => evalRBFormScalar(f, q) as number);
      return pts.map((q) => evalRBFormScalar(f, q) as number[]);
    }

    case 'st': {
      if (typeof x === 'number') {
        return evalSTPoint(f, [x]);
      }
      if (Array.isArray(x) && x.length > 0 && typeof x[0] === 'number') {
        const pt = toNumericArray('fnval', x, 'x');
        return evalSTPoint(f, pt);
      }
      const pts = toNumericMatrix('fnval', x, 'x');
      if (f.dim === 1) return pts.map((p) => evalSTPoint(f, p) as number);
      return pts.map((p) => evalSTPoint(f, p) as number[]);
    }
  }
}

/**
 * Convert a spline between forms (`'pp'`, `'B-'` / `'sp'`, `'rp'`, `'rB'`), matching MATLAB `fn2fm(f, form)`.
 *
 * @param f - Input spline form or object
 * @param targetForm - Target form identifier (`'pp'`, `'B-'`, `'sp'`, `'rp'`, or `'rB'`)
 * @returns Converted spline in the requested form
 *
 * @example
 * const bf = fn2fm(csapi([0, 1, 2, 3], [0, 1, 4, 9]), 'B-');
 */
export function fn2fm(f: SplineForm, targetForm: 'pp'): PPForm;
export function fn2fm(f: SplineForm, targetForm: 'B-' | 'sp'): BForm;
export function fn2fm(f: SplineForm, targetForm: 'rp'): RPForm;
export function fn2fm(f: SplineForm, targetForm: 'rB'): RBForm;
export function fn2fm(
  f: SplineForm,
  targetForm: 'pp' | 'B-' | 'sp' | 'rp' | 'rB'
): PPForm | BForm | RPForm | RBForm {
  if (targetForm === 'pp') {
    const pp = toUnivariatePPForm(f, 'fn2fm');
    return {
      form: 'pp',
      breaks: [...pp.breaks],
      coefs: pp.coefs.map((r) => [...r]),
      pieces: pp.pieces,
      order: pp.order,
      dim: pp.dim,
      extrapolate: pp.extrapolate,
    };
  }

  if (targetForm === 'B-' || targetForm === 'sp') {
    if (f instanceof BSpline) return f.toBForm();
    if (!(f instanceof PPoly) && !(f instanceof BPoly) && f.form === 'B-') {
      return {
        form: 'B-',
        knots: [...f.knots],
        coefs: Array.isArray(f.coefs[0])
          ? (f.coefs as number[][]).map((r) => [...r])
          : [...(f.coefs as number[])],
        number: f.number,
        order: f.order,
        dim: f.dim,
      };
    }
    const pp = toUnivariatePPForm(f, 'fn2fm');
    const splines: BSpline[] = [];
    for (let d = 0; d < pp.dim; d++) {
      splines.push(BSpline.fromPowerBasis(ppComponentToPPoly(pp, d)));
    }
    // Unify knots across components if vector-valued
    if (splines.length > 1) {
      let commonT = [...splines[0].t];
      for (let d = 1; d < splines.length; d++) {
        // Insert any knots present in component d with higher multiplicity
        for (const kn of splines[d].t) {
          const countCommon = commonT.filter((v) => Math.abs(v - kn) <= 1e-12).length;
          const countD = splines[d].t.filter((v) => Math.abs(v - kn) <= 1e-12).length;
          for (let add = countCommon; add < countD; add++) commonT.push(kn);
        }
        commonT.sort((a, b) => a - b);
      }
      const unified = splines.map((s) => {
        let cur = s;
        for (const kn of commonT) {
          const curCount = cur.t.filter((v) => Math.abs(v - kn) <= 1e-12).length;
          const targetCount = commonT.filter((v) => Math.abs(v - kn) <= 1e-12).length;
          if (curCount < targetCount) {
            cur = cur.insertKnot(kn, targetCount - curCount);
          }
        }
        return cur;
      });
      return bsplinesToBForm(unified);
    }
    return bsplinesToBForm(splines);
  }

  if (targetForm === 'rp') {
    if (!(f instanceof PPoly) && !(f instanceof BSpline) && !(f instanceof BPoly)) {
      if (f.form === 'rp') {
        return rpmak(
          f.breaks,
          f.coefs.map((r) => [...r]),
          f.dim
        );
      }
      if (f.form === 'rB') {
        const k = f.order - 1;
        const homPolys = f.coefs.map((row) => new BSpline(f.knots, row, k, true).toPPoly());
        const homPP = ppolysToPPForm(homPolys);
        return rpmak(homPP.breaks, homPP.coefs, f.dim);
      }
    }
    const pp = toUnivariatePPForm(f, 'fn2fm');
    const unitDenom = new Array<number>(pp.order).fill(0);
    unitDenom[pp.order - 1] = 1;
    const homCoefs: number[][] = [];
    for (let i = 0; i < pp.pieces; i++) {
      for (let d = 0; d < pp.dim; d++) {
        homCoefs.push([...pp.coefs[i * pp.dim + d]]);
      }
      homCoefs.push([...unitDenom]);
    }
    return rpmak(pp.breaks, homCoefs, pp.dim);
  }

  if (targetForm === 'rB') {
    if (!(f instanceof PPoly) && !(f instanceof BSpline) && !(f instanceof BPoly)) {
      if (f.form === 'rB') {
        return rsmak(
          f.knots,
          f.coefs.map((r) => [...r])
        );
      }
      if (f.form === 'rp') {
        const homPP: PPForm = {
          form: 'pp',
          breaks: f.breaks,
          coefs: f.coefs,
          pieces: f.pieces,
          order: f.order,
          dim: f.dim + 1,
        };
        const bf = fn2fm(homPP, 'B-');
        const mat = Array.isArray(bf.coefs[0]) ? (bf.coefs as number[][]) : [bf.coefs as number[]];
        return rsmak(bf.knots, mat);
      }
    }
    const bf = fn2fm(f, 'B-');
    const numRows =
      bf.dim === 1 && !Array.isArray(bf.coefs[0])
        ? [bf.coefs as number[]]
        : (bf.coefs as number[][]);
    const weights = new Array<number>(bf.number).fill(1);
    return rsmak(bf.knots, [...numRows.map((r) => [...r]), weights]);
  }

  throw new RangeError(`fn2fm: unsupported target form '${String(targetForm)}'`);
}

/**
 * Inspect parts of a spline structure or restrict it to a subinterval (`fnbrk`),
 * matching MATLAB `fnbrk(f, part)`.
 *
 * @param f - Spline structure or object
 * @param part - Part name (`'form'`, `'breaks'`, `'coefs'`, `'pieces'`, `'order'`, `'dim'`,
 *   `'knots'`, `'number'`, `'interval'`, `'centers'`, `'type'`) OR subinterval `[a, b]`
 * @returns Requested part or restricted spline
 *
 * @example
 * const pp = csapi([0, 1, 2, 3], [0, 1, 4, 9]);
 * fnbrk(pp, 'interval'); // [0, 3]
 * fnbrk(pp, 'pieces'); // 3
 */
export function fnbrk(f: SplineForm, part?: string | readonly [number, number]): unknown {
  // Subinterval restriction: fnbrk(f, [a, b])
  if (Array.isArray(part)) {
    if (part.length !== 2) {
      throw new RangeError('fnbrk: restriction interval must be [a, b]');
    }
    const a = assertFiniteScalar('fnbrk', part[0], 'interval[0]');
    const b = assertFiniteScalar('fnbrk', part[1], 'interval[1]');
    if (!(b > a)) {
      throw new RangeError('fnbrk: restriction interval requires b > a');
    }
    const pp = toUnivariatePPForm(f, 'fnbrk');
    const refined = fnrfn(pp, [a, b]) as PPForm;
    const tol = 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
    const keptBreaks: number[] = [];
    const keptCoefs: number[][] = [];
    for (let i = 0; i < refined.pieces; i++) {
      const x0 = refined.breaks[i];
      const x1 = refined.breaks[i + 1];
      if (x0 >= a - tol && x1 <= b + tol) {
        if (keptBreaks.length === 0) keptBreaks.push(x0);
        keptBreaks.push(x1);
        for (let d = 0; d < refined.dim; d++) {
          keptCoefs.push([...refined.coefs[i * refined.dim + d]]);
        }
      }
    }
    if (keptBreaks.length < 2) {
      // Pure extrapolation interval outside original domain
      const poly = refinePPFormToBreaks(pp, [a, b]);
      return poly;
    }
    const restricted: PPForm = {
      form: 'pp',
      breaks: keptBreaks,
      coefs: keptCoefs,
      pieces: keptBreaks.length - 1,
      order: refined.order,
      dim: refined.dim,
      extrapolate: refined.extrapolate,
    };
    if (
      !(f instanceof PPoly) &&
      !(f instanceof BPoly) &&
      (f instanceof BSpline || f.form === 'B-')
    ) {
      return fn2fm(restricted, 'B-');
    }
    return restricted;
  }

  const normalized =
    f instanceof PPoly
      ? f.toPPForm()
      : f instanceof BSpline
        ? f.toBForm()
        : f instanceof BPoly
          ? f.toPowerBasis().toPPForm()
          : f;

  if (part === undefined) {
    return normalized;
  }

  const key = (part as string).toLowerCase();
  if (key === 'form' || key === 'f') return normalized.form;
  if (key === 'dim' || key === 'dimension' || key === 'd') return normalized.dim;
  if (key === 'coefs' || key === 'coefficients' || key === 'c') return normalized.coefs;

  if (normalized.form === 'pp' || normalized.form === 'rp') {
    if (key === 'breaks' || key === 'b') return [...normalized.breaks];
    if (key === 'pieces' || key === 'l') return normalized.pieces;
    if (key === 'order' || key === 'k') return normalized.order;
    if (key === 'interval' || key === 'interv' || key === 'in' || key === 'basic interval') {
      return [normalized.breaks[0], normalized.breaks[normalized.breaks.length - 1]];
    }
  } else if (normalized.form === 'pp2d') {
    if (key === 'breaks' || key === 'b') return normalized.breaks.map((v) => [...v]);
    if (key === 'pieces' || key === 'l') return [...normalized.pieces];
    if (key === 'order' || key === 'k') return [...normalized.order];
    if (key === 'interval' || key === 'interv' || key === 'in') {
      return [
        [normalized.breaks[0][0], normalized.breaks[0][normalized.breaks[0].length - 1]],
        [normalized.breaks[1][0], normalized.breaks[1][normalized.breaks[1].length - 1]],
      ];
    }
  } else if (normalized.form === 'B-' || normalized.form === 'rB') {
    if (key === 'knots' || key === 't') return [...normalized.knots];
    if (key === 'number' || key === 'n') return normalized.number;
    if (key === 'order' || key === 'k') return normalized.order;
    if (key === 'interval' || key === 'interv' || key === 'in' || key === 'basic interval') {
      return [normalized.knots[0], normalized.knots[normalized.knots.length - 1]];
    }
  } else if (normalized.form === 'B-2d') {
    if (key === 'knots' || key === 't') return normalized.knots.map((v) => [...v]);
    if (key === 'number' || key === 'n') return [...normalized.number];
    if (key === 'order' || key === 'k') return [...normalized.order];
    if (key === 'interval' || key === 'interv' || key === 'in') {
      return [
        [normalized.knots[0][0], normalized.knots[0][normalized.knots[0].length - 1]],
        [normalized.knots[1][0], normalized.knots[1][normalized.knots[1].length - 1]],
      ];
    }
  } else if (normalized.form === 'st') {
    if (key === 'centers' || key === 'ce') return normalized.centers.map((p) => [...p]);
    if (key === 'ncenters') return normalized.ncenters;
    if (key === 'number' || key === 'n') return normalized.number;
    if (key === 'type' || key === 'ty') return normalized.type;
    if (key === 'interval' || key === 'interv' || key === 'in') {
      return normalized.interv.map(([a, b]) => [a, b]);
    }
  }

  throw new RangeError(`fnbrk: unknown part '${String(part)}' for form '${normalized.form}'`);
}

/**
 * Change a modifiable field of a spline structure (`fnchg`), matching MATLAB `fnchg(f, part, value)`.
 *
 * @param f - Input spline structure
 * @param part - Field name (`'dim'` / `'dimension'`, `'interval'` / `'interv'`, `'coefs'`, `'extrapolate'`)
 * @param value - Replacement value
 * @returns Updated spline copy
 */
export function fnchg(f: SplineForm, part: string, value: unknown): SplineForm {
  const key = part.toLowerCase();
  const base =
    f instanceof PPoly
      ? f.toPPForm()
      : f instanceof BSpline
        ? f.toBForm()
        : f instanceof BPoly
          ? f.toPowerBasis().toPPForm()
          : f;

  if (key === 'dim' || key === 'dimension' || key === 'dz') {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new RangeError('fnchg: dimension must be a positive integer');
    }
    return { ...base, dim: value };
  }

  if (key === 'extrapolate' && base.form === 'pp') {
    if (value !== true && value !== false && value !== 'periodic') {
      throw new TypeError("fnchg: extrapolate must be boolean or 'periodic'");
    }
    return { ...base, extrapolate: value };
  }

  if ((key === 'interval' || key === 'interv') && base.form === 'st') {
    const pairs = toNumericMatrix('fnchg', value, 'interv');
    if (pairs.length !== base.interv.length || pairs.some((p) => p.length !== 2)) {
      throw new RangeError('fnchg: interv shape mismatch for st-form');
    }
    return {
      ...base,
      interv: pairs.map(([a, b]) => [a, b]),
    };
  }

  if (key === 'coefs' || key === 'c') {
    if (base.form === 'pp') {
      return mkpp(base.breaks, toNumericMatrix('fnchg', value, 'coefs'), base.dim);
    }
    if (base.form === 'B-') {
      if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'number') {
        const arr = toNumericArray('fnchg', value, 'coefs');
        return { ...base, coefs: arr, number: arr.length, dim: 1 };
      }
      const mat = toNumericMatrix('fnchg', value, 'coefs');
      return { ...base, coefs: mat, number: mat[0].length, dim: mat.length };
    }
  }

  throw new RangeError(`fnchg: cannot change part '${part}' on form '${base.form}'`);
}

/**
 * Combine or scale spline functions (`fncmb`), matching MATLAB `fncmb`.
 *
 * Supported call signatures:
 * - `fncmb(f, scalar)` — scalar multiple `scalar * f`
 * - `fncmb(f, matrix)` — linear transform `A * f` of a vector-valued spline
 * - `fncmb(f, '+' | '-' | '*', g)` — pointwise sum, difference, or product of two splines
 * - `fncmb(f, a, g, b)` — linear combination `a * f + b * g`
 *
 * @param f - First spline
 * @param second - Scalar, transform matrix, binary operator (`'+'` | `'-'` | `'*'`), or scale `a`
 * @param g - Optional second spline
 * @param b - Optional scalar weight for `g` in `a * f + b * g`
 * @returns Combined {@link PPForm}
 *
 * @example
 * const s = fncmb(pp1, '+', pp2);
 * const p = fncmb(pp1, '*', pp2);
 */
export function fncmb(
  f: SplineForm,
  second: number | '+' | '-' | '*' | readonly (readonly number[])[],
  g?: SplineForm,
  b?: number
): PPForm {
  const ppF = toUnivariatePPForm(f, 'fncmb');

  // Binary operator: fncmb(f, '+' | '-' | '*', g)
  if (second === '+' || second === '-' || second === '*') {
    if (g === undefined) {
      throw new TypeError(`fncmb: operator '${second}' requires a second spline`);
    }
    const ppG = toUnivariatePPForm(g, 'fncmb');
    if (ppF.dim !== ppG.dim) {
      throw new RangeError(`fncmb: spline dimensions must match (${ppF.dim} vs ${ppG.dim})`);
    }
    const breaks = mergeSortedUnique(ppF.breaks, ppG.breaks);
    const rf = refinePPFormToBreaks(ppF, breaks);
    const rg = refinePPFormToBreaks(ppG, breaks);
    const pieces = breaks.length - 1;
    const dim = rf.dim;

    if (second === '+' || second === '-') {
      const sign = second === '+' ? 1 : -1;
      const outOrder = Math.max(rf.order, rg.order);
      const coefs: number[][] = [];
      for (let i = 0; i < pieces; i++) {
        for (let d = 0; d < dim; d++) {
          const sum = polyLinCombDesc(rf.coefs[i * dim + d], 1, rg.coefs[i * dim + d], sign);
          const pad = outOrder - sum.length;
          coefs.push(pad > 0 ? [...new Array<number>(pad).fill(0), ...sum] : sum);
        }
      }
      return {
        form: 'pp',
        breaks,
        coefs,
        pieces,
        order: outOrder,
        dim,
      };
    }

    // Pointwise polynomial product '*'
    const outOrder = rf.order + rg.order - 1;
    const coefs: number[][] = [];
    for (let i = 0; i < pieces; i++) {
      for (let d = 0; d < dim; d++) {
        coefs.push(polyMulDesc(rf.coefs[i * dim + d], rg.coefs[i * dim + d]));
      }
    }
    return {
      form: 'pp',
      breaks,
      coefs,
      pieces,
      order: outOrder,
      dim,
    };
  }

  // Linear combination fncmb(f, a, g, b) or scalar scaling fncmb(f, a)
  if (typeof second === 'number') {
    const aVal = assertFiniteScalar('fncmb', second, 'scale');
    if (g === undefined) {
      return {
        form: 'pp',
        breaks: [...ppF.breaks],
        coefs: ppF.coefs.map((row) => row.map((v) => aVal * v)),
        pieces: ppF.pieces,
        order: ppF.order,
        dim: ppF.dim,
        extrapolate: ppF.extrapolate,
      };
    }
    const bVal = b === undefined ? 1 : assertFiniteScalar('fncmb', b, 'b');
    const ppG = toUnivariatePPForm(g, 'fncmb');
    if (ppF.dim !== ppG.dim) {
      throw new RangeError(`fncmb: spline dimensions must match (${ppF.dim} vs ${ppG.dim})`);
    }
    const breaks = mergeSortedUnique(ppF.breaks, ppG.breaks);
    const rf = refinePPFormToBreaks(ppF, breaks);
    const rg = refinePPFormToBreaks(ppG, breaks);
    const pieces = breaks.length - 1;
    const dim = rf.dim;
    const outOrder = Math.max(rf.order, rg.order);
    const coefs: number[][] = [];
    for (let i = 0; i < pieces; i++) {
      for (let d = 0; d < dim; d++) {
        const comb = polyLinCombDesc(rf.coefs[i * dim + d], aVal, rg.coefs[i * dim + d], bVal);
        const pad = outOrder - comb.length;
        coefs.push(pad > 0 ? [...new Array<number>(pad).fill(0), ...comb] : comb);
      }
    }
    return { form: 'pp', breaks, coefs, pieces, order: outOrder, dim };
  }

  // Matrix linear transform A * f(x)
  const A = toNumericMatrix('fncmb', second, 'matrix');
  if (A.length === 0 || A[0].length !== ppF.dim) {
    throw new RangeError(
      `fncmb: matrix column count (${A[0]?.length ?? 0}) must match spline dim (${ppF.dim})`
    );
  }
  const outDim = A.length;
  const coefs: number[][] = [];
  for (let i = 0; i < ppF.pieces; i++) {
    for (let r = 0; r < outDim; r++) {
      const row = new Array<number>(ppF.order).fill(0);
      for (let c = 0; c < ppF.dim; c++) {
        const weight = A[r][c];
        const src = ppF.coefs[i * ppF.dim + c];
        for (let k = 0; k < ppF.order; k++) {
          row[k] += weight * src[k];
        }
      }
      coefs.push(row);
    }
  }
  return {
    form: 'pp',
    breaks: [...ppF.breaks],
    coefs,
    pieces: ppF.pieces,
    order: ppF.order,
    dim: outDim,
    extrapolate: ppF.extrapolate,
  };
}

/**
 * Differentiate a spline form (`fnder`), matching MATLAB `fnder(f, dorder)`.
 *
 * Supports univariate `PPForm`, `BForm`, `RPForm`, `RBForm`, `PPoly`, `BSpline`, `BPoly`,
 * as well as 2-D `PPForm2D`, `BForm2D`, and `STForm` with `dorder = [dx, dy]`.
 * Negative `dorder` delegates to {@link fnint}.
 *
 * @param f - Input spline
 * @param dorder - Derivative order (integer default `1`, or `[dx, dy]` for bivariate forms)
 * @returns Differentiated spline
 *
 * @example
 * const dpp = fnder(csapi([0, 1, 2, 3], [0, 1, 4, 9]), 1);
 * fnval(dpp, 1.5); // ~3
 */
export function fnder(f: SplineForm, dorder: number | readonly [number, number] = 1): SplineForm {
  if (Array.isArray(dorder)) {
    if (dorder.length !== 2) {
      throw new RangeError('fnder: 2-D derivative order must be [dx, dy]');
    }
    const dx = dorder[0];
    const dy = dorder[1];
    if (!Number.isInteger(dx) || !Number.isInteger(dy) || dx < 0 || dy < 0) {
      throw new RangeError('fnder: derivative orders [dx, dy] must be non-negative integers');
    }
    if (!(f instanceof PPoly) && !(f instanceof BSpline) && !(f instanceof BPoly)) {
      if (f.form === 'st') {
        if (dx === 0 && dy === 0) return f;
        if (dx === 1 && dy === 0) return differentiateSTForm(f, 0);
        if (dx === 0 && dy === 1) return differentiateSTForm(f, 1);
        throw new RangeError(
          'fnder: st-form supports only first partial derivatives [1, 0] or [0, 1]'
        );
      }
      if (f.form === 'pp2d') {
        const [px, py] = f.pieces;
        const [ox, oy] = f.order;
        const newOx = Math.max(1, ox - dx);
        const newOy = Math.max(1, oy - dy);
        const newCoefs: number[][][][] = Array.from({ length: px }, (_, ix) =>
          Array.from({ length: py }, (_, iy) =>
            Array.from({ length: newOx }, (_, rx) =>
              Array.from({ length: newOy }, (_, ry) => {
                if (dx >= ox || dy >= oy) return 0;
                let fx = 1;
                const powX = ox - 1 - rx;
                for (let s = 0; s < dx; s++) fx *= powX - s;
                let fy = 1;
                const powY = oy - 1 - ry;
                for (let s = 0; s < dy; s++) fy *= powY - s;
                return f.coefs[ix][iy][rx][ry] * fx * fy;
              })
            )
          )
        );
        return {
          form: 'pp2d',
          breaks: [[...f.breaks[0]], [...f.breaks[1]]],
          coefs: newCoefs,
          pieces: [px, py],
          order: [newOx, newOy],
          dim: f.dim,
        };
      }
      if (f.form === 'B-2d') {
        // Differentiate along y rows, then along x columns
        let tx = [...f.knots[0]];
        let ty = [...f.knots[1]];
        let kx = f.order[0] - 1;
        let ky = f.order[1] - 1;
        let mat = f.coefs.map((row) => [...row]);
        if (dy > 0) {
          const nextRows: number[][] = [];
          let newTy = ty;
          let newKy = ky;
          for (let ix = 0; ix < mat.length; ix++) {
            const dSpl = new BSpline(ty, mat[ix], ky, true).derivative(dy);
            nextRows.push([...dSpl.c]);
            newTy = [...dSpl.t];
            newKy = dSpl.k;
          }
          mat = nextRows;
          ty = newTy;
          ky = newKy;
        }
        if (dx > 0) {
          const ny = mat[0].length;
          let newTx = tx;
          let newKx = kx;
          const cols: number[][] = [];
          for (let iy = 0; iy < ny; iy++) {
            const col = mat.map((row) => row[iy]);
            const dSpl = new BSpline(tx, col, kx, true).derivative(dx);
            cols.push([...dSpl.c]);
            newTx = [...dSpl.t];
            newKx = dSpl.k;
          }
          const nx = cols[0].length;
          mat = Array.from({ length: nx }, (_, ix) => cols.map((c) => c[ix]));
          tx = newTx;
          kx = newKx;
        }
        return {
          form: 'B-2d',
          knots: [tx, ty],
          coefs: mat,
          number: [mat.length, mat[0].length],
          order: [kx + 1, ky + 1],
          dim: f.dim,
        };
      }
    }
    throw new TypeError('fnder: 2-D derivative order requires a 2-D spline form');
  }

  if (typeof dorder !== 'number' || !Number.isInteger(dorder)) {
    throw new RangeError('fnder: dorder must be an integer');
  }
  if (dorder < 0) {
    let curr: SplineForm = f;
    for (let s = 0; s < -dorder; s++) {
      curr = fnint(curr);
    }
    return curr;
  }
  if (f instanceof PPoly) return f.derivative(dorder);
  if (f instanceof BSpline) return f.derivative(dorder);
  if (f instanceof BPoly) return f.derivative(dorder);

  if (f.form === 'pp') {
    const polys = Array.from({ length: f.dim }, (_, d) =>
      ppComponentToPPoly(f, d).derivative(dorder)
    );
    return ppolysToPPForm(polys, f.extrapolate);
  }

  if (f.form === 'B-') {
    const splines = Array.from({ length: f.dim }, (_, d) =>
      bFormComponentToBSpline(f, d).derivative(dorder)
    );
    return bsplinesToBForm(splines);
  }

  if (f.form === 'rp' || f.form === 'rB') {
    let rp: RPForm = f.form === 'rp' ? f : fn2fm(f, 'rp');
    for (let step = 0; step < dorder; step++) {
      const stride = rp.dim + 1;
      const newCoefs: number[][] = [];
      let outOrder = 1;
      const rawPieces: number[][][] = [];
      for (let i = 0; i < rp.pieces; i++) {
        const D = rp.coefs[i * stride + rp.dim];
        const Dp = polyDerivDesc(D);
        const D2 = polyMulDesc(D, D);
        const pieceRows: number[][] = [];
        for (let d = 0; d < rp.dim; d++) {
          const N = rp.coefs[i * stride + d];
          const Np = polyDerivDesc(N);
          // Quotient rule: (N' * D - N * D') / D^2
          const num = polyLinCombDesc(polyMulDesc(Np, D), 1, polyMulDesc(N, Dp), -1);
          pieceRows.push(num);
          if (num.length > outOrder) outOrder = num.length;
        }
        pieceRows.push(D2);
        if (D2.length > outOrder) outOrder = D2.length;
        rawPieces.push(pieceRows);
      }
      for (const rows of rawPieces) {
        for (const r of rows) {
          const pad = outOrder - r.length;
          newCoefs.push(pad > 0 ? [...new Array<number>(pad).fill(0), ...r] : r);
        }
      }
      rp = rpmak(rp.breaks, newCoefs, rp.dim);
    }
    return f.form === 'rB' ? fn2fm(rp, 'rB') : rp;
  }

  throw new TypeError(`fnder: unsupported spline form '${f.form}'`);
}

/**
 * Compute the directional derivative of a spline (`fndir`), matching MATLAB `fndir(f, directions)`.
 *
 * For a 2-D spline `f(x, y)` and direction `[ux, uy]`, computes `ux * df/dx + uy * df/dy`.
 * For a 1-D spline `f(x)` and scalar direction `u`, computes `u * f'(x)`.
 *
 * @param f - Input spline (`PPForm`, `PPForm2D`, `BForm`, `BForm2D`, `STForm`, `PPoly`, `BSpline`)
 * @param direction - Direction scalar (1-D) or vector `[ux, uy]` (2-D)
 * @returns Directional derivative spline
 */
export function fndir(f: SplineForm, direction: number | SplineVectorInput): SplineForm {
  if (typeof direction === 'number') {
    const u = assertFiniteScalar('fndir', direction, 'direction');
    return fncmb(fnder(f, 1), u);
  }
  const dir = toNumericArray('fndir', direction, 'direction');
  assertFiniteArray('fndir', dir, 'direction');
  if (dir.length === 1) {
    return fncmb(fnder(f, 1), dir[0]);
  }
  if (dir.length !== 2) {
    throw new RangeError(`fndir: expected 1-D or 2-D direction vector, got length ${dir.length}`);
  }
  const [ux, uy] = dir;

  if (!(f instanceof PPoly) && !(f instanceof BSpline) && !(f instanceof BPoly)) {
    if (f.form === 'pp2d') {
      const dfdx = fnder(f, [1, 0]) as PPForm2D;
      const dfdy = fnder(f, [0, 1]) as PPForm2D;
      const [px, py] = f.pieces;
      const ox = Math.max(dfdx.order[0], dfdy.order[0]);
      const oy = Math.max(dfdx.order[1], dfdy.order[1]);
      const padXx = ox - dfdx.order[0];
      const padXy = oy - dfdx.order[1];
      const padYx = ox - dfdy.order[0];
      const padYy = oy - dfdy.order[1];
      const coefs: number[][][][] = Array.from({ length: px }, (_, ix) =>
        Array.from({ length: py }, (_, iy) =>
          Array.from({ length: ox }, (_, rx) =>
            Array.from({ length: oy }, (_, ry) => {
              const vx =
                rx >= padXx && ry >= padXy ? dfdx.coefs[ix][iy][rx - padXx][ry - padXy] : 0;
              const vy =
                rx >= padYx && ry >= padYy ? dfdy.coefs[ix][iy][rx - padYx][ry - padYy] : 0;
              return ux * vx + uy * vy;
            })
          )
        )
      );
      return {
        form: 'pp2d',
        breaks: [[...f.breaks[0]], [...f.breaks[1]]],
        coefs,
        pieces: [px, py],
        order: [ox, oy],
        dim: f.dim,
      };
    }

    if (f.form === 'B-2d') {
      // Convert to pp2d? Or convert each B-2d partial derivative to common pp2d
      // Evaluate via pp2d conversion of tensor product:
      const [tx, ty] = f.knots;
      const [ox, oy] = f.order;
      const kx = ox - 1;
      const ky = oy - 1;
      // Convert rows along y to PPoly, then columns along x to PPoly -> exact PPForm2D
      const yPPs = f.coefs.map((row) => new BSpline(ty, row, ky, true).toPPoly());
      const by = yPPs[0].x;
      const py = yPPs[0].pieces;
      const xSamplePP = new BSpline(tx, new Array<number>(f.number[0]).fill(0), kx, true).toPPoly();
      const bx = xSamplePP.x;
      const px = xSamplePP.pieces;
      const coefs: number[][][][] = Array.from({ length: px }, () =>
        Array.from({ length: py }, () =>
          Array.from({ length: ox }, () => new Array<number>(oy).fill(0))
        )
      );
      for (let iy = 0; iy < py; iy++) {
        for (let ry = 0; ry < oy; ry++) {
          const col = yPPs.map((p) => p.c[ry][iy]);
          const xPP = new BSpline(tx, col, kx, true).toPPoly();
          for (let ix = 0; ix < px; ix++) {
            for (let rx = 0; rx < ox; rx++) {
              coefs[ix][iy][rx][ry] = xPP.c[rx][ix];
            }
          }
        }
      }
      const pp2d: PPForm2D = {
        form: 'pp2d',
        breaks: [bx, by],
        coefs,
        pieces: [px, py],
        order: [ox, oy],
        dim: f.dim,
      };
      return fndir(pp2d, dir);
    }

    if (f.form === 'st') {
      if (Math.abs(uy) === 0 && ux !== 0) {
        const dxSt = differentiateSTForm(f, 0);
        const scaled = Array.isArray(dxSt.coefs[0])
          ? (dxSt.coefs as number[][]).map((r) => r.map((v) => ux * v))
          : (dxSt.coefs as number[]).map((v) => ux * v);
        return { ...dxSt, coefs: scaled };
      }
      if (Math.abs(ux) === 0 && uy !== 0) {
        const dySt = differentiateSTForm(f, 1);
        const scaled = Array.isArray(dySt.coefs[0])
          ? (dySt.coefs as number[][]).map((r) => r.map((v) => uy * v))
          : (dySt.coefs as number[]).map((v) => uy * v);
        return { ...dySt, coefs: scaled };
      }
      throw new RangeError(
        'fndir: general non-axis directional derivative of st-form is not closed in st-form'
      );
    }
  }

  throw new TypeError('fndir: unsupported spline form for 2-D directional derivative');
}

/**
 * Compute the indefinite integral of a univariate spline (`fnint`), matching MATLAB `fnint(f, value)`.
 *
 * The resulting spline satisfies `F'(x) = f(x)` and `F(a) = value` at the left endpoint `a`
 * of the basic interval (default `value = 0`).
 *
 * @param f - Input univariate spline (`PPForm`, `BForm`, `PPoly`, `BSpline`, `BPoly`)
 * @param value - Optional integration constant at the left endpoint (scalar or vector of length `dim`)
 * @returns Antiderivative spline
 *
 * @example
 * const F = fnint(csapi([0, 1, 2], [0, 1, 4]));
 * fnval(F, 2); // integral over [0, 2]
 */
export function fnint(
  f: SplineForm,
  value: number | SplineVectorInput = 0
): PPForm | BForm | PPoly | BSpline | BPoly {
  const shiftVec = (dim: number): number[] => {
    if (typeof value === 'number') {
      const v = assertFiniteScalar('fnint', value, 'value');
      return new Array<number>(dim).fill(v);
    }
    const arr = toNumericArray('fnint', value, 'value');
    assertFiniteArray('fnint', arr, 'value');
    if (arr.length !== dim) {
      throw new RangeError(`fnint: constant vector length (${arr.length}) must match dim (${dim})`);
    }
    return arr;
  };

  if (f instanceof PPoly) {
    const anti = f.antiderivative(1);
    const v0 = shiftVec(1)[0];
    if (v0 !== 0) {
      const lastRow = anti.c.length - 1;
      for (let i = 0; i < anti.pieces; i++) anti.c[lastRow][i] += v0;
    }
    return anti;
  }

  if (f instanceof BSpline) {
    const anti = f.antiderivative(1);
    const v0 = shiftVec(1)[0];
    if (v0 !== 0) {
      return new BSpline(
        anti.t,
        anti.c.map((c) => c + v0),
        anti.k,
        anti.extrapolate
      );
    }
    return anti;
  }

  if (f instanceof BPoly) {
    const anti = f.antiderivative(1);
    const v0 = shiftVec(1)[0];
    if (v0 !== 0) {
      for (let r = 0; r < anti.c.length; r++) {
        for (let i = 0; i < anti.pieces; i++) anti.c[r][i] += v0;
      }
    }
    return anti;
  }

  if (f.form === 'pp') {
    const v = shiftVec(f.dim);
    const polys = Array.from({ length: f.dim }, (_, d) => {
      const anti = ppComponentToPPoly(f, d).antiderivative(1);
      if (v[d] !== 0) {
        const lastRow = anti.c.length - 1;
        for (let i = 0; i < anti.pieces; i++) anti.c[lastRow][i] += v[d];
      }
      return anti;
    });
    return ppolysToPPForm(polys);
  }

  if (f.form === 'B-') {
    const v = shiftVec(f.dim);
    const splines = Array.from({ length: f.dim }, (_, d) => {
      const anti = bFormComponentToBSpline(f, d).antiderivative(1);
      if (v[d] !== 0) {
        return new BSpline(
          anti.t,
          anti.c.map((c) => c + v[d]),
          anti.k,
          anti.extrapolate
        );
      }
      return anti;
    });
    return bsplinesToBForm(splines);
  }

  throw new TypeError(`fnint: unsupported spline form '${f.form}'`);
}

/**
 * Compute jump discontinuities `f(x+) - f(x-)` of a univariate spline at sites `x` (`fnjmp`),
 * matching MATLAB `fnjmp(f, x)`.
 *
 * @param f - Input univariate spline
 * @param x - Single evaluation site or vector of sites
 * @returns Jump value(s) `f(x+) - f(x-)`
 *
 * @example
 * const step = mkpp([0, 1, 2], [[0], [5]]);
 * fnjmp(step, 1); // 5
 */
export function fnjmp(f: SplineForm, x: number): number | number[];
export function fnjmp(f: SplineForm, x: SplineVectorInput): number[] | number[][];
export function fnjmp(
  f: SplineForm,
  x: number | SplineVectorInput
): number | number[] | number[][] {
  const pp = toUnivariatePPForm(f, 'fnjmp');
  const breaks = pp.breaks;
  const pieces = pp.pieces;
  const dim = pp.dim;

  const evalJumpScalar = (q: number): number | number[] => {
    if (Number.isNaN(q)) return dim === 1 ? NaN : new Array<number>(dim).fill(NaN);
    // Find if q matches an interior breakpoint
    let matchIdx = -1;
    for (let i = 1; i < pieces; i++) {
      if (Math.abs(q - breaks[i]) <= 1e-13 * Math.max(1, Math.abs(breaks[i]))) {
        matchIdx = i;
        break;
      }
    }
    if (matchIdx < 0) {
      return dim === 1 ? 0 : new Array<number>(dim).fill(0);
    }
    const dxLeft = breaks[matchIdx] - breaks[matchIdx - 1];
    if (dim === 1) {
      const leftVal = hornerDesc(pp.coefs[matchIdx - 1], dxLeft);
      const rightVal = pp.coefs[matchIdx][pp.order - 1];
      return rightVal - leftVal;
    }
    const out = new Array<number>(dim);
    for (let d = 0; d < dim; d++) {
      const leftVal = hornerDesc(pp.coefs[(matchIdx - 1) * dim + d], dxLeft);
      const rightVal = pp.coefs[matchIdx * dim + d][pp.order - 1];
      out[d] = rightVal - leftVal;
    }
    return out;
  };

  if (typeof x === 'number') return evalJumpScalar(x);
  const pts = toNumericArray('fnjmp', x, 'x');
  if (dim === 1) return pts.map((q) => evalJumpScalar(q) as number);
  return pts.map((q) => evalJumpScalar(q) as number[]);
}

/**
 * Find the global minimum value and minimizer of a scalar univariate spline on an interval
 * (`fnmin`), matching MATLAB `[minval, minsite] = fnmin(f, interv)`.
 *
 * Evaluates all interior stationary points (real roots of `f'`), all breakpoints inside the
 * interval, and both endpoints to find the exact minimum to machine precision.
 *
 * @param f - Scalar univariate spline
 * @param interv - Optional `[a, b]` search interval (default: basic interval of `f`)
 * @returns `{ minval, minsite }`
 *
 * @example
 * const pp = csapi([-2, -1, 0, 1, 2], [4, 1, 0, 1, 4]);
 * fnmin(pp); // { minval: ~0, minsite: ~0 }
 */
export function fnmin(f: SplineForm, interv?: readonly [number, number]): FnMinResult {
  const pp = toUnivariatePPForm(f, 'fnmin');
  if (pp.dim !== 1) {
    throw new RangeError('fnmin: only scalar (dim === 1) splines are supported');
  }
  const poly = PPoly.fromPPForm(pp);
  let a = pp.breaks[0];
  let b = pp.breaks[pp.breaks.length - 1];
  if (interv !== undefined) {
    if (interv.length !== 2) {
      throw new RangeError('fnmin: interv must be [a, b]');
    }
    a = assertFiniteScalar('fnmin', interv[0], 'interv[0]');
    b = assertFiniteScalar('fnmin', interv[1], 'interv[1]');
    if (a > b) {
      const tmp = a;
      a = b;
      b = tmp;
    }
  }

  const candidates: number[] = [a, b];
  for (const br of pp.breaks) {
    if (br > a && br < b) candidates.push(br);
  }
  const deriv = poly.derivative(1);
  const critRoots = deriv.roots(true, true);
  for (const r of critRoots) {
    if (r >= a && r <= b) candidates.push(r);
  }

  let bestSite = candidates[0];
  let bestVal = poly.evaluate(bestSite, 0, true);
  for (let i = 1; i < candidates.length; i++) {
    const s = candidates[i];
    const v = poly.evaluate(s, 0, true);
    if (v < bestVal) {
      bestVal = v;
      bestSite = s;
    }
  }
  return { minval: bestVal, minsite: bestSite };
}

/**
 * Refine a spline by inserting additional breakpoints (for `pp`-form) or knots (for `B-`-form)
 * without changing the represented function (`fnrfn`), matching MATLAB `fnrfn(f, add)`.
 *
 * @param f - Input spline (`PPForm`, `PPoly`, `BForm`, or `BSpline`)
 * @param add - Additional breakpoint(s) or knot(s) to insert
 * @returns Refined spline in the same form as `f`
 *
 * @example
 * const refined = fnrfn(csapi([0, 1, 2], [0, 1, 4]), [0.5, 1.5]);
 */
export function fnrfn(
  f: SplineForm,
  add: number | SplineVectorInput
): PPForm | PPoly | BForm | BSpline {
  const addPts =
    typeof add === 'number'
      ? [assertFiniteScalar('fnrfn', add, 'add')]
      : toNumericArray('fnrfn', add, 'add');
  assertFiniteArray('fnrfn', addPts, 'add');
  if (addPts.length === 0) {
    if (f instanceof PPoly || f instanceof BSpline) return f;
    if (!(f instanceof BPoly) && (f.form === 'pp' || f.form === 'B-')) return f;
  }

  if (f instanceof PPoly) {
    const merged = mergeSortedUnique(f.x, addPts);
    return PPoly.fromPPForm(refinePPFormToBreaks(f.toPPForm(), merged));
  }

  if (f instanceof BSpline) {
    let curr = f;
    for (const kn of addPts) {
      curr = curr.insertKnot(kn, 1);
    }
    return curr;
  }

  if (!(f instanceof BPoly)) {
    if (f.form === 'pp') {
      const merged = mergeSortedUnique(f.breaks, addPts);
      return refinePPFormToBreaks(f, merged);
    }
    if (f.form === 'B-') {
      const splines = Array.from({ length: f.dim }, (_, d) => {
        let s = bFormComponentToBSpline(f, d);
        for (const kn of addPts) {
          s = s.insertKnot(kn, 1);
        }
        return s;
      });
      return bsplinesToBForm(splines);
    }
  }

  throw new TypeError('fnrfn: only pp-form and B-form splines can be refined');
}

/**
 * Compute Taylor derivative values `[f(x), f'(x), ..., f^(dorder-1)(x)]` of a univariate spline
 * (`fntlr`), matching MATLAB `fntlr(f, dorder, x)`.
 *
 * @param f - Input univariate spline
 * @param dorder - Positive integer number of derivatives (order `1` returns `[f(x)]`)
 * @param x - Evaluation point (scalar) or vector of points
 * @returns Array of length `dorder` (for scalar `x`) or matrix `[dorder, x.length]` (for vector `x`)
 *
 * @example
 * const pp = csapi([0, 1, 2, 3], [0, 1, 4, 9]);
 * fntlr(pp, 3, 1.5); // [2.25, 3, 2]
 */
export function fntlr(f: SplineForm, dorder: number, x: number): number[];
export function fntlr(f: SplineForm, dorder: number, x: SplineVectorInput): number[][];
export function fntlr(
  f: SplineForm,
  dorder: number,
  x: number | SplineVectorInput
): number[] | number[][] {
  if (typeof dorder !== 'number' || !Number.isInteger(dorder) || dorder < 1) {
    throw new RangeError('fntlr: dorder must be a positive integer');
  }
  const pp = toUnivariatePPForm(f, 'fntlr');
  if (pp.dim !== 1) {
    throw new RangeError('fntlr: only scalar (dim === 1) splines are supported');
  }
  const poly = PPoly.fromPPForm(pp);
  const derivs: PPoly[] = [poly];
  for (let j = 1; j < dorder; j++) {
    derivs.push(derivs[j - 1].derivative(1));
  }
  if (typeof x === 'number') {
    return derivs.map((d) => d.evaluate(x, 0, true));
  }
  const pts = toNumericArray('fntlr', x, 'x');
  return derivs.map((d) => d.evaluate(pts, 0, true));
}

/**
 * Extrapolate a univariate spline outside its basic interval `[a, b]` using polynomial pieces
 * of order `order` (`fnxtr`), matching MATLAB `fnxtr(f, order)`.
 *
 * Default `order = 2` extends the spline linearly outside `[a, b]` along its end tangents;
 * `order = 1` extends by constant end values; `order = 3` extends quadratically matching
 * value, 1st, and 2nd derivatives at `a` and `b`.
 *
 * @param f - Input univariate spline
 * @param order - Extrapolation polynomial order (`>= 1`, default `2` for linear extrapolation)
 * @returns Extended {@link PPForm} whose end pieces match the `order`-term Taylor expansion
 *
 * @example
 * const ext = fnxtr(csapi([0, 1, 2, 3], [0, 1, 4, 9]), 2);
 */
export function fnxtr(f: SplineForm, order = 2): PPForm {
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
    throw new RangeError('fnxtr: order must be a positive integer');
  }
  const pp = toUnivariatePPForm(f, 'fnxtr');
  const a = pp.breaks[0];
  const b = pp.breaks[pp.breaks.length - 1];
  const span = Math.max(1, b - a);
  const leftBreak = a - span;
  const rightBreak = b + span;

  const outOrder = Math.max(pp.order, order);
  const newBreaks = [leftBreak, ...pp.breaks, rightBreak];
  const newCoefs: number[][] = [];

  // Build left extrapolation piece on [leftBreak, a] matching derivatives 0..order-1 at `a`
  const leftPieceRows: number[][] = [];
  const rightPieceRows: number[][] = [];
  const fact = new Array<number>(order);
  fact[0] = 1;
  for (let j = 1; j < order; j++) fact[j] = fact[j - 1] * j;

  for (let d = 0; d < pp.dim; d++) {
    const poly = ppComponentToPPoly(pp, d);
    // Taylor polynomial around `a` in descending powers of `(x - a)`
    const taylorA = new Array<number>(outOrder).fill(0);
    let dp = poly;
    for (let j = 0; j < order; j++) {
      taylorA[outOrder - 1 - j] = dp.evaluate(a, 0, true) / fact[j];
      dp = dp.derivative(1);
    }
    // Shift origin from `a` to `leftBreak` so local variable is `(x - leftBreak)`
    leftPieceRows.push(shiftPolyDesc(taylorA, leftBreak - a));

    // Taylor polynomial around `b` in descending powers of `(x - b)` (already rooted at `b`!)
    const taylorB = new Array<number>(outOrder).fill(0);
    dp = poly;
    for (let j = 0; j < order; j++) {
      taylorB[outOrder - 1 - j] = dp.evaluate(b, 0, true) / fact[j];
      dp = dp.derivative(1);
    }
    rightPieceRows.push(taylorB);
  }

  for (const row of leftPieceRows) newCoefs.push(row);
  for (let i = 0; i < pp.pieces; i++) {
    for (let d = 0; d < pp.dim; d++) {
      const orig = pp.coefs[i * pp.dim + d];
      const pad = outOrder - orig.length;
      newCoefs.push(pad > 0 ? [...new Array<number>(pad).fill(0), ...orig] : [...orig]);
    }
  }
  for (const row of rightPieceRows) newCoefs.push(row);

  return {
    form: 'pp',
    breaks: newBreaks,
    coefs: newCoefs,
    pieces: newBreaks.length - 1,
    order: outOrder,
    dim: pp.dim,
    extrapolate: true,
  };
}

/**
 * Find all real zeros of a scalar univariate spline on an interval (`fnzeros`),
 * matching MATLAB `fnzeros(f, interv)`.
 *
 * @param f - Scalar univariate spline
 * @param interv - Optional `[a, b]` search interval (default: basic interval of `f`)
 * @returns Sorted array of real zeros in `[a, b]`
 *
 * @example
 * const pp = csapi([0, 1, 2, 3], [-1, 0, 1, 0]);
 * fnzeros(pp); // [1, 3]
 */
export function fnzeros(f: SplineForm, interv?: readonly [number, number]): number[] {
  const pp = toUnivariatePPForm(f, 'fnzeros');
  if (pp.dim !== 1) {
    throw new RangeError('fnzeros: only scalar (dim === 1) splines are supported');
  }
  const poly = PPoly.fromPPForm(pp);
  let a = pp.breaks[0];
  let b = pp.breaks[pp.breaks.length - 1];
  if (interv !== undefined) {
    if (interv.length !== 2) {
      throw new RangeError('fnzeros: interv must be [a, b]');
    }
    a = assertFiniteScalar('fnzeros', interv[0], 'interv[0]');
    b = assertFiniteScalar('fnzeros', interv[1], 'interv[1]');
    if (a > b) {
      const tmp = a;
      a = b;
      b = tmp;
    }
  }

  const tol = 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
  const extrap = a < pp.breaks[0] - tol || b > pp.breaks[pp.breaks.length - 1] + tol;
  const roots = poly.roots(true, extrap);
  return roots.filter((r) => r >= a - tol && r <= b + tol);
}
