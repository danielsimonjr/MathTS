/**
 * AST-based trigonometric and hyperbolic formula rewriting engine:
 * `trigExpandAst`, `trigReduceAst`, and `trigFactorAst` (#1618).
 *
 * Replaces fragile regex substitutions with exact recursive AST transforms
 * supporting arbitrary nested arguments, multi-term angle sums, arbitrary
 * integer multiple angles, arbitrary integer trig powers, product-to-sum,
 * sum-to-product, and algebraic polynomial factoring in trig atoms.
 *
 * @packageDocumentation
 */

import {
  type BigRat,
  type Expr,
  addExpr,
  bigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  callExpr,
  divExpr,
  exprCompare,
  exprEquals,
  extractExactRat,
  extractInteger,
  isOneExpr,
  isZeroExpr,
  mapExprBottomUp,
  mulExpr,
  negExpr,
  numExpr,
  parseExpr,
  powExpr,
  ratExpr,
  renderExpr,
} from './expr-ast.js';
import { abstractCalls } from './expressions.js';
import { factor } from './polynomial-cas.js';

// =============================================================================
// Lightweight Local AST Normalization (used inside trig passes)
// =============================================================================

function negateClean(e: Expr): Expr {
  if (isZeroExpr(e)) return numExpr(0);
  if (e.kind === 'neg') return e.arg;
  if (e.kind === 'num' && e.exact !== undefined) return ratExpr(bigRatNeg(e.exact));
  if (e.kind === 'num') return numExpr(-e.value);
  return negExpr(e);
}

function scaleByRat(r: BigRat, e: Expr): Expr {
  if (r.num === 0n) return numExpr(0);
  if (r.num === 1n && r.den === 1n) return e;
  if (r.num === -1n && r.den === 1n) return negateClean(e);
  if (e.kind === 'num' && e.exact !== undefined) {
    return ratExpr(bigRatMul(r, e.exact));
  }
  if (r.den === 1n) {
    return mulExpr([ratExpr(r), e]);
  }
  const numPart =
    r.num === 1n ? e : r.num === -1n ? negateClean(e) : mulExpr([ratExpr(bigRat(r.num, 1n)), e]);
  return divExpr(numPart, ratExpr(bigRat(r.den, 1n)));
}

/** Extract `(coeff, core)` where `expr = coeff * core` with exact rational `coeff`. */
function splitRatCoeff(e: Expr): { coeff: BigRat; core: Expr | null } {
  const exact = extractExactRat(e);
  if (exact !== null) return { coeff: exact, core: null };
  if (e.kind === 'neg') {
    const inner = splitRatCoeff(e.arg);
    return { coeff: bigRatNeg(inner.coeff), core: inner.core };
  }
  if (e.kind === 'mul') {
    let coeff = bigRat(1n, 1n);
    const rest: Expr[] = [];
    for (const f of e.factors) {
      const r = extractExactRat(f);
      if (r !== null) {
        coeff = bigRatMul(coeff, r);
      } else {
        rest.push(f);
      }
    }
    if (rest.length === 0) return { coeff, core: null };
    return { coeff, core: mulExpr(rest) };
  }
  if (e.kind === 'div') {
    const dRat = extractExactRat(e.den);
    if (dRat !== null && dRat.num !== 0n) {
      const numSplit = splitRatCoeff(e.num);
      return { coeff: bigRatDiv(numSplit.coeff, dRat), core: numSplit.core };
    }
  }
  return { coeff: bigRat(1n, 1n), core: e };
}

/** Collect like linear terms inside an angle expression (`x + x -> 2*x`, `x - x -> 0`). */
function simplifyAngle(e: Expr): Expr {
  const flatTerms: Expr[] = [];
  const pushTerms = (node: Expr, sign: BigRat): void => {
    if (node.kind === 'add') {
      for (const t of node.terms) pushTerms(t, sign);
    } else if (node.kind === 'neg') {
      pushTerms(node.arg, bigRatNeg(sign));
    } else if (node.kind === 'div') {
      const dRat = extractExactRat(node.den);
      if (dRat !== null && dRat.num !== 0n && node.num.kind === 'add') {
        const inv = bigRatDiv(sign, dRat);
        for (const t of node.num.terms) pushTerms(t, inv);
        return;
      }
      flatTerms.push(scaleByRat(sign, node));
    } else {
      flatTerms.push(scaleByRat(sign, node));
    }
  };
  pushTerms(e, bigRat(1n, 1n));

  let constAcc = bigRat(0n, 1n);
  const buckets = new Map<string, { coeff: BigRat; core: Expr }>();

  for (const t of flatTerms) {
    const { coeff, core } = splitRatCoeff(t);
    if (coeff.num === 0n) continue;
    if (core === null) {
      constAcc = bigRatAdd(constAcc, coeff);
      continue;
    }
    const k = renderExpr(core);
    const existing = buckets.get(k);
    if (existing !== undefined) {
      existing.coeff = bigRatAdd(existing.coeff, coeff);
    } else {
      buckets.set(k, { coeff, core });
    }
  }

  const out: Expr[] = [];
  const entries = [...buckets.values()]
    .filter((b) => b.coeff.num !== 0n)
    .sort((a, b) => exprCompare(a.core, b.core));
  for (const { coeff, core } of entries) {
    out.push(scaleByRat(coeff, core));
  }
  if (constAcc.num !== 0n) {
    out.push(ratExpr(constAcc));
  }
  if (out.length === 0) return numExpr(0);
  return addExpr(out);
}

