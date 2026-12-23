/**
 * Holonomic functions as vectors over the rational functions in `x` (#1619): `f = c·b` with
 * `b' = M b`. Sums, products and powers stay in this class, and the derivatives of `f` span a
 * space of finite dimension, so a linear differential equation follows by elimination.
 *
 * @packageDocumentation
 */
import {
  exCancel,
  exDiff,
  exExpand,
  exIsZero,
  exKnowsFunction,
  exNumDen,
  exPolyCoeffs,
  exSimplify,
} from '../calculus-kernel/ex-calculus.js';
import { exText } from '../calculus-kernel/ex-text.js';
import {
  EX_NEG_ONE,
  EX_ONE,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exContent,
  exDiv,
  exHas,
  exInt,
  exIs,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSub,
  leadingSign,
  type Ex,
  type ExFn,
} from '../calculus-kernel/ex.js';

/** `f = c·b`, `b' = M b`, with rational functions of `x`. */
export interface HolonomicVector {
  readonly c: readonly Ex[];
  readonly M: readonly (readonly Ex[])[];
}

/** Larger spaces take too long to eliminate. */
const MAX_DIMENSION = 24;

/** `g_uu = A(u) g + B(u) g_u` for functions of the last argument. */
const SECOND_ORDER: Record<string, (u: Ex, args: readonly Ex[]) => [A: Ex, B: Ex]> = {
  sin: () => [EX_NEG_ONE, EX_ZERO],
  cos: () => [EX_NEG_ONE, EX_ZERO],
  sinh: () => [EX_ONE, EX_ZERO],
  cosh: () => [EX_ONE, EX_ZERO],
  exp: () => [EX_ONE, EX_ZERO],
  besselJ: (u, [n]) => [exSub(exPow(exDiv(n, u), EX_TWO), EX_ONE), exNeg(exPow(u, EX_NEG_ONE))],
  besselY: (u, [n]) => [exSub(exPow(exDiv(n, u), EX_TWO), EX_ONE), exNeg(exPow(u, EX_NEG_ONE))],
  besselI: (u, [n]) => [exAdd(exPow(exDiv(n, u), EX_TWO), EX_ONE), exNeg(exPow(u, EX_NEG_ONE))],
  besselK: (u, [n]) => [exAdd(exPow(exDiv(n, u), EX_TWO), EX_ONE), exNeg(exPow(u, EX_NEG_ONE))],
  airyAi: (u) => [u, EX_ZERO],
  airyBi: (u) => [u, EX_ZERO],
};

/** Pairs in which the second function is the derivative of the first, up to the sign. */
const PARTNER: Record<string, { of: string; sign: Ex }> = {
  cos: { of: 'sin', sign: EX_ONE },
  cosh: { of: 'sinh', sign: EX_ONE },
  airyAiPrime: { of: 'airyAi', sign: EX_ONE },
  airyBiPrime: { of: 'airyBi', sign: EX_ONE },
};

/** Functions with a zero derivative almost everywhere, or with a jump in it. */
const STEPS: ReadonlySet<string> = new Set(['abs', 'sign', 'floor', 'ceil', 'heaviside']);

const normal = (e: Ex): Ex => exSimplify(exCancel(e));

