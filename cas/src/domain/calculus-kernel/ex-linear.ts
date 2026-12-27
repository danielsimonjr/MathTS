/**
 * Linear equations with kernel expressions (#1619).
 *
 * @packageDocumentation
 */
import { exCancel, exDiff, exExpand, exIsZero, exPolyCoeffs, exSimplify } from './ex-calculus.js';
import { trigSimplify } from './ex-trig.js';
import { exDiv, exHas, exIs, exMul, exNeg, exSub, type Ex } from './ex.js';

/**
 * Solve linear equations `e = 0` for `names`; null when they are inconsistent or do not fix every
 * unknown.
 */
export function exSolveLinear(equations: readonly Ex[], names: readonly string[]): Ex[] | null {
  const zero = (e: Ex): Ex => names.reduce((s, n) => exPolyCoeffs(s, n, 1)?.[0] ?? s, e);
  const rows = equations.map((e) => {
    const f = exExpand(e);
    return [...names.map((n) => exDiff(f, n)), exNeg(zero(f))];
  });
  if (rows.some((r) => r.slice(0, -1).some((c) => names.some((n) => exHas(c, n))))) return null;
  const n = names.length;
  let at = 0;
  for (let col = 0; col < n; col++) {
    const pivot = rows.findIndex((r, i) => i >= at && !exIsZero(r[col]));
    if (pivot < 0) return null;
    [rows[at], rows[pivot]] = [rows[pivot], rows[at]];
    const top = rows[at].map((v) => exSimplify(exCancel(exDiv(v, rows[at][col]))));
    rows[at] = top;
    for (let i = 0; i < rows.length; i++) {
      if (i === at || exIs(rows[i][col], 0)) continue;
      const f = rows[i][col];
      rows[i] = rows[i].map((v, j) => exCancel(exSub(v, exMul(f, top[j]))));
    }
    at++;
  }
  if (rows.slice(n).some((r) => !exIsZero(r[n]))) return null;
  return rows.slice(0, n).map((r) => trigSimplify(exSimplify(r[n])));
}
