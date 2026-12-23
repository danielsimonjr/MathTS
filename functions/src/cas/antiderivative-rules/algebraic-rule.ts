/**
 * Integration of functions that are rational in `x` and one root (#1619): the root of a linear
 * expression, or the square root of a quadratic. The second kind splits into a polynomial part,
 * by reduction, and one integral for each pole.
 *
 * @packageDocumentation
 */
import {
  exCancel,
  exDiff,
  exExpand,
  exFromCoeffs,
  exIsZero,
  exLinear,
  exNumDen,
  exPolyCoeffs,
  exReplace,
  exSubst,
  exTransform,
} from '../calculus-kernel/ex-calculus.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exDiv,
  exFn,
  exHas,
  exIs,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSqrt,
  exSub,
  exSym,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import {
  degPoly,
  diffPolyEx,
  divPolyEx,
  fieldNormal,
  mulPolyEx,
  partialFractionsEx,
  powPolyEx,
  addPoly,
  scalePolyEx,
  shiftPolyEx,
  type ExPoly,
} from './poly-field.js';
import {
  branchSign,
  cleanRatio,
  denominatorFactors,
  evenRoot,
  exLogAbs,
  structuredDenominator,
} from './rational-rule.js';

/** The bases of the fractional powers of `f` that hold `x`, with the lcm of the root orders. */
export function radicalsOf(f: Ex, x: string): { base: Ex; order: number }[] {
  const out = new Map<string, { base: Ex; order: number }>();
  exWalk(f, (n) => {
    if (n.k !== 'pow' || n.exp.k !== 'num' || n.exp.d === 1n || !exHas(n.base, x)) return;
    const d = Number(n.exp.d);
    const old = out.get(n.base.key);
    if (!old) out.set(n.base.key, { base: n.base, order: d });
    else old.order = lcm(old.order, d);
  });
  return [...out.values()];
}

function lcm(a: number, b: number): number {
  let [p, q] = [a, b];
  while (q !== 0) [p, q] = [q, p % q];
  return (a / p) * b;
}

/** `t = (a*x + b)^(1/q)`: the integrand becomes rational in `t`. `integrateIn(g, t)` integrates it. */
export function integrateLinearRadicals(
  f: Ex,
  x: string,
  t: string,
  integrateIn: (g: Ex, v: string) => Ex | null
): Ex | null {
  const roots = radicalsOf(f, x);
  if (roots.length === 0) return null;
  const line = exLinear(roots[0].base, x);
  if (line === null) return null;
  const order = roots.reduce((s, r) => lcm(s, r.order), 1);
  if (order > 24) return null;
  const T = exSym(t);
  // Every radicand must be a multiple of the first one.
  const [a, b] = line;
  const atX = exDiv(exSub(exPow(T, exRat(order)), b), a);
  const table = new Map<string, Ex>();
  for (const r of roots) {
    const l = exLinear(r.base, x);
    if (l === null || !exIsZero(exSub(exMul(l[0], b), exMul(l[1], a)))) return null;
    const ratio = fieldNormal(exDiv(l[0], a));
    if (branchSign(ratio) <= 0) return null;
    exWalk(f, (n) => {
      if (n.k === 'pow' && n.base.key === r.base.key && n.exp.k === 'num') {
        table.set(n.key, exMul(exPow(ratio, n.exp), exPow(T, exMul(exRat(order), n.exp))));
      }
    });
  }
  const g = exMul(
    exSubst(exReplace(f, table), { [x]: atX }),
    exRat(order),
    exPow(T, exRat(order - 1)),
    exPow(a, EX_NEG_ONE)
  );
  if (exHas(g, x)) return null;
  const F = integrateIn(exCancel(g), t);
  return F === null ? null : exSubst(F, { [t]: exPow(roots[0].base, exRat(1, order)) });
}