/** The module of `f`. */
export function holonomicVector(f: Ex, x: string, caller: string): HolonomicVector {
  const fail = (e: Ex): RangeError =>
    new RangeError(
      `${caller}: no rule gives a linear equation with polynomial coefficients for ${exText(e)}`
    );
  const visit = (e: Ex): HolonomicVector => {
    if (isRational(e, x)) return { c: [normal(e)], M: [[EX_ZERO]] };
    switch (e.k) {
      case 'add':
        return e.args.map(visit).reduce(sum);
      case 'mul':
        return e.args.map(visit).reduce(product);
      case 'pow': {
        const n = exInt(e.exp);
        if (n !== null && n > 1) {
          const v = visit(e.base);
          let out = v;
          for (let i = 1; i < n; i++) out = product(out, v);
          return out;
        }
        // base^p with a constant p, or a constant base
        const rate = normal(exDiv(exDiff(e, x), e));
        if (!isRational(rate, x)) throw fail(e);
        return { c: [EX_ONE], M: [[rate]] };
      }
      case 'fn':
        return visitFunction(e);
      default:
        throw fail(e);
    }
  };
  const visitFunction = (e: ExFn): HolonomicVector => {
    const u = e.args[e.args.length - 1];
    if (e.args.slice(0, -1).some((a) => exHas(a, x))) throw fail(e);
    const du = exDiff(u, x);
    if (e.name === 'exp' && isRational(normal(du), x)) return { c: [EX_ONE], M: [[normal(du)]] };
    const partner = Object.hasOwn(PARTNER, e.name) ? PARTNER[e.name] : null;
    const base = partner?.of ?? e.name;
    if (Object.hasOwn(SECOND_ORDER, base)) {
      const [A, B] = SECOND_ORDER[base](u, e.args);
      // The basis g, g_u/h with h = 1, or h = u for an argument with a root
      for (const h of [EX_ONE, u]) {
        const M = [
          [EX_ZERO, exMul(du, h)],
          [exDiv(exMul(du, A), h), exSub(exMul(du, B), exDiv(exDiff(h, x), h))],
        ].map((r) => r.map(normal));
        const c = partner ? [EX_ZERO, normal(exMul(partner.sign, h))] : [EX_ONE, EX_ZERO];
        if ([...M.flat(), ...c].every((v) => isRational(v, x))) return { c, M };
      }
      if (partner) return ownPair(e, du);
      throw fail(e);
    }
    if (e.name === 'ellipticE' || e.name === 'ellipticK') {
      if (!isRational(u, x)) throw fail(e);
      // The basis E, K of the parameter u
      const w = exDiv(du, exMul(EX_TWO, u));
      const v = exDiv(w, exSub(EX_ONE, u));
      const M = [
        [w, exNeg(w)],
        [v, exNeg(w)],
      ].map((r) => r.map(normal));
      return { c: e.name === 'ellipticE' ? [EX_ONE, EX_ZERO] : [EX_ZERO, EX_ONE], M };
    }
    // f' in a known module: the basis f, b
    if (!exKnowsFunction(e.name) || STEPS.has(e.name)) throw fail(e);
    const d = exDiff(e, x);
    let self = false;
    const look = (n: Ex): void => {
      if (n.key === e.key || (n.k === 'fn' && n.name === e.name)) self = true;
      if (n.k === 'pow') [n.base, n.exp].forEach(look);
      else if (n.k !== 'num' && n.k !== 'sym') n.args.forEach(look);
    };
    look(d);
    if (self) throw fail(e);
    const v = visit(exSimplify(d));
    return {
      c: [EX_ONE, ...v.c.map(() => EX_ZERO)],
      M: [[EX_ZERO, ...v.c], ...v.M.map((r) => [EX_ZERO, ...r])],
    };
  };
  /** `cos(sqrt(x))`: the basis `cos(u)`, `sin(u)/u`. */
  const ownPair = (e: ExFn, du: Ex): HolonomicVector => {
    const u = e.args[0];
    const [A] = SECOND_ORDER[e.name]?.(u, e.args) ?? [null];
    if (A === null) throw fail(e);
    const M = [
      [EX_ZERO, exMul(du, u)],
      [exDiv(exMul(du, A), u), exNeg(exDiv(du, u))],
    ].map((r) => r.map(normal));
    if (M.flat().some((v) => !isRational(v, x))) throw fail(e);
    return { c: [EX_ONE, EX_ZERO], M };
  };
  const guard = (v: HolonomicVector): HolonomicVector => {
    if (v.c.length > MAX_DIMENSION) throw new RangeError(`${caller}: the expression is too large`);
    return v;
  };
  const sum = (p: HolonomicVector, q: HolonomicVector): HolonomicVector => {
    if (sameModule(p, q)) return { c: p.c.map((v, i) => normal(exAdd(v, q.c[i]))), M: p.M };
    return guard({
      c: [...p.c, ...q.c],
      M: [
        ...p.M.map((r) => [...r, ...q.c.map(() => EX_ZERO)]),
        ...q.M.map((r) => [...p.c.map(() => EX_ZERO), ...r]),
      ],
    });
  };
  const product = (p: HolonomicVector, q: HolonomicVector): HolonomicVector => {
    if (isScalar(p)) return { c: q.c.map((v) => normal(exMul(v, p.c[0]))), M: q.M };
    if (isScalar(q)) return { c: p.c.map((v) => normal(exMul(v, q.c[0]))), M: p.M };
    const n = q.c.length;
    guard({ c: new Array<Ex>(n * p.c.length).fill(EX_ZERO), M: [] });
    return {
      c: p.c.flatMap((a) => q.c.map((b) => normal(exMul(a, b)))),
      M: p.M.flatMap((r, i) =>
        q.M.map((s, j) =>
          p.c.flatMap((_, k) =>
            q.c.map((_v, l) => normal(exAdd(j === l ? r[k] : EX_ZERO, i === k ? s[l] : EX_ZERO)))
          )
        )
      ),
    };
  };
  return visit(f);
}

