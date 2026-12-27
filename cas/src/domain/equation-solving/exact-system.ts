/**
 * Exact solutions of systems of equations.
 *
 * {@link solveSystem} removes one unknown at a time: linear unknowns by substitution, equations in
 * one unknown with {@link solveEquation}, and polynomial systems through an exact lexicographic
 * Groebner basis. {@link solveSymbolicLinear} is Gaussian elimination over symbolic entries.
 *
 * @packageDocumentation
 */

import {
  type BigRat,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  bigRatAdd,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type Sx,
  sxAdd,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxMul,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxReplaceSymbol,
  sxSub,
  sxSym,
  SX_ZERO,
  SxDomainError,
} from '../exact-expression/sx.js';
import { evaluateSx, sxIsZero } from '../exact-expression/sx-text.js';
import {
  sxCancel,
  sxCoefficients,
  sxNumerDenom,
  sxSimplify,
  sxSize,
} from '../exact-expression/sx-rational.js';
import { type EquationOptions, NoExactSolutionError, solveEquation } from './exact-solve.js';

/** One solution: the value of each unknown that the equations determine. */
export type SystemSolution = Map<string, Sx>;

/** The result of {@link solveSymbolicLinear}. */
export interface ExactLinearSolution {
  /** The value of each unknown; a free unknown is its own symbol. Null without a solution. */
  readonly values: Sx[] | null;
  /** The positions of the free unknowns. */
  readonly free: number[];
}

/**
 * Solve `A*x = b` exactly by Gaussian elimination. A pivot is an entry that is not identically
 * zero, so a symbolic pivot is taken as nonzero.
 */
export function solveSymbolicLinear(
  A: ReadonlyArray<readonly Sx[]>,
  b: readonly Sx[],
  names: readonly string[]
): ExactLinearSolution {
  const n = names.length;
  const M = A.map((row, i) => [...row.map(sxCancel), sxCancel(b[i])]);
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < M.length; c++) {
    // The smallest nonzero entry keeps the fractions short.
    let best = -1;
    for (let i = r; i < M.length; i++) {
      if (sxIsZero(M[i][c])) continue;
      const rank = (e: Sx): number => (e.kind === 'num' ? 0 : sxSize(e));
      if (best < 0 || rank(M[i][c]) < rank(M[best][c])) best = i;
    }
    if (best < 0) continue;
    [M[r], M[best]] = [M[best], M[r]];
    const p = M[r][c];
    M[r] = M[r].map((v) => sxCancel(sxDiv(v, p)));
    for (let i = 0; i < M.length; i++) {
      const f = M[i][c];
      if (i === r || sxIsZero(f)) continue;
      M[i] = M[i].map((v, j) => sxCancel(sxSub(v, sxMul(f, M[r][j]))));
    }
    pivots.push(c);
    r++;
  }
  for (let i = r; i < M.length; i++) if (!sxIsZero(M[i][n])) return { values: null, free: [] };
  const free = names.map((_, i) => i).filter((i) => !pivots.includes(i));
  const values: Sx[] = names.map((v) => sxSym(v));
  pivots.forEach((c, i) => {
    values[c] = sxSimplify(
      sxSub(M[i][n], sxAdd(...free.map((j) => sxMul(M[i][j], sxSym(names[j])))))
    );
  });
  return { values, free };
}

/**
 * Read equations that are linear in the unknowns as `A*x = b`, or null when an equation is not
 * linear.
 */
export function readLinear(
  equations: readonly Sx[],
  names: readonly string[]
): { A: Sx[][]; b: Sx[] } | null {
  const A: Sx[][] = [];
  const b: Sx[] = [];
  for (const e of equations) {
    let rest = e;
    const row: Sx[] = [];
    for (const v of names) {
      const c = sxCoefficients(rest, v);
      if (c === null || c.length > 2) return null;
      const slope = c.length === 2 ? c[1] : SX_ZERO;
      if (names.some((w) => sxHas(slope, w))) return null;
      row.push(slope);
      rest = c[0];
    }
    if (names.some((w) => sxHas(rest, w))) return null;
    A.push(row);
    b.push(sxMul(sxNum(-1), rest));
  }
  return { A, b };
}