/** Check whether an angle is structurally negated (e.g. `-x`, `-2*x`) and return its positive form. */
function canonicalAngleSign(angle: Expr): { neg: boolean; pos: Expr } {
  const s = simplifyAngle(angle);
  if (s.kind === 'neg') return { neg: true, pos: s.arg };
  const split = splitRatCoeff(s);
  if (split.coeff.num < 0n) {
    return {
      neg: true,
      pos:
        split.core === null
          ? ratExpr(bigRatNeg(split.coeff))
          : scaleByRat(bigRatNeg(split.coeff), split.core),
    };
  }
  if (s.kind === 'add' && s.terms.length > 0) {
    const firstSplit = splitRatCoeff(s.terms[0]);
    if (firstSplit.coeff.num < 0n) {
      return { neg: true, pos: simplifyAngle(negExpr(s)) };
    }
  }
  return { neg: false, pos: s };
}

function makeTrigCall(
  fn: 'sin' | 'cos' | 'sinh' | 'cosh',
  rawAngle: Expr
): { sign: 1 | -1; expr: Expr } {
  const angle = simplifyAngle(rawAngle);
  if (isZeroExpr(angle)) {
    if (fn === 'sin' || fn === 'sinh') return { sign: 1, expr: numExpr(0) };
    return { sign: 1, expr: numExpr(1) };
  }
  const { neg, pos } = canonicalAngleSign(angle);
  if (neg) {
    if (fn === 'sin' || fn === 'sinh') {
      return { sign: -1, expr: callExpr(fn, [pos]) };
    }
    return { sign: 1, expr: callExpr(fn, [pos]) };
  }
  return { sign: 1, expr: callExpr(fn, [pos]) };
}

// =============================================================================
// TrigExpand (Angle Sums, Differences, Arbitrary Integer Multiple Angles)
// =============================================================================

/** Expand `sin(n*u)` and `cos(n*u)` for integer `n >= 2` via exact de Moivre recursion. */
function expandMultipleAngle(fn: 'sin' | 'cos' | 'sinh' | 'cosh', n: number, u: Expr): Expr {
  if (n === 1) return callExpr(fn, [u]);
  if (n === 2) {
    if (fn === 'sin') return mulExpr([numExpr(2), callExpr('sin', [u]), callExpr('cos', [u])]);
    if (fn === 'cos') {
      return addExpr([
        powExpr(callExpr('cos', [u]), numExpr(2)),
        negExpr(powExpr(callExpr('sin', [u]), numExpr(2))),
      ]);
    }
    if (fn === 'sinh') return mulExpr([numExpr(2), callExpr('sinh', [u]), callExpr('cosh', [u])]);
    return addExpr([
      powExpr(callExpr('cosh', [u]), numExpr(2)),
      powExpr(callExpr('sinh', [u]), numExpr(2)),
    ]);
  }
  // Binomial de Moivre expansion:
  // (cos u + i sin u)^n = sum_{k=0..n} C(n,k) cos^(n-k) u (i sin u)^k
  // (cosh u + sinh u)^n = sum_{k=0..n} C(n,k) cosh^(n-k) u sinh^k u
  const isHyp = fn === 'sinh' || fn === 'cosh';
  const isSin = fn === 'sin' || fn === 'sinh';
  const cFn = isHyp ? 'cosh' : 'cos';
  const sFn = isHyp ? 'sinh' : 'sin';
  const terms: Expr[] = [];

  let binom = 1n;
  for (let k = 0; k <= n; k += 1) {
    if (k > 0) {
      binom = (binom * BigInt(n - k + 1)) / BigInt(k);
    }
    const wantOdd = isSin;
    if ((k % 2 === 1) !== wantOdd) continue;
    const sign = !isHyp && Math.floor(k / 2) % 2 === 1 ? -1n : 1n;
    const coeff = sign * binom;
    const factors: Expr[] = [];
    if (coeff !== 1n && coeff !== -1n) {
      factors.push(ratExpr(bigRat(coeff < 0n ? -coeff : coeff, 1n)));
    }
    const cPow = n - k;
    if (cPow === 1) factors.push(callExpr(cFn, [u]));
    else if (cPow > 1) factors.push(powExpr(callExpr(cFn, [u]), numExpr(cPow)));
    if (k === 1) factors.push(callExpr(sFn, [u]));
    else if (k > 1) factors.push(powExpr(callExpr(sFn, [u]), numExpr(k)));

    const prod = factors.length === 0 ? numExpr(1) : mulExpr(factors);
    terms.push(coeff < 0n ? negateClean(prod) : prod);
  }
  return addExpr(terms);
}