/** `t = ((a*x + b)/(c*x + d))^(1/q)`: the integrand becomes rational in `t`. */
export function integrateQuotientRadical(
  f: Ex,
  x: string,
  t: string,
  integrateIn: (g: Ex, v: string) => Ex | null
): Ex | null {
  const roots = radicalsOf(f, x);
  if (roots.length !== 1 || roots[0].order > 24) return null;
  const { base, order } = roots[0];
  const [top, bottom] = exNumDen(base).map((e) => exLinear(e, x));
  if (!top || !bottom || exIs(bottom[0], 0)) return null;
  const [[a, b], [c, d]] = [top, bottom];
  const T = exSym(t);
  const u = exPow(T, exRat(order));
  // x = (d u - b)/(a - c u)
  const atX = exDiv(exSub(exMul(d, u), b), exSub(a, exMul(c, u)));
  const table = new Map<string, Ex>();
  exWalk(f, (n) => {
    if (n.k === 'pow' && n.base.key === base.key && n.exp.k === 'num') {
      table.set(n.key, exPow(T, exMul(exRat(order), n.exp)));
    }
  });
  const g = exMul(exSubst(exReplace(f, table), { [x]: atX }), exDiff(atX, t));
  if (exHas(g, x)) return null;
  const F = integrateIn(exCancel(g), t);
  return F === null ? null : exSubst(F, { [t]: exPow(base, exRat(1, order)) });
}

/** `f = A + B/sqrt(Q)` with rational `A` and `B`, for the symbol `s` in place of the root. */
function splitRoot(f: Ex, s: string, Q: Ex): { A: Ex; B: Ex } | null {
  const [n, d] = exNumDen(f);
  const p = exPolyCoeffs(n, s);
  const q = exPolyCoeffs(d, s);
  if (p === null || q === null) return null;
  const reduce = (c: Ex[]): [Ex, Ex] => {
    const even: Ex[] = [];
    const odd: Ex[] = [];
    c.forEach((v, i) =>
      (i % 2 === 0 ? even : odd).push(exMul(v, exPow(Q, exRat(Math.floor(i / 2)))))
    );
    return [exAdd(...even), exAdd(...odd)];
  };
  const [n0, n1] = reduce(p);
  const [d0, d1] = reduce(q);
  // (n0 + n1 s)(d0 - d1 s)/(d0² - d1² Q)
  const norm = exSub(exPow(d0, EX_TWO), exMul(exPow(d1, EX_TWO), Q));
  const top0 = exSub(exMul(n0, d0), exMul(n1, d1, Q));
  const top1 = exSub(exMul(n1, d0), exMul(n0, d1));
  return { A: exCancel(exDiv(top0, norm)), B: exCancel(exDiv(exMul(top1, Q), norm)) };
}

/** `∫ R(x, sqrt(Q(x))) dx` for one quadratic `Q`; `rational` integrates the part without a root. */
export function integrateQuadraticRadical(
  f: Ex,
  x: string,
  rational: (g: Ex) => Ex | null
): Ex | null {
  const roots = radicalsOf(f, x);
  if (roots.length !== 1 || roots[0].order !== 2) return null;
  const Q = roots[0].base;
  const q = exPolyCoeffs(Q, x, 2);
  if (q === null || q.length !== 3) return null;
  const s = '~s';
  const g = exTransform(f, (n) => {
    if (n.k !== 'pow' || n.base.key !== Q.key || n.exp.k !== 'num' || n.exp.d !== 2n) return n;
    // Q^(k/2) = Q^((k-1)/2) * s
    return exMul(exPow(Q, exRat((n.exp.n - 1n) / 2n)), exSym(s));
  });
  const parts = splitRoot(g, s, Q);
  if (parts === null || exHas(parts.B, s)) return null;
  const A = exIs(parts.A, 0) ? EX_ZERO : rational(parts.A);
  if (A === null) return null;
  const B = exIs(parts.B, 0) ? EX_ZERO : overRoot(parts.B, q, x);
  return B === null ? null : exAdd(A, B);
}

/** `∫ B(x)/sqrt(Q) dx` for a rational `B`. */
function overRoot(B: Ex, q: ExPoly, x: string): Ex | null {
  const [n, d] = exNumDen(B);
  const p = exPolyCoeffs(n, x);
  if (p === null) return null;
  const out: Ex[] = [];
  let quotient = p.map((c) => exDiv(c, d));
  if (exHas(d, x)) {
    const factors = denominatorFactors(structuredDenominator(B, d, x), x);
    if (factors === null) return null;
    const linear = splitRealQuadratics(factors);
    if (linear === null) return null;
    let den: Ex[] = [EX_ONE];
    for (const f of linear) den = mulPolyEx(den, powPolyEx(f.factor, f.power));
    const numer = exPolyCoeffs(exCancel(exMul(B, exFromCoeffs(den, x))), x);
    if (numer === null) return null;
    const division = divPolyEx(numer, den);
    quotient = division.quotient;
    for (const t of partialFractionsEx(division.remainder, linear)) {
      if (degPoly(t.factor) === 2) {
        const F = irreduciblePole(t.numer, t.factor, t.power, q, x);
        if (F === null) return null;
        out.push(F);
        continue;
      }
      const at = fieldNormal(exNeg(exDiv(t.factor[0], t.factor[1])));
      const c = exDiv(t.numer[0], exPow(t.factor[1], exRat(t.power)));
      const pole = poleOverRoot(at, t.power, q, x);
      if (pole === null) return null;
      out.push(exMul(c, pole));
    }
  }
  if (quotient.length > 0) out.push(polynomialOverRoot(quotient, q, x));
  return exAdd(...out);
}