// ---------------------------------------------------------------------------
// Groebner basis with rational coefficients
// ---------------------------------------------------------------------------

interface RatTerm {
  readonly c: BigRat;
  readonly p: readonly number[];
}

type RatPoly = readonly RatTerm[];

const lex = (a: readonly number[], b: readonly number[]): number => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

function collect(terms: readonly RatTerm[]): RatPoly {
  const map = new Map<string, RatTerm>();
  for (const t of terms) {
    const k = t.p.join(',');
    const old = map.get(k);
    map.set(k, old === undefined ? t : { c: bigRatAdd(old.c, t.c), p: t.p });
  }
  return [...map.values()].filter((t) => t.c.num !== 0n).sort((a, b) => lex(b.p, a.p));
}

const shift = (f: RatPoly, c: BigRat, p: readonly number[]): RatTerm[] =>
  f.map((t) => ({ c: bigRatMul(t.c, c), p: t.p.map((v, i) => v + p[i]) }));

const divides = (a: readonly number[], b: readonly number[]): boolean =>
  a.every((v, i) => v <= b[i]);

const MAX_REDUCTIONS = 20_000;

/** A reduced lexicographic Groebner basis, or null when the work limit is reached. */
function groebner(input: readonly RatPoly[]): RatPoly[] | null {
  let work = 0;
  const monic = (f: RatPoly): RatPoly => f.map((t) => ({ c: bigRatDiv(t.c, f[0].c), p: t.p }));
  const reduce = (f: RatPoly, G: readonly RatPoly[]): RatPoly => {
    let rest = f;
    const out: RatTerm[] = [];
    while (rest.length > 0) {
      const [head] = rest;
      const g = G.find((q) => divides(q[0].p, head.p));
      if (g === undefined) {
        out.push(head);
        rest = rest.slice(1);
        continue;
      }
      if (++work > MAX_REDUCTIONS) throw new NoExactSolutionError('work limit');
      const p = head.p.map((v, i) => v - g[0].p[i]);
      rest = collect([...rest, ...shift(g, bigRatNeg(bigRatDiv(head.c, g[0].c)), p)]);
    }
    return out;
  };
  try {
    const G: RatPoly[] = input.filter((f) => f.length > 0).map(monic);
    const pairs: Array<[number, number]> = [];
    G.forEach((_, i) => {
      for (let j = 0; j < i; j++) pairs.push([j, i]);
    });
    const top = (pair: [number, number]): number[] =>
      G[pair[0]][0].p.map((v, k) => Math.max(v, G[pair[1]][0].p[k]));
    while (pairs.length > 0) {
      let k = 0;
      for (let i = 1; i < pairs.length; i++) if (lex(top(pairs[i]), top(pairs[k])) < 0) k = i;
      const [pair] = pairs.splice(k, 1);
      const [f, g] = [G[pair[0]], G[pair[1]]];
      if (f[0].p.every((v, i) => v === 0 || g[0].p[i] === 0)) continue;
      const m = top(pair);
      const one: BigRat = { num: 1n, den: 1n };
      const s = reduce(
        collect([
          ...shift(
            f,
            one,
            m.map((v, i) => v - f[0].p[i])
          ),
          ...shift(
            g,
            { num: -1n, den: 1n },
            m.map((v, i) => v - g[0].p[i])
          ),
        ]),
        G
      );
      if (s.length === 0) continue;
      G.push(monic(s));
      if (G.length > 200) return null;
      for (let j = 0; j < G.length - 1; j++) pairs.push([j, G.length - 1]);
    }
    const minimal = G.filter(
      (f, i) =>
        !G.some(
          (g, j) => j !== i && divides(g[0].p, f[0].p) && (lex(g[0].p, f[0].p) !== 0 || j < i)
        )
    );
    return minimal.map((f, i) =>
      monic(
        reduce(
          f,
          minimal.filter((_, j) => j !== i)
        )
      )
    );
  } catch (error) {
    if (error instanceof NoExactSolutionError) return null;
    throw error;
  }
}

