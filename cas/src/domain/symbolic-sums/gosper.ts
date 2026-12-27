/**
 * Gosper's algorithm for the antidifference of a hypergeometric term (#1622).
 *
 * @packageDocumentation
 */

import {
  type Kx,
  SX_ONE as ONE,
  SX_ZERO as ZERO,
  intValue,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { fromPolynomial, kxSubstitute, kxExpand } from '../symbolic-kernel/ops.js';
import { type RationalForm, poleNode, rationalForm } from '../symbolic-kernel/partial-fractions.js';
import { isZeroKx, kxSimplify } from '../symbolic-kernel/ratio.js';
import { type SequenceTerm, termNode } from './sequence-terms.js';

/** The highest degree of the unknown polynomial of Gosper's equation. */
const MAX_DEGREE = 40;

/** The product of polynomials with node coefficients, lowest degree first. */
function multiply(a: readonly Kx[], b: readonly Kx[]): Kx[] {
  if (a.length === 0 || b.length === 0) return [];
  return Array.from({ length: a.length + b.length - 1 }, (_, k) =>
    kxExpand(add(...a.map((x, i) => (k - i >= 0 && k - i < b.length ? mul(x, b[k - i]) : ZERO))))
  );
}

function trimmed(p: readonly Kx[]): Kx[] {
  const out = p.map(kxSimplify);
  while (out.length > 0 && isZeroNode(out[out.length - 1])) out.pop();
  return out;
}

/** `p(k + 1)` for a polynomial. */
function shifted(p: readonly Kx[]): Kx[] {
  let out: Kx[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    out = multiply(out, [ONE, ONE]);
    if (out.length === 0) out = [ZERO];
    out[0] = kxExpand(add(out[0], p[i]));
  }
  return out;
}

/** The linear factors `k + a` of a form, each as often as its order. */
function rootsOf(form: RationalForm): Kx[] | null {
  const out: Kx[] = [];
  for (const pole of form.poles) {
    for (let i = 0; i < pole.order; i++) out.push(neg(poleNode(pole)));
  }
  return out;
}

/** The ratio `t(k + 1)/t(k)` as `lead * prod (k + a_i) / prod (k + b_j)`. */
function termRatio(
  t: SequenceTerm,
  k: string
): { lead: Kx; top: Kx[]; bottom: Kx[]; p: Kx[] } | null {
  const K = sym(k);
  if (t.rest.key !== '1') return null;
  let ratio: Kx = t.r;
  for (const { a, b, power } of t.gammas) {
    const step = intValue(a);
    if (step === null || Math.abs(step) > 6) return null;
    // gamma(a (k + 1) + b)/gamma(a k + b).
    const z = add(mul(a, K), b);
    const factors: Kx[] = [];
    for (let j = 0; j < step; j++) factors.push(add(z, num(j)));
    for (let j = 1; j <= -step; j++) factors.push(div(ONE, sub(z, num(j))));
    ratio = mul(
      ratio,
      ...factors
        .map((f) => (power > 0 ? f : div(ONE, f)))
        .flatMap((f) => Array.from({ length: Math.abs(power) }, () => f))
    );
  }
  // The rational part splits into a polynomial, which joins p, and a denominator.
  const own = rationalForm(t.R, k);
  if (own === null) return null;
  for (const root of rootsOf(own) ?? []) {
    ratio = mul(ratio, add(K, root), div(ONE, add(K, root, ONE)));
  }
  const up = rationalForm(ratio, k);
  const down = rationalForm(div(ONE, ratio), k);
  if (up === null || down === null) return null;
  const lead = kxSimplify(up.numerator[up.numerator.length - 1]);
  return { lead, top: rootsOf(down) ?? [], bottom: rootsOf(up) ?? [], p: [...own.numerator] };
}

/** Solve a linear system with node entries, or null when it has no solution. */
export function solveNodes(rows: Kx[][], size: number): Kx[] | null {
  const m = rows.map((r) => r.map(kxSimplify));
  const pivots: number[] = [];
  let row = 0;
  for (let col = 0; col < size && row < m.length; col++) {
    const at = m.findIndex((r, i) => i >= row && !isZeroKx(r[col]));
    if (at < 0) continue;
    [m[row], m[at]] = [m[at], m[row]];
    const pivot = m[row][col];
    m[row] = m[row].map((x) => kxSimplify(div(x, pivot)));
    for (let i = 0; i < m.length; i++) {
      if (i === row || isZeroNode(m[i][col])) continue;
      const f = m[i][col];
      m[i] = m[i].map((x, j) => kxSimplify(sub(x, mul(f, m[row][j]))));
    }
    pivots.push(col);
    row++;
  }
  if (m.slice(row).some((r) => !isZeroKx(r[size]))) return null;
  const out: Kx[] = Array.from({ length: size }, () => ZERO);
  pivots.forEach((col, i) => (out[col] = m[i][size]));
  return out;
}

/** `T(k)` with `T(k + 1) - T(k) = t(k)`, or null when no hypergeometric `T` exists. */
export function gosperAntidifference(t: SequenceTerm, k: string): Kx | null {
  const ratio = termRatio(t, k);
  if (ratio === null) return null;
  // t(k+1)/t(k) = p(k+1)/p(k) * q(k)/r(k+1), where q(k) and r(k+j) share no root for j > 0.
  let p = ratio.p;
  const q = [...ratio.top];
  const r = ratio.bottom.map((b) => sub(b, ONE));
  for (let i = 0; i < q.length; i++) {
    const j = r.findIndex((b) => {
      const gap = intValue(kxSimplify(sub(q[i], b)));
      return gap !== null && gap > 0;
    });
    if (j < 0) continue;
    const gap = intValue(kxSimplify(sub(q[i], r[j])))!;
    if (gap > 200) return null;
    for (let s = 1; s < gap; s++) p = multiply(p, [kxExpand(sub(q[i], num(s))), ONE]);
    q.splice(i, 1);
    r.splice(j, 1);
    i = -1;
  }
  p = trimmed(p);
  if (p.length === 0) return ZERO;
  const Q = trimmed(q.reduce<Kx[]>((acc, a) => multiply(acc, [a, ONE]), [ratio.lead]));
  const R = trimmed(r.reduce<Kx[]>((acc, a) => multiply(acc, [a, ONE]), [ONE]));
  const length = Math.max(Q.length, R.length);
  const minus = trimmed(Array.from({ length }, (_, i) => sub(Q[i] ?? ZERO, R[i] ?? ZERO)));
  const plus = trimmed(Array.from({ length }, (_, i) => add(Q[i] ?? ZERO, R[i] ?? ZERO)));
  let degree: number;
  if (minus.length >= plus.length) degree = p.length - minus.length;
  else {
    const d = plus.length - 1;
    degree = p.length - 1 - d + 1;
    const special = intValue(kxSimplify(mul(num(-2), div(minus[d - 1] ?? ZERO, plus[d]))));
    if (special !== null && special > degree) degree = special;
  }
  if (degree < 0 || degree > MAX_DEGREE) return null;
  // p(k) = Q(k) s(k + 1) - R(k) s(k) with an unknown polynomial s.
  const columns = Array.from({ length: degree + 1 }, (_, j) => {
    const power = Array.from({ length: j + 1 }, (_, i) => (i === j ? ONE : ZERO));
    const left = multiply(Q, shifted(power));
    const right = multiply(R, power);
    return Array.from({ length: Math.max(left.length, right.length) }, (_, i) =>
      kxExpand(sub(left[i] ?? ZERO, right[i] ?? ZERO))
    );
  });
  const rows = Array.from(
    { length: Math.max(p.length, ...columns.map((c) => c.length)) },
    (_, i) => [...columns.map((c) => c[i] ?? ZERO), p[i] ?? ZERO]
  );
  const s = solveNodes(rows, degree + 1);
  if (s === null) return null;
  const K = sym(k);
  const factor = div(mul(fromPolynomial(R, K), fromPolynomial(s, K)), fromPolynomial(p, K));
  // Keep p out of the quotient: t(k)/p(k) has the numerator of R cancelled.
  return mul(kxSimplify(mul(factor, t.R)), termNode({ ...t, R: ONE }, k));
}

/** The value of an antidifference between two ends. */
export function definiteDifference(F: Kx, k: string, from: Kx, to: Kx): Kx {
  return sub(kxSubstitute(F, k, to), kxSubstitute(F, k, from));
}