/** Expand a single trig/hyperbolic call `fn(arg)`. */
function expandTrigCall(fn: string, arg: Expr): Expr {
  const simpleArg = simplifyAngle(arg);

  // Even/odd negation
  const { neg, pos } = canonicalAngleSign(simpleArg);
  if (neg) {
    if (fn === 'sin' || fn === 'tan' || fn === 'sinh' || fn === 'tanh') {
      return negateClean(expandTrigCall(fn, pos));
    }
    if (fn === 'cos' || fn === 'cosh') {
      return expandTrigCall(fn, pos);
    }
  }

  // Angle sum / difference
  if (simpleArg.kind === 'add' && simpleArg.terms.length >= 2) {
    const a = simpleArg.terms[0];
    const b = addExpr(simpleArg.terms.slice(1));
    const bNeg = b.kind === 'neg';
    const bPos = bNeg ? b.arg : b;

    if (fn === 'sin') {
      const sa = expandTrigCall('sin', a);
      const ca = expandTrigCall('cos', a);
      const sb = expandTrigCall('sin', bPos);
      const cb = expandTrigCall('cos', bPos);
      const t1 = mulExpr([sa, cb]);
      const t2 = mulExpr([ca, sb]);
      return addExpr([t1, bNeg ? negateClean(t2) : t2]);
    }
    if (fn === 'cos') {
      const ca = expandTrigCall('cos', a);
      const sa = expandTrigCall('sin', a);
      const cb = expandTrigCall('cos', bPos);
      const sb = expandTrigCall('sin', bPos);
      const t1 = mulExpr([ca, cb]);
      const t2 = mulExpr([sa, sb]);
      return addExpr([t1, bNeg ? t2 : negateClean(t2)]);
    }
    if (fn === 'tan') {
      const ta = expandTrigCall('tan', a);
      const tb = expandTrigCall('tan', bPos);
      const num = addExpr([ta, bNeg ? negateClean(tb) : tb]);
      const den = addExpr([numExpr(1), bNeg ? mulExpr([ta, tb]) : negateClean(mulExpr([ta, tb]))]);
      return divExpr(num, den);
    }
    if (fn === 'sinh') {
      const sa = expandTrigCall('sinh', a);
      const ca = expandTrigCall('cosh', a);
      const sb = expandTrigCall('sinh', bPos);
      const cb = expandTrigCall('cosh', bPos);
      return addExpr([
        mulExpr([sa, cb]),
        bNeg ? negateClean(mulExpr([ca, sb])) : mulExpr([ca, sb]),
      ]);
    }
    if (fn === 'cosh') {
      const ca = expandTrigCall('cosh', a);
      const sa = expandTrigCall('sinh', a);
      const cb = expandTrigCall('cosh', bPos);
      const sb = expandTrigCall('sinh', bPos);
      return addExpr([
        mulExpr([ca, cb]),
        bNeg ? negateClean(mulExpr([sa, sb])) : mulExpr([sa, sb]),
      ]);
    }
  }

  // Integer multiple angle: sin(n*u), cos(n*u), tan(2*u), sinh(n*u), cosh(n*u)
  const split = splitRatCoeff(simpleArg);
  if (split.core !== null && split.coeff.den === 1n) {
    const n = Number(split.coeff.num);
    if (Number.isSafeInteger(n) && n >= 2 && n <= 16) {
      if (fn === 'sin' || fn === 'cos' || fn === 'sinh' || fn === 'cosh') {
        return expandMultipleAngle(fn, n, split.core);
      }
      if (fn === 'tan' && n === 2) {
        const tu = callExpr('tan', [split.core]);
        return divExpr(
          mulExpr([numExpr(2), tu]),
          addExpr([numExpr(1), negExpr(powExpr(tu, numExpr(2)))])
        );
      }
    }
  }

  return callExpr(fn, [simpleArg]);
}

/**
 * Expand trigonometric and hyperbolic angle-addition, angle-subtraction,
 * and integer multiple-angle expressions over the parsed AST.
 *
 * @param expr - Expression string
 * @returns Expanded trigonometric expression string
 */
export function trigExpandAst(expr: string): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`trigExpand expects a string expression, got ${typeof expr}`);
  }
  const trimmed = expr.trim();
  if (trimmed.length === 0) return trimmed;
  let ast: Expr;
  try {
    ast = parseExpr(trimmed);
  } catch {
    return expr;
  }
  const rewritten = mapExprBottomUp(ast, (node) => {
    if (
      node.kind === 'call' &&
      node.args.length === 1 &&
      (node.fn === 'sin' ||
        node.fn === 'cos' ||
        node.fn === 'tan' ||
        node.fn === 'sinh' ||
        node.fn === 'cosh')
    ) {
      return expandTrigCall(node.fn, node.args[0]);
    }
    return node;
  });
  return renderExpr(rewritten);
}

// =============================================================================
// TrigReduce (Product-to-Sum, Power Reduction, Hyperbolic Reduction)
// =============================================================================

