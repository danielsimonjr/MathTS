/**
 * Z-transforms, generating functions and the Fourier transform of a sequence (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type Kx,
  SX_I as I,
  SX_ONE as ONE,
  SX_PI as PI,
  SX_TWO as TWO,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxPow as pow,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { complexParts, replaceNode, kxSubstitute } from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { shortestForm } from '../integral-transforms/pieces.js';
import {
  requireDistinct,
  requireTransformVariable,
  transformText,
} from '../integral-transforms/transform-input.js';
import { inverseZCore } from './inverse-z-engine.js';
import { powerSeriesCore } from './power-series.js';
import { type SequenceTerm, readSequenceTerms, termAt, termNode } from './sequence-terms.js';

function names(from: unknown, to: unknown, caller: string): [string, string] {
  const a = requireTransformVariable(from, caller, 'the index');
  const b = requireTransformVariable(to, caller, 'the transform variable');
  requireDistinct([a, b], caller);
  return [a, b];
}

function forwardZ(caller: string, expr: string, from: string, to: string): string {
  const [n, z] = names(from, to, caller);
  return transformText(caller, expr, { variables: [n, z], integers: [n] }, (f) => {
    const Z = sym(z);
    const unknown = (y: string): Kx => fn('ztrans', fn(y, sym(n)), sym(n), Z);
    return shortestForm(powerSeriesCore(f, n, powi(Z, -1), unknown));
  });
}

function backwardZ(caller: string, expr: string, from: string, to: string): string {
  const [z, n] = names(from, to, caller);
  return transformText(caller, expr, { variables: [n, z], integers: [n] }, (X) =>
    inverseZCore(X, z, sym(n))
  );
}

/**
 * The one-sided Z-transform `sum for n >= 0 of f(n)*z^(-n)`.
 *
 * The rules cover polynomials times `a^n`, sines, steps and impulses, `1/(n + a)^k`, factorials,
 * binomials and `harmonicNumber`. A shifted unknown sequence `y(n + 1)` gives
 * `z*ztrans(y(n), n, z) - z*y(0)`. A symbol that is no index is a positive constant.
 *
 * @param expr - the expression in the index `n`
 * @param n - the index
 * @param z - the variable of the transform
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or a term is singular
 */
export function ZTransform(expr: string, n: string, z: string): string {
  return forwardZ('ZTransform', expr, n, z);
}

/**
 * The `ztrans` of MATLAB: {@link ZTransform} with the default variables.
 *
 * @param expr - the expression in the index `n`
 * @param n - the index, default `'n'`
 * @param z - the variable of the transform, default `'z'`
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or a term is singular
 */
export function ztrans(expr: string, n = 'n', z = 'z'): string {
  return forwardZ('ztrans', expr, n, z);
}

/**
 * The inverse Z-transform: the sequence for `n >= 0`.
 *
 * Rational images go through exact partial fractions, with real and complex poles of any order. A
 * table covers `exp(a/z)`, `log(1 + a/z)` and powers of `1 + a/z`.
 *
 * @param expr - the expression in `z`
 * @param z - the variable of the image
 * @param n - the index
 * @returns the text of the sequence
 * @throws {NoClosedFormError} when no rule applies
 */
export function InverseZTransform(expr: string, z: string, n: string): string {
  return backwardZ('InverseZTransform', expr, z, n);
}

/**
 * The `iztrans` of MATLAB: {@link InverseZTransform} with the default variables.
 *
 * @param expr - the expression in `z`
 * @param z - the variable of the image, default `'z'`
 * @param n - the index, default `'n'`
 * @returns the text of the sequence
 * @throws {NoClosedFormError} when no rule applies
 */
export function iztrans(expr: string, z = 'z', n = 'n'): string {
  return backwardZ('iztrans', expr, z, n);
}

function generating(
  caller: string,
  expr: string,
  from: string,
  to: string,
  exponential: boolean
): string {
  const [n, x] = names(from, to, caller);
  return transformText(caller, expr, { variables: [n, x], integers: [n] }, (f) => {
    const X = sym(x);
    const unknown = (y: string): Kx => fn(caller, fn(y, sym(n)), sym(n), X);
    const g = exponential ? div(f, fn('gamma', add(sym(n), ONE))) : f;
    return shortestForm(powerSeriesCore(g, n, X, exponential ? null : unknown));
  });
}

/**
 * The generating function `sum for n >= 0 of f(n)*x^n`.
 *
 * @param expr - the expression in the index `n`
 * @param n - the index
 * @param x - the variable of the series
 * @returns the text of the generating function
 * @throws {NoClosedFormError} when no rule applies or a term is singular
 */
export function GeneratingFunction(expr: string, n: string, x: string): string {
  return generating('GeneratingFunction', expr, n, x, false);
}

