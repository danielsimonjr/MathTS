/**
 * The normal form of a term of a sum or a sequence (#1622).
 *
 * A function of an integer index `n` is read as a sum of terms
 * `c * R(n) * r^n * product of gamma(a*n + b)^m * rest(n)` on a window `lo <= n <= hi`, plus
 * single points. Sines become complex exponentials, and steps become windows.
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_I as I,
  SX_ONE as ONE,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  containsSym,
  heavisideAtOrigin,
  intValue,
  isZeroNode,
  ratValue,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { linearParts, mapChildren, kxSubstitute, kxExpand } from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';

/** A factor `gamma(a*n + b)^power`. */
export interface GammaPower {
  readonly a: Kx;
  readonly b: Kx;
  readonly power: number;
}

/** One term of the normal form. `lo` and `hi` are null for an open window end. */
export interface SequenceTerm {
  readonly c: Kx;
  /** A rational function of `n`. */
  readonly R: Kx;
  /** The base of the factor `r^n`. */
  readonly r: Kx;
  readonly gammas: readonly GammaPower[];
  /** Factors with `n` that fit no other field; 1 when there are none. */
  readonly rest: Kx;
  readonly lo: Kx | null;
  readonly hi: Kx | null;
  /** The only index with a value, for a factor `kroneckerDelta`. */
  readonly point: Kx | null;
}

/** Rewrite steps, `abs`, `sign` and the periodic functions. */
function rewrite(x: Kx, n: string, waves: boolean): Kx {
  if (!containsSym(x, n)) return x;
  const y = mapChildren(x, (c) => rewrite(c, n, waves));
  if (y.kind !== 'fn') return y;
  const u = y.args[y.args.length - 1];
  switch (y.name) {
    case 'heaviside':
      // unitStep(0) is 1.
      return sub(
        fn('unitStep', u),
        mul(sub(ONE, heavisideAtOrigin()), fn('kroneckerDelta', u, ZERO))
      );
    case 'sinh':
      return mul(HALF, sub(exp(u), exp(neg(u))));
    case 'cosh':
      return mul(HALF, add(exp(u), exp(neg(u))));
    case 'abs':
      return linearParts(u, n) === null ? y : sub(mul(TWO, u, fn('unitStep', u)), u);
    case 'sin':
    case 'cos': {
      if (!waves || linearParts(u, n) === null) return y;
      const plus = exp(mul(I, u));
      const minus = exp(neg(mul(I, u)));
      return y.name === 'cos'
        ? mul(HALF, add(plus, minus))
        : mul(num(-1n, 2n), I, sub(plus, minus));
    }
    case 'combinations': {
      const [a, b] = y.args;
      return div(
        fn('gamma', add(a, ONE)),
        mul(fn('gamma', add(b, ONE)), fn('gamma', add(sub(a, b), ONE)))
      );
    }
    case 'catalan':
      return y.args.length === 1
        ? div(
            fn('gamma', add(mul(TWO, u), ONE)),
            mul(fn('gamma', add(u, ONE)), fn('gamma', add(u, TWO)))
          )
        : y;
    default:
      return y;
  }
}

/** `ceil(n/d)` for a positive `d`. */
function ceilDiv(n: bigint, d: bigint): bigint {
  return n > 0n ? (n + d - 1n) / d : -(-n / d);
}

/** The integer that moves the number in `b` into `(0, 1]` when it is subtracted. */
function gammaShift(b: Kx): number {
  const constant = b.kind === 'add' ? b.args.find((x) => x.kind === 'num') : b;
  const q = constant === undefined ? null : ratValue(constant);
  return q === null ? -1 : Number(ceilDiv(q.n, q.d)) - 1;
}

/** Multiply a list of gamma factors, with the arguments in canonical position. */
function normalGammas(given: readonly GammaPower[], n: string): { gammas: GammaPower[]; R: Kx } {
  const out = new Map<string, GammaPower>();
  let R: Kx = ONE;
  for (const { a, b, power } of given) {
    const shift = gammaShift(b);
    const base = sub(b, num(shift));
    // gamma(z + shift) = gamma(z) z (z + 1) ... (z + shift - 1).
    const z = (k: number): Kx => add(mul(a, sym(n)), base, num(k));
    const factors: Kx[] = [];
    for (let k = 0; k < shift; k++) factors.push(z(k));
    for (let k = shift; k < 0; k++) factors.push(powi(z(k), -1));
    R = mul(R, powi(mul(...factors), power));
    const key = `${a.key}|${base.key}`;
    const known = out.get(key);
    out.set(key, { a, b: base, power: (known?.power ?? 0) + power });
  }
  return { gammas: [...out.values()].filter((g) => g.power !== 0), R };
}

/** The least integer `>= x`, for a number or an integer node. */
function ceilNode(x: Kx): Kx {
  const q = ratValue(x);
  if (q !== null) return num(ceilDiv(q.n, q.d));
  // A symbol in a step is an integer: a step at another point has no closed window end.
  return x;
}