/** One linear trig/hyperbolic summand: `coeff * (trig? * nonTrigRest)` */
interface TrigLinearTerm {
  coeff: BigRat;
  trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null;
  rest: Expr[];
}

/** Multiply two trig/hyperbolic atomic calls using exact product-to-sum identities. */
function multiplyTwoTrig(
  a: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr },
  b: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr }
): Array<{
  coeff: BigRat;
  trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null;
}> | null {
  const isCircA = a.fn === 'sin' || a.fn === 'cos';
  const isCircB = b.fn === 'sin' || b.fn === 'cos';
  if (isCircA !== isCircB) return null;

  const half = bigRat(1n, 2n);
  const negHalf = bigRat(-1n, 2n);
  const sumAngle = simplifyAngle(addExpr([a.angle, b.angle]));
  const diffAngle = simplifyAngle(addExpr([a.angle, negateClean(b.angle)]));

  const emit = (
    c: BigRat,
    fn: 'sin' | 'cos' | 'sinh' | 'cosh',
    ang: Expr
  ): {
    coeff: BigRat;
    trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null;
  } | null => {
    const t = makeTrigCall(fn, ang);
    if (isZeroExpr(t.expr)) return null;
    const signed = t.sign === -1 ? bigRatNeg(c) : c;
    if (isOneExpr(t.expr)) return { coeff: signed, trig: null };
    return { coeff: signed, trig: { fn, angle: (t.expr as { args: Expr[] }).args[0] } };
  };

  const out: Array<{
    coeff: BigRat;
    trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null;
  }> = [];
  const push = (
    item: {
      coeff: BigRat;
      trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null;
    } | null
  ): void => {
    if (item !== null && item.coeff.num !== 0n) out.push(item);
  };

  if (isCircA) {
    if (a.fn === 'sin' && b.fn === 'cos') {
      // sin(A)cos(B) = 1/2 (sin(A+B) + sin(A-B))
      push(emit(half, 'sin', sumAngle));
      push(emit(half, 'sin', diffAngle));
    } else if (a.fn === 'cos' && b.fn === 'sin') {
      // cos(A)sin(B) = 1/2 (sin(A+B) - sin(A-B))
      push(emit(half, 'sin', sumAngle));
      push(emit(negHalf, 'sin', diffAngle));
    } else if (a.fn === 'cos' && b.fn === 'cos') {
      // cos(A)cos(B) = 1/2 (cos(A-B) + cos(A+B))
      push(emit(half, 'cos', diffAngle));
      push(emit(half, 'cos', sumAngle));
    } else {
      // sin(A)sin(B) = 1/2 (cos(A-B) - cos(A+B))
      push(emit(half, 'cos', diffAngle));
      push(emit(negHalf, 'cos', sumAngle));
    }
    return out;
  }

  // Hyperbolic product-to-sum
  if (a.fn === 'sinh' && b.fn === 'cosh') {
    push(emit(half, 'sinh', sumAngle));
    push(emit(half, 'sinh', diffAngle));
  } else if (a.fn === 'cosh' && b.fn === 'sinh') {
    push(emit(half, 'sinh', sumAngle));
    push(emit(negHalf, 'sinh', diffAngle));
  } else if (a.fn === 'cosh' && b.fn === 'cosh') {
    push(emit(half, 'cosh', sumAngle));
    push(emit(half, 'cosh', diffAngle));
  } else {
    // sinh(A)sinh(B) = 1/2 (cosh(A+B) - cosh(A-B))
    push(emit(half, 'cosh', sumAngle));
    push(emit(negHalf, 'cosh', diffAngle));
  }
  return out;
}