function toRatPoly(e: Sx, names: readonly string[]): RatPoly | null {
  const out: RatTerm[] = [];
  const visit = (rest: Sx, i: number, p: number[]): boolean => {
    if (i === names.length) {
      const c = sxRational(rest);
      if (c === null) return false;
      out.push({ c, p });
      return true;
    }
    const c = sxCoefficients(rest, names[i]);
    return c !== null && c.every((v, k) => visit(v, i + 1, [...p, k]));
  };
  return visit(sxExpand(e), 0, []) ? collect(out) : null;
}

const fromRatPoly = (f: RatPoly, names: readonly string[]): Sx =>
  sxAdd(...f.map((t) => sxMul(sxRat(t.c), ...t.p.map((v, i) => sxPow(sxSym(names[i]), sxNum(v))))));

/**
 * An exact lexicographic Groebner basis of polynomial equations with rational coefficients, or
 * null when an equation is not such a polynomial or the basis is too large.
 */
export function rationalGroebner(equations: readonly Sx[], names: readonly string[]): Sx[] | null {
  const input: RatPoly[] = [];
  for (const e of equations) {
    const p = toRatPoly(e, names);
    if (p === null) return null;
    input.push(p);
  }
  return groebner(input)?.map((f) => fromRatPoly(f, names)) ?? null;
}

// ---------------------------------------------------------------------------
// Systems
// ---------------------------------------------------------------------------

const MAX_BRANCHES = 2000;

/**
 * Solve `equations[i] = 0` for the unknowns. Unknowns that the equations leave free are missing
 * from the solution maps, and their symbols stay in the other values.
 *
 * @throws NoExactSolutionError when an elimination step has no exact form
 */