function isScalar(v: HolonomicVector): boolean {
  return v.c.length === 1 && exIs(v.M[0][0], 0);
}

function sameModule(p: HolonomicVector, q: HolonomicVector): boolean {
  return (
    p.c.length === q.c.length && p.M.every((r, i) => r.every((v, j) => v.key === q.M[i][j].key))
  );
}

/** True for a quotient of polynomials in `x`; other symbols can occur anywhere. */
function isRational(e: Ex, x: string): boolean {
  if (!exHas(e, x)) return true;
  switch (e.k) {
    case 'sym':
      return true;
    case 'add':
    case 'mul':
      return e.args.every((a) => isRational(a, x));
    case 'pow':
      return exInt(e.exp) !== null && isRational(e.base, x);
    default:
      return false;
  }
}

/** The equation `Σ p[k](x) y^(k) = 0` of least order in the module, with polynomials `p[k]`. */
export function annihilator(v: HolonomicVector, x: string): Ex[] {
  const n = v.c.length;
  /** Reduced rows with the combination of derivatives that gives them. */
  const rows: { row: Ex[]; combo: Ex[]; pivot: number }[] = [];
  let c = [...v.c];
  for (let k = 0; ; k++) {
    let row = [...c];
    let combo: Ex[] = Array.from({ length: k + 1 }, (_, i) => (i === k ? EX_ONE : EX_ZERO));
    for (const r of rows) {
      const f = row[r.pivot];
      if (exIs(f, 0)) continue;
      row = row.map((e, j) => normal(exSub(e, exMul(f, r.row[j]))));
      combo = combo.map((e, j) => normal(exSub(e, exMul(f, r.combo[j] ?? EX_ZERO))));
    }
    const pivot = row.findIndex((e) => !exIsZero(e));
    if (pivot < 0) return polynomialForm(combo, x);
    const p = row[pivot];
    rows.push({
      row: row.map((e) => normal(exDiv(e, p))),
      combo: combo.map((e) => normal(exDiv(e, p))),
      pivot,
    });
    const last = c;
    c = Array.from({ length: n }, (_, j) =>
      normal(exAdd(exDiff(last[j], x), ...last.map((e, i) => exMul(e, v.M[i][j]))))
    );
  }
}

/** Clear the denominators and the common factors. */
function polynomialForm(combo: readonly Ex[], x: string): Ex[] {
  let out = [...combo];
  for (let i = 0; i < out.length; i++) {
    const [, d] = exNumDen(out[i]);
    if (exIs(d, 1)) continue;
    out = out.map((e) => normal(exMul(e, d)));
  }
  // Divide by a coefficient that divides all the others
  for (const e of [...out].sort((a, b) => a.key.length - b.key.length)) {
    if (exIs(e, 0)) continue;
    const q = out.map((f) => normal(exDiv(f, e)));
    if (q.every((f) => exPolyCoeffs(exExpand(f), x) !== null)) {
      out = q;
      break;
    }
  }
  out = out.map((e) => exExpand(e));
  // Whole coefficients without a common factor, and a positive leading one
  let [n, d] = [0n, 1n];
  for (const e of out) {
    if (exIs(e, 0)) continue;
    const c = exContent(e);
    n = gcd(n, c.n < 0n ? -c.n : c.n);
    d = (d / gcd(d, c.d)) * c.d;
  }
  const s = leadingSign(out[out.length - 1]);
  const factor = exRat(BigInt(s) * d, n);
  return out.map((e) => exSimplify(exExpand(exMul(factor, e))));
}

function gcd(a: bigint, b: bigint): bigint {
  return b === 0n ? a : gcd(b, a % b);
}