/** Reduce a single multiplicative term containing trig/hyperbolic factors/powers into linear trig terms. */
function reduceProductToLinearTrig(node: Expr): TrigLinearTerm[] | null {
  let coeff = bigRat(1n, 1n);
  const circFactors: Array<{ fn: 'sin' | 'cos'; angle: Expr }> = [];
  const hypFactors: Array<{ fn: 'sinh' | 'cosh'; angle: Expr }> = [];
  const otherFactors: Expr[] = [];

  function collect(e: Expr): boolean {
    if (e.kind === 'neg') {
      coeff = bigRatNeg(coeff);
      return collect(e.arg);
    }
    const r = extractExactRat(e);
    if (r !== null) {
      coeff = bigRatMul(coeff, r);
      return true;
    }
    if (e.kind === 'mul') {
      for (const f of e.factors) {
        if (!collect(f)) return false;
      }
      return true;
    }
    if (e.kind === 'div') {
      const dRat = extractExactRat(e.den);
      if (dRat !== null && dRat.num !== 0n) {
        coeff = bigRatDiv(coeff, dRat);
        return collect(e.num);
      }
      otherFactors.push(e);
      return true;
    }
    if (e.kind === 'pow') {
      const exp = extractInteger(e.exp);
      if (
        exp !== null &&
        exp >= 1 &&
        exp <= 16 &&
        e.base.kind === 'call' &&
        e.base.args.length === 1 &&
        (e.base.fn === 'sin' || e.base.fn === 'cos' || e.base.fn === 'sinh' || e.base.fn === 'cosh')
      ) {
        const fn = e.base.fn;
        const ang = simplifyAngle(e.base.args[0]);
        for (let i = 0; i < exp; i += 1) {
          if (fn === 'sin' || fn === 'cos') circFactors.push({ fn, angle: ang });
          else hypFactors.push({ fn, angle: ang });
        }
        return true;
      }
      otherFactors.push(e);
      return true;
    }
    if (
      e.kind === 'call' &&
      e.args.length === 1 &&
      (e.fn === 'sin' || e.fn === 'cos' || e.fn === 'sinh' || e.fn === 'cosh')
    ) {
      const ang = simplifyAngle(e.args[0]);
      if (e.fn === 'sin' || e.fn === 'cos') circFactors.push({ fn: e.fn, angle: ang });
      else hypFactors.push({ fn: e.fn, angle: ang });
      return true;
    }
    otherFactors.push(e);
    return true;
  }

  if (!collect(node)) return null;
  if (circFactors.length === 0 && hypFactors.length === 0) return null;
  // Don't mix circular and hyperbolic reduction in one linear bucket
  if (circFactors.length > 0 && hypFactors.length > 0) return null;

  const list: Array<{ fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr }> =
    circFactors.length > 0 ? circFactors : hypFactors;

  // Iteratively fold factors via product-to-sum
  let acc: Array<{
    coeff: BigRat;
    trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null;
  }> = [{ coeff, trig: list[0] }];

  for (let i = 1; i < list.length; i += 1) {
    const factor = list[i];
    const next: typeof acc = [];
    for (const item of acc) {
      if (item.trig === null) {
        next.push({ coeff: item.coeff, trig: factor });
      } else {
        const prods = multiplyTwoTrig(item.trig, factor);
        if (prods === null) return null;
        for (const p of prods) {
          next.push({ coeff: bigRatMul(item.coeff, p.coeff), trig: p.trig });
        }
      }
    }
    acc = combineLinearTrigList(next);
  }

  return acc.map((item) => ({
    coeff: item.coeff,
    trig: item.trig,
    rest: otherFactors.slice(),
  }));
}

function combineLinearTrigList(
  items: Array<{ coeff: BigRat; trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null }>
): Array<{ coeff: BigRat; trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null }> {
  const map = new Map<
    string,
    { coeff: BigRat; trig: { fn: 'sin' | 'cos' | 'sinh' | 'cosh'; angle: Expr } | null }
  >();
  for (const item of items) {
    if (item.coeff.num === 0n) continue;
    const k = item.trig === null ? '' : `${item.trig.fn}(${renderExpr(item.trig.angle)})`;
    const prev = map.get(k);
    if (prev !== undefined) {
      prev.coeff = bigRatAdd(prev.coeff, item.coeff);
    } else {
      map.set(k, { coeff: item.coeff, trig: item.trig });
    }
  }
  return [...map.values()].filter((x) => x.coeff.num !== 0n);
}

/** Render a combined list of linear trig terms cleanly (factoring common denominator when neat). */
function renderLinearTrigSum(terms: TrigLinearTerm[]): Expr {
  // Combine identical (trig, rest) buckets
  const buckets = new Map<string, TrigLinearTerm>();
  for (const t of terms) {
    if (t.coeff.num === 0n) continue;
    const restSorted = [...t.rest].sort(exprCompare);
    const trigKey = t.trig === null ? '' : `${t.trig.fn}(${renderExpr(t.trig.angle)})`;
    const restKey = restSorted.map((r) => renderExpr(r)).join('*');
    const k = `${trigKey}||${restKey}`;
    const prev = buckets.get(k);
    if (prev !== undefined) {
      prev.coeff = bigRatAdd(prev.coeff, t.coeff);
    } else {
      buckets.set(k, { coeff: t.coeff, trig: t.trig, rest: restSorted });
    }
  }

  const active = [...buckets.values()].filter((b) => b.coeff.num !== 0n);
  if (active.length === 0) return numExpr(0);

  // Check if all terms share a single common denominator > 1 and no rest factors
  let commonDen = 1n;
  for (const b of active) {
    const a = commonDen;
    const d = b.coeff.den;
    // simple bigint lcm
    let x = a;
    let y = d;
    while (y !== 0n) {
      const r = x % y;
      x = y;
      y = r;
    }
    commonDen = (a / x) * d;
  }

  // Sort: constants first (e.g. (1 - cos(2*x))/2), then sin/cos ordered by angle
  active.sort((a, b) => {
    if (a.trig === null && b.trig !== null) return -1;
    if (a.trig !== null && b.trig === null) return 1;
    if (a.trig !== null && b.trig !== null) {
      const ac = renderExpr(a.trig.angle).localeCompare(renderExpr(b.trig.angle));
      if (ac !== 0) return ac;
      return a.trig.fn.localeCompare(b.trig.fn);
    }
    return 0;
  });

  const buildAtom = (t: TrigLinearTerm, intCoeff: bigint): Expr => {
    const factors: Expr[] = [];
    const absC = intCoeff < 0n ? -intCoeff : intCoeff;
    if (absC !== 1n || (t.trig === null && t.rest.length === 0)) {
      factors.push(ratExpr(bigRat(absC, 1n)));
    }
    if (t.trig !== null) {
      factors.push(callExpr(t.trig.fn, [t.trig.angle]));
    }
    factors.push(...t.rest);
    const prod = mulExpr(factors);
    return intCoeff < 0n ? negateClean(prod) : prod;
  };

  if (commonDen > 1n && active.length >= 2) {
    const numTerms = active.map((t) => buildAtom(t, (t.coeff.num * commonDen) / t.coeff.den));
    return divExpr(addExpr(numTerms), ratExpr(bigRat(commonDen, 1n)));
  }

  const exprTerms = active.map((t) => {
    const baseFactors: Expr[] = [];
    if (t.trig !== null) baseFactors.push(callExpr(t.trig.fn, [t.trig.angle]));
    baseFactors.push(...t.rest);
    if (baseFactors.length === 0) return ratExpr(t.coeff);
    return scaleByRat(t.coeff, mulExpr(baseFactors));
  });
  return addExpr(exprTerms);
}