export function solveSystem(
  equations: readonly Sx[],
  names: readonly string[],
  options: EquationOptions = {}
): SystemSolution[] {
  const solutions: SystemSolution[] = [];
  let branches = 0;
  const visit = (input: readonly Sx[], known: SystemSolution, based: boolean): void => {
    if (++branches > MAX_BRANCHES)
      throw new NoExactSolutionError('the system has too many branches');
    const open = names.filter((v) => !known.has(v));
    const list: Sx[] = [];
    for (const e of input) {
      const num = sxNumerDenom(e).num;
      if (open.some((v) => sxHas(num, v))) {
        if (!list.some((q) => q.key === num.key)) list.push(num);
      } else if (!sxIsZero(e)) return;
    }
    if (list.length === 0) {
      solutions.push(known);
      return;
    }
    const assign = (v: string, value: Sx, rest: readonly Sx[]): void => {
      const next: SystemSolution = new Map();
      let left: Sx[];
      try {
        for (const [k, old] of known) next.set(k, sxSimplify(sxReplaceSymbol(old, v, value)));
        next.set(v, value);
        left = rest.map((e) => sxReplaceSymbol(e, v, value));
      } catch (error) {
        // A root of a numerator that is a pole of another equation.
        if (error instanceof SxDomainError) return;
        throw error;
      }
      visit(left, next, based);
    };
    const linear = readLinear(list, open);
    if (linear !== null) {
      const found = solveSymbolicLinear(linear.A, linear.b, open);
      if (found.values === null) return;
      const next: SystemSolution = new Map(known);
      open.forEach((v, i) => {
        if (!found.free.includes(i)) next.set(v, (found.values ?? [])[i]);
      });
      const values = new Map(open.map((v, i) => [v, (found.values ?? [])[i]]));
      for (const [k, old] of known) {
        let e = old;
        for (const [v, value] of values) if (next.has(v)) e = sxReplaceSymbol(e, v, value);
        next.set(k, sxSimplify(e));
      }
      solutions.push(next);
      return;
    }
    const unknownsOf = (e: Sx): string[] => open.filter((v) => sxHas(e, v));
    // One equation in one unknown.
    const single = list
      .filter((e) => unknownsOf(e).length === 1)
      .sort((a, b) => sxSize(a) - sxSize(b))[0];
    if (single !== undefined) {
      const [v] = unknownsOf(single);
      const found = solveEquation(single, v, options);
      if (found.families.length > 0) {
        throw new NoExactSolutionError(`the values of ${v} repeat with a period`);
      }
      if (found.unresolved.length > 0) {
        throw new NoExactSolutionError(`the values of ${v} have no radical form`);
      }
      for (const root of found.roots)
        assign(
          v,
          root,
          list.filter((e) => e !== single)
        );
      return;
    }
    // An equation that is linear in an unknown with a constant coefficient.
    for (const e of list) {
      for (const v of unknownsOf(e)) {
        const c = sxCoefficients(e, v);
        if (c === null || c.length !== 2 || open.some((w) => sxHas(c[1], w)) || sxIsZero(c[1])) {
          continue;
        }
        assign(
          v,
          sxSimplify(sxDiv(sxMul(sxNum(-1), c[0]), c[1])),
          list.filter((q) => q !== e)
        );
        return;
      }
    }
    if (!based) {
      const basis = rationalGroebner(list, open);
      if (basis !== null) {
        if (basis.some((g) => sxFreeSymbols(g).size === 0)) return;
        visitBased(basis, known);
        return;
      }
    }
    // Each factor of a product can be zero.
    const product = list.find((e) => e.kind === 'mul' && e.factors.length > 1);
    if (product?.kind === 'mul') {
      for (const f of product.factors) {
        if (unknownsOf(f).length > 0) {
          visit(
            list.map((e) => (e === product ? f : e)),
            known,
            based
          );
        }
      }
      return;
    }
    // Solve one equation for one unknown in terms of the others.
    const ordered = [...list].sort((a, b) => sxSize(a) - sxSize(b));
    let failure: unknown = null;
    for (const e of ordered) {
      for (const v of unknownsOf(e)) {
        try {
          const found = solveEquation(e, v, { ...options, real: false });
          if (found.families.length > 0 || found.unresolved.length > 0) continue;
          for (const root of found.roots)
            assign(
              v,
              root,
              list.filter((q) => q !== e)
            );
          return;
        } catch (error) {
          if (!(error instanceof NoExactSolutionError)) throw error;
          failure = error;
        }
      }
    }
    throw failure ?? new NoExactSolutionError('the system has no elimination order');
  };
  const visitBased = (list: readonly Sx[], known: SystemSolution): void => visit(list, known, true);
  visit(equations, new Map(), false);
  return distinctSolutions(solutions.filter((s) => holds(equations, s)));
}

/** Test a solution without parameters in the original equations. */
function holds(equations: readonly Sx[], solution: SystemSolution): boolean {
  for (const e of equations) {
    let at = e;
    try {
      for (const [v, value] of solution) at = sxReplaceSymbol(at, v, value);
      const names = sxFreeSymbols(at);
      names.delete('pi');
      names.delete('i');
      if (names.size > 0) continue;
      const v = evaluateSx(at);
      if (!Number.isFinite(v.re) || Math.hypot(v.re, v.im) > 1e-8 * Math.max(1, v.m)) return false;
    } catch (error) {
      if (error instanceof SxDomainError) return false;
      if (!(error instanceof Error)) throw error;
    }
  }
  return true;
}

function distinctSolutions(list: readonly SystemSolution[]): SystemSolution[] {
  const out: SystemSolution[] = [];
  for (const s of list) {
    const same = out.some(
      (q) =>
        q.size === s.size &&
        [...s].every(([v, e]) => {
          const other = q.get(v);
          return other !== undefined && (other.key === e.key || sxIsZero(sxSub(other, e)));
        })
    );
    if (!same) out.push(s);
  }
  return out;
}