/** Split quadratic factors with real roots into linear ones; keep the others. */
function splitRealQuadratics(
  factors: readonly { factor: Ex[]; power: number }[]
): { factor: Ex[]; power: number }[] | null {
  return factors.flatMap((f) => {
    if (degPoly(f.factor) !== 2) return [f];
    const [c, b, a] = f.factor;
    const disc = fieldNormal(exSub(exPow(b, EX_TWO), exMul(exRat(4), a, c)));
    if (branchSign(disc) <= 0) return [f];
    const r = evenRoot(disc);
    const root = (s: number): Ex =>
      fieldNormal(exDiv(exAdd(exNeg(b), exMul(exRat(s), r)), exMul(EX_TWO, a)));
    return [
      { factor: scalePolyEx([exNeg(root(1)), EX_ONE], a), power: f.power },
      { factor: [exNeg(root(-1)), EX_ONE], power: f.power },
    ];
  });
}

/** `∫ P(x)/sqrt(Q) dx = R*sqrt(Q) + λ*∫ dx/sqrt(Q)`. */
function polynomialOverRoot(p: ExPoly, q: ExPoly, x: string): Ex {
  let rest = p.map(fieldNormal);
  let R: Ex[] = [];
  const dq = diffPolyEx(q);
  while (rest.length > 1) {
    // d(c x^m sqrt(Q)) = (c m x^(m-1) Q + c x^m Q'/2)/sqrt(Q): leading c*(m + 1)*a*x^(m+1)
    const m = rest.length - 2;
    const c = fieldNormal(exDiv(rest[rest.length - 1], exMul(exRat(m + 1), q[2])));
    const term = [...new Array<Ex>(m).fill(EX_ZERO), c];
    R = addPoly(R, term);
    const image = addPoly(
      mulPolyEx(diffPolyEx(term), q),
      scalePolyEx(mulPolyEx(term, dq), EX_HALF)
    );
    rest = addPoly(rest, scalePolyEx(image, EX_NEG_ONE));
    if (rest.length > m + 1) rest = rest.slice(0, m + 1);
  }
  const head = exMul(exFromCoeffs(R, x), exSqrt(exFromCoeffs(q, x)));
  return rest.length === 0 ? head : exAdd(head, exMul(rest[0], reciprocalRoot(q, x)));
}

/** `∫ dx/sqrt(a*x^2 + b*x + c)`. */
function reciprocalRoot(q: ExPoly, x: string): Ex {
  const [c, b, a] = q;
  const X = exSym(x);
  const dQ = exAdd(exMul(EX_TWO, a, X), b);
  const disc = fieldNormal(exSub(exMul(exRat(4), a, c), exPow(b, EX_TWO)));
  if (branchSign(a) < 0) {
    const r = evenRoot(exNeg(disc));
    return exMul(
      EX_NEG_ONE,
      exPow(evenRoot(exNeg(a)), EX_NEG_ONE),
      exFn('asin', cleanRatio(dQ, r))
    );
  }
  const rootA = evenRoot(a);
  if (branchSign(disc) > 0) {
    return exDiv(exFn('asinh', cleanRatio(dQ, evenRoot(disc))), rootA);
  }
  const inner = exAdd(dQ, exMul(EX_TWO, rootA, exSqrt(exFromCoeffs(q, x))));
  return exDiv(exLogAbs(exExpand(exDiv(inner, exMul(EX_TWO, rootA)))), rootA);
}