/**
 * Reduce trigonometric and hyperbolic products and integer powers into linear
 * combinations of multiple-angle functions (product-to-sum & power reduction).
 *
 * Examples:
 * - `trigReduce('sin(x)^2')` -> `'(1 - cos(2*x))/2'`
 * - `trigReduce('cos(x)^2')` -> `'(1 + cos(2*x))/2'`
 * - `trigReduce('sin(x)*cos(x)')` -> `'sin(2*x)/2'`
 * - `trigReduce('sin(x)^2 + cos(x)^2')` -> `'1'`
 * - `trigReduce('cos(x)^2 - sin(x)^2')` -> `'cos(2*x)'`
 * - `trigReduce('sin(x)^3')` -> `'(3*sin(x) - sin(3*x))/4'`
 *
 * @param expr - Expression string
 * @returns Reduced trigonometric expression string
 */
export function trigReduceAst(expr: string): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`trigReduce expects a string expression, got ${typeof expr}`);
  }
  const trimmed = expr.trim();
  if (trimmed.length === 0) return trimmed;
  let ast: Expr;
  try {
    ast = parseExpr(trimmed);
  } catch {
    return expr;
  }

  /** Decompose an already-reduced or unreduced term into linear trig summands (or null if non-trig). */
  const expandTermToLinearTrig = (node: Expr, scale: BigRat): TrigLinearTerm[] | null => {
    if (node.kind === 'neg') {
      return expandTermToLinearTrig(node.arg, bigRatNeg(scale));
    }
    if (node.kind === 'div') {
      const dRat = extractExactRat(node.den);
      if (dRat !== null && dRat.num !== 0n) {
        return expandTermToLinearTrig(node.num, bigRatDiv(scale, dRat));
      }
    }
    if (node.kind === 'add') {
      const collected: TrigLinearTerm[] = [];
      let anyTrig = false;
      for (const t of node.terms) {
        const sub = expandTermToLinearTrig(t, scale);
        if (sub !== null) {
          collected.push(...sub);
          anyTrig = true;
        } else {
          const r = extractExactRat(t);
          if (r !== null) {
            collected.push({ coeff: bigRatMul(r, scale), trig: null, rest: [] });
          } else {
            return null;
          }
        }
      }
      return anyTrig ? collected : null;
    }
    const reduced = reduceProductToLinearTrig(node);
    if (reduced !== null) {
      return reduced.map((item) => ({
        coeff: bigRatMul(item.coeff, scale),
        trig: item.trig,
        rest: item.rest,
      }));
    }
    return null;
  };

  // Reduce additive sums by flattening all linear trig sub-expressions (including
  // already-reduced `(1 - cos(2*x))/2` quotients from child passes) into one bucket map!
  const reduceSumNode = (node: Expr): Expr => {
    if (node.kind === 'add') {
      const trigTerms: TrigLinearTerm[] = [];
      const untouched: Expr[] = [];
      let changed = false;
      for (const term of node.terms) {
        const expanded = expandTermToLinearTrig(term, bigRat(1n, 1n));
        if (expanded !== null) {
          trigTerms.push(...expanded);
          changed = true;
        } else {
          untouched.push(term);
        }
      }
      if (!changed) return node;
      const finalUntouched: Expr[] = [];
      for (const u of untouched) {
        const r = extractExactRat(u);
        if (r !== null) {
          trigTerms.push({ coeff: r, trig: null, rest: [] });
        } else {
          finalUntouched.push(u);
        }
      }
      const reducedExpr = renderLinearTrigSum(trigTerms);
      if (finalUntouched.length === 0) return reducedExpr;
      if (isZeroExpr(reducedExpr)) return addExpr(finalUntouched);
      return addExpr([reducedExpr, ...finalUntouched]);
    }
    const reduced = reduceProductToLinearTrig(node);
    if (reduced !== null) {
      return renderLinearTrigSum(reduced);
    }
    return node;
  };

  const result = mapExprBottomUp(ast, reduceSumNode);
  return renderExpr(result);
}

