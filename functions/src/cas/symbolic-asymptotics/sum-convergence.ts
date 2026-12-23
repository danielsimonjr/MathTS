/**
 * Convergence conditions of infinite sums (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  guardTransform,
  requireTransformVariable,
} from '../integral-transforms/transform-input.js';
import {
  type Kx,
  SX_I as I,
  SX_ONE as ONE,
  SX_ZERO as ZERO,
  containsSym,
  fromRat,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
  withSymbols,
} from '../symbolic-kernel/nodes.js';
import { complexParts } from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';
import { shortestForm } from '../integral-transforms/pieces.js';
import { type SequenceTerm, readSequenceTerms } from '../symbolic-sums/sequence-terms.js';
import {
  type Sector,
  dominantSector,
  expandAtInfinity,
  exponentSign,
  ratCompare,
} from './log-power-series.js';
import { makeRat } from '../symbolic-polynomial/exact-mpoly.js';

/** True, false, or the text of a condition on a parameter. */
export type ConvergenceCondition = boolean | string;

const ONE_POWER = /* @__PURE__ */ makeRat(1n);

/** `1/gamma(b - a n)` as `gamma(a n + 1 - b)`: a bounded factor remains. */
function forwardGammas(t: SequenceTerm, n: string): Kx {
  const N = sym(n);
  return mul(
    ...t.gammas.map(({ a, b, power }) => {
      const back = decideSign(a) === -1;
      const z = back ? sub(ONE, add(mul(a, N), b)) : add(mul(a, N), b);
      return powi(fn('gamma', z), back ? -power : power);
    })
  );
}

/** The growth of the terms at infinity, without the factor `r^n`. */
function envelope(group: readonly SequenceTerm[], n: string): Sector | null {
  const size = add(...group.map((t) => mul(t.c, t.R, forwardGammas(t, n), t.rest)));
  const sectors = expandAtInfinity(size, n, 1, true);
  return sectors.length === 0 ? null : dominantSector(sectors);
}

const modulus = (r: Kx): Kx => {
  const parts = complexParts(r);
  if (parts === null) throw new NoClosedFormError(`the modulus of ${toText(r)} is unknown`);
  return shortestForm(add(powi(parts.re, 2), powi(parts.im, 2)));
};

/** Convergence for terms like `r^n n^p log(n)^q` with a known growth. */
function groupCondition(
  group: readonly SequenceTerm[],
  n: string,
  oddWaves: boolean
): ConvergenceCondition {
  const s = envelope(group, n);
  if (s === null) return true;
  let r = group[0].r;
  let power: Kx = fromRat(s.terms[0].p);
  for (const t of s.E) {
    const degree = ratCompare(t.p, ONE_POWER);
    if (t.p.n === 0n && t.q === 1) {
      power = add(power, t.c);
    } else if (degree === 0 && t.q === 0) {
      r = mul(r, exp(t.c));
    } else {
      // A factor like exp(-n^2), n^n or exp(-sqrt(n)).
      const sign = exponentSign([t]);
      if (sign === null) throw new NoClosedFormError('the growth of the terms is unknown');
      if (degree >= 0) return sign === -1;
      const square = modulus(r);
      const at = decideSign(sub(square, ONE));
      if (at !== 0 && !isZeroNode(sub(square, ONE))) break;
      return sign === -1;
    }
  }
  const square = modulus(r);
  const gap = kxSimplify(sub(square, ONE));
  const size = isZeroNode(gap) ? 0 : decideSign(gap);
  const parameter = containsLetters(toText(r));
  const { q } = s.terms[0];
  const decay = neg(power);
  if (size === 0) {
    if (r.key === '1') return powerCondition(decay, q, ONE);
    // Dirichlet's test: the terms must tend to 0.
    const tends = powerCondition(decay, q, ZERO);
    if (tends !== true || !parameter || oddWaves) return tends;
    // exp(i t) is 1 when cos(t) is 1.
    const angle = r.kind === 'fn' && r.name === 'exp' ? kxSimplify(div(r.args[0], I)) : null;
    return angle === null ? `${toText(r)} != 1` : `${toText(fn('cos', angle))} != 1`;
  }
  if (!parameter) {
    if (size === null) throw new NoClosedFormError(`the modulus of ${toText(r)} is unknown`);
    return size < 0;
  }
  const inside = `abs(${toText(r)})`;
  const [plain, wave] = [powerCondition(decay, q, ONE), powerCondition(decay, q, ZERO)];
  if (plain === true) return `${inside} <= 1`;
  if (typeof plain === 'string' || typeof wave === 'string') {
    throw new NoClosedFormError('the condition has two parameters');
  }
  return wave ? `${inside} <= 1 and ${toText(r)} != 1` : `${inside} < 1`;
}

const containsLetters = (text: string): boolean =>
  (text.match(/[A-Za-z_]\w*/g) ?? []).some((w) => !['i', 'pi', 'exp', 'sqrt', 'log'].includes(w));

/** `n^(-decay) log(n)^q` against the limit power: 1 for a sum, 0 for terms that tend to 0. */
function powerCondition(decay: Kx, q: number, limit: Kx): ConvergenceCondition {
  const s = decideSign(sub(decay, limit));
  if (s === null || (s === 1 && containsLetters(toText(decay)))) {
    return `${toText(kxSimplify(decay))} > ${toText(limit)}`;
  }
  if (s !== 0) return s === 1;
  return limit.key === '1' ? q < -1 : q < 0;
}

/**
 * The condition under which `sum for n of f(n)` converges, up to infinity.
 *
 * The answer uses the growth of the terms: the ratio of factorials and powers, then the power of
 * `n`, then the power of `log(n)`. An alternating or a periodic factor needs terms that tend to 0.
 * A singular term at a finite index does not count.
 *
 * @param expr - the summand
 * @param n - the index
 * @returns `true`, `false`, or the text of a condition on a parameter, such as `'abs(x) < 1'`
 * @throws {NoClosedFormError} when the growth of the terms is unknown
 *
 * @example
 * SumConvergence('1/n^2', 'n') // true
 * SumConvergence('x^n', 'n') // 'abs(x) < 1'
 * SumConvergence('1/n^s', 'n') // 's > 1'
 */
export function SumConvergence(expr: string, n: string): ConvergenceCondition {
  const caller = 'SumConvergence';
  const index = requireTransformVariable(n, caller, 'the index');
  return withSymbols({ variables: [], integers: [index] }, () => {
    const f = parseKx(expr, caller, [index]);
    return guardTransform(caller, expr, () => {
      const groups = new Map<string, SequenceTerm[]>();
      for (const t of readSequenceTerms(f, index, true)) {
        if (t.point !== null || t.hi !== null) continue;
        groups.set(t.r.key, [...(groups.get(t.r.key) ?? []), t]);
      }
      const odd = !containsWave(f, index);
      const conditions = new Set<string>();
      for (const group of groups.values()) {
        const c = groupCondition(group, index, odd);
        if (c === false) return false;
        if (typeof c === 'string') conditions.add(c);
      }
      return conditions.size === 0 ? true : [...conditions].join(' and ');
    });
  });
}

/** True when a cosine, or a sine with a phase, can stay at 1 for a parameter value of 0. */
function containsWave(x: Kx, n: string): boolean {
  if (x.kind === 'num' || x.kind === 'sym') return false;
  if (x.kind === 'pow') return containsWave(x.base, n);
  if (x.kind === 'fn' && x.name === 'cos') return containsSym(x, n);
  return x.args.some((a) => containsWave(a, n));
}