/** `∫ dx / ((x - at)^n * sqrt(Q))`. */
function poleOverRoot(at: Ex, n: number, q: ExPoly, x: string): Ex | null {
  const [C, B, A] = shifted(q, at);
  const t = exSub(exSym(x), at);
  const root = exSqrt(exFromCoeffs(q, x));
  const I = (m: number): Ex => {
    if (m === 0) return reciprocalRoot(q, x);
    if (exIs(C, 0)) {
      // sqrt(Q) has a zero at the pole
      const lead = exMul(exRat(-2, 2 * m - 1), exPow(B, EX_NEG_ONE), root, exPow(t, exRat(-m)));
      if (m === 1) return lead;
      const back = exMul(exRat(-2 * (m - 1), 2 * m - 1), exDiv(A, B));
      return exAdd(lead, exMul(back, I(m - 1)));
    }
    if (m === 1) return simplePole(A, B, C, t, root);
    const scale = exPow(exMul(C, exRat(m - 1)), EX_NEG_ONE);
    return exMul(
      scale,
      exAdd(
        exNeg(exMul(root, exPow(t, exRat(1 - m)))),
        exMul(exRat(-(2 * m - 3), 2), B, I(m - 1)),
        m === 2 ? EX_ZERO : exMul(exRat(-(m - 2)), A, I(m - 2))
      )
    );
  };
  return exIs(C, 0) && exIs(B, 0) ? null : I(n);
}

function shifted(q: ExPoly, at: Ex): Ex[] {
  const s = shiftPolyEx(q, at);
  return [s[0] ?? EX_ZERO, s[1] ?? EX_ZERO, s[2] ?? EX_ZERO];
}

/** `∫ dt / (t*sqrt(A*t^2 + B*t + C))` for `C` not zero. */
function simplePole(_A: Ex, B: Ex, C: Ex, t: Ex, root: Ex): Ex {
  const linear = exAdd(exMul(B, t), exMul(EX_TWO, C));
  if (branchSign(C) > 0) {
    const r = evenRoot(C);
    const inner = exDiv(exAdd(linear, exMul(EX_TWO, r, root)), exMul(EX_TWO, r, t));
    return exNeg(exDiv(exLogAbs(inner), r));
  }
  const r = evenRoot(exNeg(C));
  return exDiv(exFn('atan', exDiv(linear, exMul(EX_TWO, r, root))), r);
}

/**
 * `∫ (M*x + N)/((x^2 + e)*sqrt(a*x^2 + c)) dx` for a positive `e`: the even part goes with
 * `v = x/sqrt(Q)` and the odd part with `u = sqrt(Q)`. Other irreducible poles give null.
 */
function irreduciblePole(
  numer: ExPoly,
  factor: ExPoly,
  power: number,
  q: ExPoly,
  x: string
): Ex | null {
  const [c, b, a] = q;
  const [f0, f1, f2] = factor;
  if (power !== 1 || !exIs(b, 0) || !exIs(f1, 0)) return null;
  const e = fieldNormal(exDiv(f0, f2));
  const Q = exFromCoeffs(q, x);
  const u = exSqrt(Q);
  const out: Ex[] = [];
  const N = exDiv(numer[0] ?? EX_ZERO, f2);
  const M = exDiv(numer[1] ?? EX_ZERO, f2);
  // D = c - a*e; ∫ dx/((x²+e)u) = ∫ dv/(e + D v²), ∫ x dx/((x²+e)u) = ∫ du/(u² - D)
  const D = fieldNormal(exSub(c, exMul(a, e)));
  if (exIs(D, 0)) return null;
  if (!exIs(N, 0)) out.push(exMul(N, overQuadratic(D, e, exDiv(exSym(x), u))));
  if (!exIs(M, 0)) out.push(exMul(M, overQuadratic(EX_ONE, exNeg(D), u)));
  return exAdd(...out);
}

/** `∫ dv/(a*v^2 + b)` at the expression `v`. */
function overQuadratic(a: Ex, b: Ex, v: Ex): Ex {
  const s = branchSign(fieldNormal(exMul(a, b)));
  const r = evenRoot(s > 0 ? exMul(a, b) : exNeg(exMul(a, b)));
  if (s > 0) return exDiv(exFn('atan', exDiv(exMul(a, v), r)), r);
  const av = exMul(a, v);
  return exDiv(exLogAbs(exDiv(exSub(av, r), exAdd(av, r))), exMul(EX_TWO, r));
}