function readTerm(term: Kx, n: string): SequenceTerm | null {
  let c: Kx = ONE;
  let r: Kx = ONE;
  let R: Kx = ONE;
  let lo: Kx | null = null;
  let hi: Kx | null = null;
  let point: Kx | null = null;
  const gammas: GammaPower[] = [];
  const rest: Kx[] = [];
  for (const f of term.kind === 'mul' ? term.args : [term]) {
    if (!containsSym(f, n)) {
      c = mul(c, f);
      continue;
    }
    const base = f.kind === 'pow' ? f.base : f;
    const k = f.kind === 'pow' ? intValue(f.exp) : 1;
    const isExp = f.kind === 'fn' && f.name === 'exp';
    if (isExp || (f.kind === 'pow' && !containsSym(f.base, n))) {
      const l = linearParts(isExp ? f.args[0] : (f as Extract<Kx, { kind: 'pow' }>).exp, n);
      if (l !== null) {
        const raise = (e: Kx): Kx => (isExp ? exp(e) : pow(base, e));
        r = mul(r, raise(l.a));
        c = mul(c, raise(l.b));
      } else rest.push(f);
      continue;
    }
    if (base.kind === 'fn' && k !== null) {
      const l = linearParts(base.args[base.args.length - 1], n);
      if (base.name === 'gamma' && l !== null) {
        gammas.push({ a: l.a, b: l.b, power: k });
        continue;
      }
      if (base.name === 'unitStep' && l !== null && k > 0) {
        const edge = neg(div(l.b, l.a));
        const s = decideSign(l.a);
        if (s === 1) {
          const e = ceilNode(edge);
          if (lo !== null) {
            const order = decideSign(sub(e, lo));
            if (order === null)
              throw new NoClosedFormError(`the order of ${toText(e)} and ${toText(lo)} is unknown`);
            if (order > 0) lo = e;
          } else lo = e;
        } else if (s === -1) {
          const e = ceilNode(neg(edge));
          const top = neg(e);
          if (hi !== null) {
            const order = decideSign(sub(top, hi));
            if (order === null)
              throw new NoClosedFormError(
                `the order of ${toText(top)} and ${toText(hi)} is unknown`
              );
            if (order < 0) hi = top;
          } else hi = top;
        } else throw new NoClosedFormError(`the sign of ${toText(l.a)} is unknown`);
        continue;
      }
      if (base.name === 'kroneckerDelta' && k > 0) {
        const d = linearParts(sub(base.args[0], base.args[1]), n);
        if (d !== null) {
          const at = kxSimplify(neg(div(d.b, d.a)));
          const q = ratValue(at);
          if (q !== null && q.d !== 1n) return null;
          if (point !== null && point.key !== at.key) return null;
          point = at;
          continue;
        }
      }
    }
    if (isRationalIn(f, n)) R = mul(R, f);
    else rest.push(f);
  }
  const normal = normalGammas(gammas, n);
  if (lo !== null && hi !== null && decideSign(sub(hi, lo)) === -1) return null;
  return {
    c,
    r,
    R: mul(R, normal.R),
    gammas: normal.gammas,
    rest: mul(...rest),
    lo,
    hi,
    point,
  };
}

/** True for a rational function of `n`. */
export function isRationalIn(x: Kx, n: string): boolean {
  if (!containsSym(x, n) || x.kind === 'sym') return true;
  if (x.kind === 'num' || x.kind === 'fn') return x.kind === 'num';
  if (x.kind === 'pow') return intValue(x.exp) !== null && isRationalIn(x.base, n);
  return x.args.every((a) => isRationalIn(a, n));
}

/**
 * Read `x` as a sum of terms in the integer index `n`. With `waves`, sines and cosines become
 * complex exponentials.
 */
export function readSequenceTerms(x: Kx, n: string, waves: boolean): SequenceTerm[] {
  const e = kxExpand(rewrite(x, n, waves));
  const out: SequenceTerm[] = [];
  for (const term of e.kind === 'add' ? e.args : [e]) {
    if (isZeroNode(term)) continue;
    const t = readTerm(term, n);
    if (t !== null) out.push(t);
  }
  return joinTerms(out);
}

/** Add the rational parts of terms that agree in everything else. */
function joinTerms(terms: readonly SequenceTerm[]): SequenceTerm[] {
  const groups = new Map<string, SequenceTerm[]>();
  for (const t of terms) {
    const gammas = t.gammas
      .map((g) => `${g.a.key},${g.b.key},${g.power}`)
      .sort()
      .join(';');
    const key = [t.r.key, gammas, t.rest.key, t.lo?.key, t.hi?.key, t.point?.key].join('#');
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return [...groups.values()]
    .map((g) =>
      g.length === 1 ? g[0] : { ...g[0], c: ONE, R: add(...g.map((t) => mul(t.c, t.R))) }
    )
    .filter((t) => !isZeroNode(t.R) && !isZeroNode(t.c));
}

/** The value of a term as a node in `n`, without its window. */
export function termNode(t: SequenceTerm, n: string): Kx {
  const N = sym(n);
  return mul(
    t.c,
    t.R,
    pow(t.r, N),
    ...t.gammas.map((g) => powi(fn('gamma', add(mul(g.a, N), g.b)), g.power)),
    t.rest
  );
}

/** The value of a term at an index. */
export function termAt(t: SequenceTerm, n: string, at: Kx): Kx {
  const denominators = t.gammas.filter((g) => g.power < 0);
  for (const g of denominators) {
    // 1/gamma is 0 at 0, -1, -2, ...
    const k = intValue(add(mul(g.a, at), g.b));
    if (k !== null && k <= 0) return ZERO;
  }
  return kxSimplify(kxSubstitute(termNode(t, n), n, at));
}