// =============================================================================
// TrigFactor (Sum-to-Product + Algebraic Factoring in Trig Atoms)
// =============================================================================

/** Divide an angle expression by 2 cleanly. */
function halfAngle(e: Expr): Expr {
  const s = simplifyAngle(e);
  const split = splitRatCoeff(s);
  const halfC = bigRatDiv(split.coeff, bigRat(2n, 1n));
  if (split.core === null) return ratExpr(halfC);
  if (halfC.den === 1n) return scaleByRat(halfC, split.core);
  if (s.kind === 'add') {
    return divExpr(s, numExpr(2));
  }
  return scaleByRat(halfC, split.core);
}

/**
 * Factor trigonometric and hyperbolic expressions using sum-to-product
 * identities and polynomial factorization over trigonometric atoms
 * (Mathematica `TrigFactor` equivalent).
 *
 * Examples:
 * - `trigFactor('sin(a) + sin(b)')` -> `'2*sin((a + b)/2)*cos((a - b)/2)'`
 * - `trigFactor('sin(a) - sin(b)')` -> `'2*cos((a + b)/2)*sin((a - b)/2)'`
 * - `trigFactor('cos(a) + cos(b)')` -> `'2*cos((a + b)/2)*cos((a - b)/2)'`
 * - `trigFactor('cos(a) - cos(b)')` -> `'-2*sin((a + b)/2)*sin((a - b)/2)'`
 * - `trigFactor('1 + cos(x)')` -> `'2*cos(x/2)^2'`
 * - `trigFactor('1 - cos(x)')` -> `'2*sin(x/2)^2'`
 * - `trigFactor('sin(x)^2 + 2*sin(x) + 1')` -> `'(sin(x) + 1)^2'`
 *
 * @param expr - Expression string
 * @returns Factored trigonometric expression string
 */