/**
 * The exponential generating function `sum for n >= 0 of f(n)*x^n/n!`.
 *
 * @param expr - the expression in the index `n`
 * @param n - the index
 * @param x - the variable of the series
 * @returns the text of the generating function
 * @throws {NoClosedFormError} when no rule applies or a term is singular
 */
export function ExponentialGeneratingFunction(expr: string, n: string, x: string): string {
  return generating('ExponentialGeneratingFunction', expr, n, x, true);
}

/** The modulus of the base of a term against 1: null when it is unknown. */
function growth(r: Kx): -1 | 0 | 1 | null {
  const parts = complexParts(r);
  if (parts === null) return null;
  const gap = shortestForm(sub(add(powi(parts.re, 2), powi(parts.im, 2)), ONE));
  return isZeroNode(gap) ? 0 : decideSign(gap);
}

/**
 * The Fourier transform of a sequence: `sum over all integers n of f(n)*exp(-i*n*w)`.
 *
 * Each term must decay on both sides, for example by `unitStep(n)*a^n` or `a^abs(n)`. A term with
 * `abs(a) = 1` on the whole line gives a train of impulses in the form `diracComb`. A parameter
 * base of a decaying term is taken with a modulus below 1.
 *
 * @param expr - the expression in the index `n`
 * @param n - the index
 * @param w - the frequency variable
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the sum diverges
 */
export function FourierSequenceTransform(expr: string, n: string, w: string): string {
  const caller = 'FourierSequenceTransform';
  const [a, b] = names(n, w, caller);
  return transformText(caller, expr, { variables: [a, b], integers: [a] }, (f) => {
    const W = sym(b);
    const x = exp(neg(mul(I, W)));
    const diverges = (): NoClosedFormError =>
      new NoClosedFormError('the sum over all integers does not converge');
    const out: Kx[] = [];
    for (const t of splitAbs(f, a)) {
      if (t.point !== null) {
        out.push(mul(termAt(t, a, t.point), pow(x, t.point)));
        continue;
      }
      const size = growth(t.r);
      const wave = size === 0 && isPlain(t);
      if (t.lo === null && t.hi === null) {
        if (!wave) throw diverges();
        out.push(mul(TWO, PI, comb(t, W)));
        continue;
      }
      if (t.lo !== null) {
        if (t.hi === null && ((size === 0 && !wave) || size === 1)) throw diverges();
        out.push(startedSeries(t, a, x));
      } else {
        if ((size === 0 && !wave) || size === -1) throw diverges();
        // Reflect n: the sum over n <= hi of f(n) x^n.
        const mirrored = kxSubstitute(termNode(t, a), a, neg(sym(a)));
        const steps = fn('unitStep', add(sym(a), t.hi!));
        for (const m of readSequenceTerms(mul(mirrored, steps), a, true)) {
          out.push(startedSeries(m, a, powi(x, -1)));
        }
      }
      // The half line of a pure wave has an impulse train at its frequency.
      if (wave && (t.lo === null || t.hi === null)) out.push(mul(PI, comb(t, W)));
    }
    return shortestForm(add(...out));
  });
}

/** `sum for n >= lo of term(n) x^n`, for a window start of either sign. */
function startedSeries(t: SequenceTerm, n: string, x: Kx): Kx {
  const start = t.lo!;
  const N = sym(n);
  const top = t.hi === null ? ONE : fn('unitStep', sub(sub(t.hi, start), N));
  const moved = kxSubstitute(termNode(t, n), n, add(N, start));
  return mul(pow(x, start), powerSeriesCore(mul(moved, top), n, x));
}

const isPlain = (t: SequenceTerm): boolean =>
  t.gammas.length === 0 && t.R.key === '1' && t.rest.key === '1';

/** `c * sum over k of dirac(w - w0 - 2 pi k)`, written with `diracComb`. */
function comb(t: SequenceTerm, W: Kx): Kx {
  const angle = waveNumber(t.r);
  return mul(t.c, powi(mul(TWO, PI), -1), fn('diracComb', div(sub(W, angle), mul(TWO, PI))));
}

/** `w0` of the base `exp(i*w0)`. */
function waveNumber(r: Kx): Kx {
  if (r.key === '1') return sub(r, ONE);
  if (r.key === '-1') return PI;
  if (r.kind === 'fn' && r.name === 'exp') return div(r.args[0], I);
  throw new NoClosedFormError('no rule for this periodic sequence');
}

/** Terms on the whole line, with `abs(n)` split at 0. */
function splitAbs(f: Kx, n: string): SequenceTerm[] {
  const N = sym(n);
  const size = fn('abs', N);
  const right = replaceNode(f, size.key, N);
  if (right.key === f.key) return readSequenceTerms(f, n, true);
  const left = replaceNode(f, size.key, neg(N));
  return readSequenceTerms(
    add(mul(right, fn('unitStep', N)), mul(left, fn('unitStep', sub(neg(N), ONE)))),
    n,
    true
  );
}