export function trigFactorAst(expr: string): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`trigFactor expects a string expression, got ${typeof expr}`);
  }
  const trimmed = expr.trim();
  if (trimmed.length === 0) return trimmed;
  let ast: Expr;
  try {
    ast = parseExpr(trimmed);
  } catch {
    return expr;
  }

  // Case 1: Binary sum-to-product and half-angle identities
  if (ast.kind === 'add' && ast.terms.length === 2) {
    const [t1, t2] = ast.terms;
    const s1 = splitRatCoeff(t1);
    const s2 = splitRatCoeff(t2);

    // 1 +- cos(u), cos(u) +- 1, 1 +- sin(u)^2, 1 - cos(u)^2
    const checkOnePlusTrig = (
      constSide: { coeff: BigRat; core: Expr | null },
      trigSide: { coeff: BigRat; core: Expr | null }
    ): Expr | null => {
      if (constSide.core !== null || trigSide.core === null) return null;
      const absC = constSide.coeff.num < 0n ? bigRatNeg(constSide.coeff) : constSide.coeff;
      const absT = trigSide.coeff.num < 0n ? bigRatNeg(trigSide.coeff) : trigSide.coeff;
      if (absC.num !== absT.num || absC.den !== absT.den) return null;
      const c = constSide.coeff;
      const sameSign = constSide.coeff.num > 0n === trigSide.coeff.num > 0n;

      // c +- c*cos(u)
      if (
        trigSide.core.kind === 'call' &&
        trigSide.core.fn === 'cos' &&
        trigSide.core.args.length === 1
      ) {
        const u = trigSide.core.args[0];
        const h = halfAngle(u);
        const factor2 = bigRatMul(c, bigRat(2n, 1n));
        if (sameSign) {
          return scaleByRat(factor2, powExpr(callExpr('cos', [h]), numExpr(2)));
        }
        return scaleByRat(factor2, powExpr(callExpr('sin', [h]), numExpr(2)));
      }
      // c - c*sin(u)^2 -> c*cos(u)^2; c - c*cos(u)^2 -> c*sin(u)^2
      if (!sameSign && trigSide.core.kind === 'pow' && extractInteger(trigSide.core.exp) === 2) {
        const base = trigSide.core.base;
        if (base.kind === 'call' && base.args.length === 1) {
          if (base.fn === 'sin')
            return scaleByRat(c, powExpr(callExpr('cos', [base.args[0]]), numExpr(2)));
          if (base.fn === 'cos')
            return scaleByRat(c, powExpr(callExpr('sin', [base.args[0]]), numExpr(2)));
        }
      }
      return null;
    };

    const oneRes = checkOnePlusTrig(s1, s2) ?? checkOnePlusTrig(s2, s1);
    if (oneRes !== null) return renderExpr(oneRes);

    // c*fn(a) +- c*fn(b)
    if (
      s1.core !== null &&
      s2.core !== null &&
      s1.core.kind === 'call' &&
      s2.core.kind === 'call' &&
      s1.core.args.length === 1 &&
      s2.core.args.length === 1
    ) {
      const abs1 = s1.coeff.num < 0n ? bigRatNeg(s1.coeff) : s1.coeff;
      const abs2 = s2.coeff.num < 0n ? bigRatNeg(s2.coeff) : s2.coeff;
      if (abs1.num === abs2.num && abs1.den === abs2.den) {
        const fn1 = s1.core.fn;
        const fn2 = s2.core.fn;
        const a = s1.core.args[0];
        const b = s2.core.args[0];
        const sameSign = s1.coeff.num > 0n === s2.coeff.num > 0n;
        const lead = s1.coeff;
        const twoLead = bigRatMul(lead, bigRat(2n, 1n));
        const halfSum = halfAngle(addExpr([a, b]));
        const halfDiff = halfAngle(addExpr([a, negateClean(b)]));

        if (fn1 === 'sin' && fn2 === 'sin') {
          if (exprEquals(a, b)) {
            return renderExpr(sameSign ? scaleByRat(twoLead, callExpr('sin', [a])) : numExpr(0));
          }
          if (sameSign) {
            return renderExpr(
              scaleByRat(
                twoLead,
                mulExpr([callExpr('sin', [halfSum]), callExpr('cos', [halfDiff])])
              )
            );
          }
          return renderExpr(
            scaleByRat(twoLead, mulExpr([callExpr('cos', [halfSum]), callExpr('sin', [halfDiff])]))
          );
        }
        if (fn1 === 'cos' && fn2 === 'cos') {
          if (exprEquals(a, b)) {
            return renderExpr(sameSign ? scaleByRat(twoLead, callExpr('cos', [a])) : numExpr(0));
          }
          if (sameSign) {
            return renderExpr(
              scaleByRat(
                twoLead,
                mulExpr([callExpr('cos', [halfSum]), callExpr('cos', [halfDiff])])
              )
            );
          }
          return renderExpr(
            scaleByRat(
              bigRatNeg(twoLead),
              mulExpr([callExpr('sin', [halfSum]), callExpr('sin', [halfDiff])])
            )
          );
        }
        if (fn1 === 'sinh' && fn2 === 'sinh') {
          if (sameSign) {
            return renderExpr(
              scaleByRat(
                twoLead,
                mulExpr([callExpr('sinh', [halfSum]), callExpr('cosh', [halfDiff])])
              )
            );
          }
          return renderExpr(
            scaleByRat(
              twoLead,
              mulExpr([callExpr('cosh', [halfSum]), callExpr('sinh', [halfDiff])])
            )
          );
        }
        if (fn1 === 'cosh' && fn2 === 'cosh') {
          if (sameSign) {
            return renderExpr(
              scaleByRat(
                twoLead,
                mulExpr([callExpr('cosh', [halfSum]), callExpr('cosh', [halfDiff])])
              )
            );
          }
          return renderExpr(
            scaleByRat(
              twoLead,
              mulExpr([callExpr('sinh', [halfSum]), callExpr('sinh', [halfDiff])])
            )
          );
        }
      }
    }

    // cos(u)^2 - sin(u)^2 -> cos(2*u); sin(u)^2 - cos(u)^2 -> -cos(2*u)
    if (
      s1.core?.kind === 'pow' &&
      s2.core?.kind === 'pow' &&
      extractInteger(s1.core.exp) === 2 &&
      extractInteger(s2.core.exp) === 2 &&
      s1.core.base.kind === 'call' &&
      s2.core.base.kind === 'call' &&
      s1.core.base.args.length === 1 &&
      s2.core.base.args.length === 1 &&
      exprEquals(s1.core.base.args[0], s2.core.base.args[0])
    ) {
      const u = s1.core.base.args[0];
      const abs1 = s1.coeff.num < 0n ? bigRatNeg(s1.coeff) : s1.coeff;
      const abs2 = s2.coeff.num < 0n ? bigRatNeg(s2.coeff) : s2.coeff;
      if (abs1.num === abs2.num && abs1.den === abs2.den) {
        const f1 = s1.core.base.fn;
        const f2 = s2.core.base.fn;
        const sameSign = s1.coeff.num > 0n === s2.coeff.num > 0n;
        if ((f1 === 'sin' && f2 === 'cos') || (f1 === 'cos' && f2 === 'sin')) {
          if (sameSign) return renderExpr(ratExpr(s1.coeff));
          const twoU = simplifyAngle(mulExpr([numExpr(2), u]));
          const sign = f1 === 'cos' ? s1.coeff : bigRatNeg(s1.coeff);
          return renderExpr(scaleByRat(sign, callExpr('cos', [twoU])));
        }
      }
    }
  }

  // Case 2: Factor algebraically as a polynomial in abstracted trig atoms (`sin(x)^2 + 2*sin(x) + 1 -> (sin(x) + 1)^2`)
  const { text, atoms, placeholder } = abstractCalls(trimmed, true);
  if (atoms.size > 0) {
    try {
      const factored = factor(text);
      if (factored !== text) {
        return factored.replace(placeholder, (name) => atoms.get(name) ?? name);
      }
    } catch {
      // Fall through
    }
  }

  return trimmed;
}
