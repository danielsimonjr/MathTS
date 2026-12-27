/**
 * Exact antiderivatives for the solution formulas of differential equations.
 *
 * {@link integrateSx} covers the integrands that those formulas produce: rational functions,
 * polynomials times exponentials, sines and cosines, logarithms by parts, inverse derivatives and
 * substitutions. Every result is differentiated again and compared with the integrand.
 *
 * @packageDocumentation
 */

import {
  SX_HALF,
  SX_ONE,
  SX_TWO,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxHasLeadingMinus,
  sxInteger,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceSymbol,
  sxSqrt,
  sxSub,
  sxSubstitute,
  sxSym,
} from '../exact-expression/sx.js';
import {
  differentiateSx,
  evaluateSx,
  parseSx,
  printSx,
  sxIsZero,
} from '../exact-expression/sx-text.js';
import {
  sxCoefficients,
  sxFactor,
  sxNumerDenom,
  sxPolynomial,
  sxSimplify,
} from '../exact-expression/sx-rational.js';
import { symbolicIntegral } from '../integration/symbolic-integral.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import { solveSymbolicLinear } from '../equation-solving/exact-system.js';

/** A complex number with exact parts. */
export interface ExactPair {
  readonly re: Sx;
  readonly im: Sx;
}

export const pairAdd = (a: ExactPair, b: ExactPair): ExactPair => ({
  re: sxAdd(a.re, b.re),
  im: sxAdd(a.im, b.im),
});
export const pairMultiply = (a: ExactPair, b: ExactPair): ExactPair => ({
  re: sxSub(sxMul(a.re, b.re), sxMul(a.im, b.im)),
  im: sxAdd(sxMul(a.re, b.im), sxMul(a.im, b.re)),
});
export const pairInverse = (a: ExactPair): ExactPair => {
  const size = sxPow(sxExpand(sxAdd(sxPow(a.re, SX_TWO), sxPow(a.im, SX_TWO))), sxNum(-1));
  return { re: sxMul(a.re, size), im: sxNeg(sxMul(a.im, size)) };
};

/** `P(x)*exp(a*x)*cos(b*x)` and `P(x)*exp(a*x)*sin(b*x)` in one term. */
export interface ExponentialTerm {
  /** The rate `a + i*b`. */
  readonly rate: ExactPair;
  /** Coefficients of `x^k`: the term is `Re(sum c_k*x^k*exp((a + i*b)*x))`. */
  readonly poly: ExactPair[];
}

const linear = (e: Sx, x: string): { a: Sx; b: Sx } | null => {
  const c = sxCoefficients(e, x);
  return c === null || c.length > 2 ? null : { a: c[1] ?? SX_ZERO, b: c[0] };
};

/**
 * Read a sum of polynomials times exponentials, sines and cosines of linear arguments, or null.
 */
export function readExponentialTerms(e: Sx, x: string): ExponentialTerm[] | null {
  const out = new Map<string, { rate: ExactPair; poly: ExactPair[] }>();
  const visit = (term: Sx): boolean => {
    const factors = term.kind === 'mul' ? term.factors : [term];
    let rate: Sx = SX_ZERO;
    let scale: Sx = SX_ONE;
    const waves: Array<{ fn: string; a: Sx; b: Sx }> = [];
    for (const f of factors) {
      if (!sxHas(f, x)) {
        scale = sxMul(scale, f);
        continue;
      }
      if (f.kind === 'pow' && !sxHas(f.base, x)) {
        const u = linear(sxMul(f.exp, sxCall('log', f.base)), x);
        if (u === null) return false;
        rate = sxAdd(rate, u.a);
        scale = sxMul(scale, sxCall('exp', u.b));
        continue;
      }
      const n = f.kind === 'pow' ? sxInteger(f.exp) : 1;
      const base = f.kind === 'pow' ? f.base : f;
      if (base.kind === 'call' && n !== null && n > 0 && n <= 12) {
        const u = base.args.length === 1 ? linear(base.args[0], x) : null;
        if (u === null) return false;
        if (base.fn === 'exp') {
          rate = sxAdd(rate, sxMul(sxNum(n), u.a));
          scale = sxMul(scale, sxCall('exp', sxMul(sxNum(n), u.b)));
          continue;
        }
        if (base.fn === 'sin' || base.fn === 'cos') {
          for (let i = 0; i < n; i++) waves.push({ fn: base.fn, ...u });
          continue;
        }
        if (base.fn === 'sinh' || base.fn === 'cosh') return false;
      }
      scale = sxMul(scale, f);
    }
    const poly = sxCoefficients(sxExpand(scale), x);
    if (poly === null) return false;
    // Each wave is a sum of two exponentials: cos(u) = (E + 1/E)/2, sin(u) = (E - 1/E)/(2i).
    let parts: Array<{ freq: Sx; phase: Sx; c: ExactPair }> = [
      { freq: SX_ZERO, phase: SX_ZERO, c: { re: SX_ONE, im: SX_ZERO } },
    ];
    for (const w of waves) {
      parts = parts.flatMap((p) =>
        ([1, -1] as const).map((s) => ({
          freq: sxAdd(p.freq, sxMul(sxNum(s), w.a)),
          phase: sxAdd(p.phase, sxMul(sxNum(s), w.b)),
          c: pairMultiply(
            p.c,
            w.fn === 'cos'
              ? { re: SX_HALF, im: SX_ZERO }
              : { re: SX_ZERO, im: sxMul(sxNum(-s), SX_HALF) }
          ),
        }))
      );
    }
    for (const p of parts) {
      // The real part does not change when the frequency, the phase and the coefficient conjugate.
      const flip = /^-/.test(printSx(p.freq));
      const freq = flip ? sxNeg(p.freq) : p.freq;
      const phase = flip ? sxNeg(p.phase) : p.phase;
      const c0 = flip ? { re: p.c.re, im: sxNeg(p.c.im) } : p.c;
      const c = pairMultiply(c0, { re: sxCall('cos', phase), im: sxCall('sin', phase) });
      const key = `${rate.key}|${freq.key}`;
      const own = out.get(key) ?? { rate: { re: rate, im: freq }, poly: [] };
      poly.forEach((v, k) => {
        const old = own.poly[k] ?? { re: SX_ZERO, im: SX_ZERO };
        own.poly[k] = {
          re: sxExpand(sxAdd(old.re, sxMul(v, c.re))),
          im: sxExpand(sxAdd(old.im, sxMul(v, c.im))),
        };
      });
      out.set(key, own);
    }
    return true;
  };
  const whole = sxExpand(e);
  for (const t of whole.kind === 'add' ? whole.terms : [whole]) if (!visit(t)) return null;
  return [...out.values()];
}

/** Write exponential terms as an expression. */
export function exponentialTermsSx(terms: readonly ExponentialTerm[], x: string): Sx {
  const v = sxSym(x);
  return sxAdd(
    ...terms.map(({ rate, poly }) => {
      const p = (part: 're' | 'im'): Sx =>
        sxPolynomial(
          poly.map((c) => sxSimplify(c[part])),
          v
        );
      const angle = sxMul(rate.im, v);
      const wave = sxIsZero(rate.im)
        ? p('re')
        : sxSub(sxMul(p('re'), sxCall('cos', angle)), sxMul(p('im'), sxCall('sin', angle)));
      return sxExpand(sxMul(sxCall('exp', sxMul(rate.re, v)), wave));
    })
  );
}

function integrateExponentials(e: Sx, x: string): Sx | null {
  const terms = readExponentialTerms(e, x);
  if (terms === null) return null;
  return exponentialTermsSx(
    terms.map(({ rate, poly }) => {
      if (sxIsZero(rate.re) && sxIsZero(rate.im)) {
        const zero = { re: SX_ZERO, im: SX_ZERO };
        const up = poly.map((c, k) => pairMultiply(c, { re: sxNum(1, k + 1), im: SX_ZERO }));
        return { rate, poly: [zero, ...up] };
      }
      // Q' + rate*Q = P, from the highest power down.
      const inverse = pairInverse(rate);
      const q: ExactPair[] = [];
      for (let k = poly.length - 1; k >= 0; k--) {
        const next = q[k + 1];
        const rest =
          next === undefined
            ? poly[k]
            : pairAdd(poly[k], pairMultiply(next, { re: sxNum(-(k + 1)), im: SX_ZERO }));
        q[k] = pairMultiply(rest, inverse);
      }
      return { rate, poly: q };
    }),
    x
  );
}

const hasCall = (e: Sx): boolean => {
  if (e.kind === 'call') return true;
  let found = false;
  sxMapChildren(e, (c) => {
    found ||= hasCall(c);
    return c;
  });
  return found;
};

/** A quotient of polynomials by partial fractions over factors of degree 1 and 2. */
function integrateRational(e: Sx, x: string): Sx | null {
  const { num, den } = sxNumerDenom(e);
  const top = sxCoefficients(num, x);
  const bottom = sxCoefficients(den, x);
  if (top === null || bottom === null || bottom.length === 1 || bottom.length > 13) return null;
  const v = sxSym(x);
  // Polynomial division.
  const rest = [...top];
  const quotient: Sx[] = [];
  const d = bottom.length - 1;
  for (let k = rest.length - 1; k >= d; k--) {
    const q = sxSimplify(sxDiv(rest[k], bottom[d]));
    quotient[k - d] = q;
    for (let j = 0; j <= d; j++)
      rest[k - d + j] = sxSimplify(sxSub(rest[k - d + j], sxMul(q, bottom[j])));
  }
  for (let k = 0; k < quotient.length; k++) quotient[k] ??= SX_ZERO;
  const whole = sxAdd(
    ...quotient.map((q, k) => sxMul(sxDiv(q, sxNum(k + 1)), sxPow(v, sxNum(k + 1))))
  );
  const split = polynomialRadicals(bottom);
  const inRationals = bottom.every((c) => sxRational(c) !== null);
  const form = inRationals ? sxFactor(den) : den;
  const factors: Array<{ poly: Sx[]; mult: number }> = [];
  let scale: Sx = SX_ONE;
  const [low, middle = SX_ZERO, high = SX_ZERO] = bottom;
  const discriminant = sxExpand(sxSub(sxPow(middle, SX_TWO), sxMul(sxNum(4), low, high)));
  const realRoots = inRationals || (d === 2 && !sxHasLeadingMinus(discriminant));
  const isReal =
    realRoots && split.unresolved.length === 0 && split.roots.every((r) => !sxHas(r.value, 'i'));
  if (isReal && split.roots.every((r) => !hasCall(r.value))) {
    // Real roots in square roots: every factor is linear.
    scale = bottom[d];
    for (const r of split.roots) factors.push({ poly: [sxNeg(r.value), SX_ONE], mult: r.mult });
  }
  for (const f of factors.length > 0 ? [] : form.kind === 'mul' ? form.factors : [form]) {
    if (!sxHas(f, x)) {
      scale = sxMul(scale, f);
      continue;
    }
    const mult = f.kind === 'pow' ? sxInteger(f.exp) : 1;
    const poly = sxCoefficients(f.kind === 'pow' ? f.base : f, x);
    if (mult === null || poly === null || poly.length > 3) return null;
    factors.push({ poly, mult });
  }
  // rest/den = sum over factors and powers of A/(l)^j or (A*x + B)/(q)^j.
  interface Unknown {
    f: { poly: Sx[]; mult: number };
    j: number;
    power: number;
  }
  const unknowns: Unknown[] = factors.flatMap((f) =>
    Array.from({ length: f.mult }, (_, j) => j + 1).flatMap((j) =>
      Array.from({ length: f.poly.length - 1 }, (_, power) => ({ f, j, power }))
    )
  );
  const columns = unknowns.map(({ f, j, power }) => {
    const others = factors.map((g) =>
      sxPow(sxPolynomial(g.poly, v), sxNum(g === f ? g.mult - j : g.mult))
    );
    return sxCoefficients(sxExpand(sxMul(scale, sxPow(v, sxNum(power)), ...others)), x) ?? [];
  });
  const A = Array.from({ length: d }, (_, r) => columns.map((c) => c[r] ?? SX_ZERO));
  const b = Array.from({ length: d }, (_, r) => rest[r] ?? SX_ZERO);
  const { values } = solveSymbolicLinear(
    A,
    b,
    unknowns.map((_, i) => `u_${i}_`)
  );
  if (values === null) return null;
  const parts: Sx[] = [whole];
  for (const f of factors) {
    for (let j = 1; j <= f.mult; j++) {
      const own = (power: number): Sx =>
        values[unknowns.findIndex((u) => u.f === f && u.j === j && u.power === power)];
      const P = sxPolynomial(f.poly, v);
      if (f.poly.length === 2) {
        const c = sxDiv(own(0), f.poly[1]);
        parts.push(
          j === 1 ? sxMul(c, sxCall('log', P)) : sxMul(c, sxNum(1, 1 - j), sxPow(P, sxNum(1 - j)))
        );
        continue;
      }
      // (B*x + A)/q^j with q = a*x^2 + b*x + c.
      const [c0, b0, a0] = f.poly;
      const half = sxDiv(own(1), sxMul(SX_TWO, a0));
      const free = sxSub(own(0), sxMul(half, b0));
      parts.push(
        j === 1
          ? sxMul(half, sxCall('log', P))
          : sxMul(half, sxNum(1, 1 - j), sxPow(P, sxNum(1 - j)))
      );
      if (sxIsZero(free)) continue;
      const disc = sxExpand(sxSub(sxMul(sxNum(4), a0, c0), sxPow(b0, SX_TWO)));
      const slope = sxAdd(sxMul(SX_TWO, a0, v), b0);
      // I_1 = 2/sqrt(D)*atan((2ax + b)/sqrt(D)) and the reduction formula for I_j.
      const root = sxSqrt(disc);
      let I = sxMul(SX_TWO, sxPow(root, sxNum(-1)), sxCall('atan', sxDiv(slope, root)));
      for (let m = 1; m < j; m++) {
        I = sxAdd(
          sxDiv(slope, sxMul(sxNum(m), disc, sxPow(P, sxNum(m)))),
          sxMul(sxNum(2 * (2 * m - 1), m), a0, sxPow(disc, sxNum(-1)), I)
        );
      }
      parts.push(sxMul(free, I));
    }
  }
  return sxAdd(...parts);
}

/** `1/sqrt(q(x))` and `(p*x + s)/sqrt(q(x))` for a quadratic `q`. */
function integrateInverseRoot(e: Sx, x: string): Sx | null {
  let root: Sx | null = null;
  for (const f of e.kind === 'mul' ? e.factors : [e]) {
    if (f.kind === 'pow' && sxRational(f.exp)?.den === 2n && sxRational(f.exp)?.num === -1n) {
      if (sxHas(f.base, x)) root = f.base;
    }
  }
  if (root === null) return null;
  const q = sxCoefficients(root, x);
  const p = sxCoefficients(sxSimplify(sxMul(e, sxSqrt(root))), x);
  if (q === null || p === null || q.length !== 3 || p.length > 2) return null;
  const [c, b, a] = q;
  const lead = sxRational(a);
  if (lead === null) return null;
  const v = sxSym(x);
  const linearPart = sxDiv(p[1] ?? SX_ZERO, a);
  const free = sxSub(p[0], sxMul(linearPart, b, SX_HALF));
  const slope = sxAdd(sxMul(SX_TWO, a, v), b);
  const disc = sxExpand(sxSub(sxPow(b, SX_TWO), sxMul(sxNum(4), a, c)));
  const arc =
    lead.num < 0n
      ? sxNeg(sxDiv(sxCall('asin', sxDiv(slope, sxSqrt(disc))), sxSqrt(sxNeg(a))))
      : sxDiv(sxCall('log', sxAdd(slope, sxMul(SX_TWO, sxSqrt(a), sxSqrt(root)))), sxSqrt(a));
  return sxAdd(sxMul(linearPart, sxSqrt(root)), sxMul(free, arc));
}

/** Subexpressions that can be the new variable of a substitution. */
function substitutions(e: Sx, x: string, out: Map<string, Sx> = new Map()): Map<string, Sx> {
  if (!sxHas(e, x) || e.kind === 'sym') return out;
  if (e.kind === 'call') {
    out.set(e.key, e);
    for (const a of e.args) if (a.kind !== 'sym') out.set(a.key, a);
  }
  if (e.kind === 'pow') {
    if (e.base.kind !== 'sym') out.set(e.base.key, e.base);
    if (sxHas(e.exp, x)) out.set(e.key, e);
  }
  sxMapChildren(e, (c) => {
    substitutions(c, x, out);
    return c;
  });
  return out;
}

function integrateBySubstitution(e: Sx, x: string, depth: number): Sx | null {
  if (depth > 3) return null;
  const name = `${x}_s`;
  for (const u of substitutions(e, x).values()) {
    if (linear(u, x) !== null && depth > 0) continue;
    const slope = differentiateSx(u, x);
    if (sxIsZero(slope)) continue;
    const quotient = sxSimplify(sxDiv(e, slope));
    const swap = (n: Sx): Sx => {
      if (n.key === u.key) return sxSym(name);
      if (n.kind === 'pow' && u.kind === 'pow' && n.base.key === u.base.key) {
        const r = sxRational(sxSimplify(sxDiv(n.exp, u.exp)));
        if (r !== null) return sxPow(sxSym(name), sxNum(r.num, r.den));
      }
      if (n.kind === 'call' && n.fn === 'exp' && u.kind === 'call' && u.fn === 'exp') {
        const r = sxRational(sxSimplify(sxDiv(n.args[0], u.args[0])));
        if (r !== null) return sxPow(sxSym(name), sxNum(r.num, r.den));
      }
      return sxHas(n, x) ? sxMapChildren(n, swap) : n;
    };
    const inner = swap(quotient);
    if (sxHas(inner, x)) continue;
    const found = attempt(inner, name, depth + 1);
    if (found !== null) return sxReplaceSymbol(found, name, u);
  }
  return null;
}

/** A root `(a*x + b)^(1/n)` becomes the new variable. */
function integrateByRoot(e: Sx, x: string, depth: number): Sx | null {
  if (depth > 2) return null;
  let found: { base: Sx; n: bigint } | null = null;
  const look = (n: Sx): Sx => {
    if (n.kind === 'pow' && sxHas(n.base, x)) {
      const r = sxRational(n.exp);
      if (r !== null && r.den !== 1n && linear(n.base, x) !== null) {
        found = { base: n.base, n: r.den };
      }
    }
    return sxMapChildren(n, look);
  };
  look(e);
  const root = found as { base: Sx; n: bigint } | null;
  if (root === null) return null;
  const { base, n } = root;
  const u = linear(base, x);
  if (u === null) return null;
  const name = `${x}_r`;
  const v = sxSym(name, true);
  const back = sxDiv(sxSub(sxPow(v, sxNum(n)), u.b), u.a);
  const inner = sxMul(
    sxReplaceSymbol(e, x, back),
    sxNum(n),
    sxPow(v, sxNum(n - 1n)),
    sxPow(u.a, sxNum(-1))
  );
  const F = attempt(sxSimplify(inner), name, depth + 1);
  return F === null ? null : sxReplaceSymbol(F, name, sxPow(base, sxNum(1n, n)));
}

/** `P(x)*f(x)` with `f` a logarithm or an inverse function: integrate `P` and differentiate `f`. */
function integrateByParts(e: Sx, x: string, depth: number): Sx | null {
  if (depth > 3) return null;
  const factors = e.kind === 'mul' ? e.factors : [e];
  const k = factors.findIndex((f) => {
    const base = f.kind === 'pow' ? f.base : f;
    return (
      base.kind === 'call' &&
      ['log', 'atan', 'asin', 'acos', 'asinh', 'acosh', 'atanh'].includes(base.fn) &&
      sxHas(base, x)
    );
  });
  if (k < 0) return null;
  const f = factors[k];
  if (f.kind === 'pow' && (sxInteger(f.exp) ?? 0) < 1) return null;
  const F = attempt(sxMul(...factors.filter((_, i) => i !== k)), x, depth + 1);
  if (F === null || /log|atan|asin/.test(F.key)) return null;
  const rest = attempt(sxSimplify(sxMul(F, differentiateSx(f, x))), x, depth + 1);
  return rest === null ? null : sxSub(sxMul(F, f), rest);
}

/** `exp(a*x^2 + b*x + c)` in terms of `erf` and `erfi`. */
function integrateGaussian(e: Sx, x: string): Sx | null {
  if (e.kind !== 'call' || e.fn !== 'exp') return null;
  const q = sxCoefficients(e.args[0], x);
  if (q === null || q.length !== 3) return null;
  const [c, b, a] = q;
  const down = sxHasLeadingMinus(a);
  const k = sxSqrt(down ? sxNeg(a) : a);
  // a*x^2 + b*x + c = a*(x + b/(2a))^2 + c - b^2/(4a)
  const shift = sxDiv(b, sxMul(SX_TWO, a));
  const rest = sxSub(c, sxDiv(sxPow(b, SX_TWO), sxMul(sxNum(4), a)));
  return sxMul(
    sxCall('exp', rest),
    sxSqrt(sxSym('pi', true)),
    SX_HALF,
    sxPow(k, sxNum(-1)),
    sxCall(down ? 'erf' : 'erfi', sxMul(k, sxAdd(sxSym(x), shift)))
  );
}

const TRIG_FORMS: Readonly<Record<string, (s: Sx, c: Sx) => Sx>> = {
  sin: (s) => s,
  cos: (_, c) => c,
  tan: (s, c) => sxDiv(s, c),
  cot: (s, c) => sxDiv(c, s),
  sec: (_, c) => sxPow(c, sxNum(-1)),
  csc: (s) => sxPow(s, sxNum(-1)),
};

/** A rational function of the sine and cosine of one linear argument. */
function integrateTrigonometric(e: Sx, x: string, depth: number): Sx | null {
  let angle: Sx | null = null;
  let fits = true;
  const s = sxSym('s_trig_');
  const c = sxSym('c_trig_');
  const swap = (n: Sx): Sx => {
    if (!sxHas(n, x)) return n;
    if (n.kind === 'call' && Object.hasOwn(TRIG_FORMS, n.fn)) {
      angle ??= n.args[0];
      if (n.args[0].key === angle.key) return TRIG_FORMS[n.fn](s, c);
    }
    if (n.kind === 'sym' || n.kind === 'call') {
      fits = false;
      return n;
    }
    return sxMapChildren(n, swap);
  };
  const inner = swap(e);
  const u = angle as Sx | null;
  if (!fits || u === null || linear(u, x) === null || depth > 1) return null;
  const { num, den } = sxNumerDenom(inner);
  // With s^2 = 1 - c^2 the numerator has the form p(c) + s*q(c).
  const powers = sxCoefficients(num, 's_trig_');
  if (powers !== null && !sxHas(den, 's_trig_')) {
    const square = sxSub(SX_ONE, sxPow(c, SX_TWO));
    let even: Sx = SX_ZERO;
    let odd: Sx = SX_ZERO;
    powers.forEach((v, k) => {
      const term = sxMul(v, sxPow(square, sxNum(k >> 1)));
      if (k % 2 === 0) even = sxAdd(even, term);
      else odd = sxAdd(odd, term);
    });
    // Each term c^k/den is integrated on its own; the odd part is a substitution.
    const back = (v: Sx): Sx =>
      sxReplaceSymbol(sxReplaceSymbol(v, 's_trig_', sxCall('sin', u)), 'c_trig_', sxCall('cos', u));
    const slope = linear(u, x)?.a ?? SX_ONE;
    const oddPart = sxIsZero(odd)
      ? SX_ZERO
      : attempt(sxSimplify(sxDiv(sxExpand(odd), den)), 'c_trig_', depth + 1);
    const wide = sxExpand(sxMul(sxExpand(even), sxPow(den, sxNum(-1))));
    const parts = (wide.kind === 'add' ? wide.terms : [wide]).map((t) => {
      const own = back(t);
      const secant = sxSimplify(sxMul(own, sxCall('cos', u)));
      if (!sxHas(secant, x)) return sxMul(secant, sxDiv(QUOTIENT_LOGS.sec(u), slope));
      return sxHas(own, x) ? integrateExponentials(own, x) : sxMul(own, sxSym(x));
    });
    if (oddPart !== null && parts.every((p): p is Sx => p !== null)) {
      return sxAdd(sxNeg(sxDiv(back(oddPart), slope)), ...parts);
    }
  }
  // t = tan(u/2): s = 2t/(1 + t^2), c = (1 - t^2)/(1 + t^2), dx = 2 dt/(a*(1 + t^2)).
  const t = sxSym('t_trig_');
  const unit = sxPow(sxAdd(SX_ONE, sxPow(t, SX_TWO)), sxNum(-1));
  const body = sxMul(
    sxSubstitute(
      inner,
      new Map([
        ['s_trig_', sxMul(SX_TWO, t, unit)],
        ['c_trig_', sxMul(sxSub(SX_ONE, sxPow(t, SX_TWO)), unit)],
      ])
    ),
    SX_TWO,
    unit,
    sxPow(linear(u, x)?.a ?? SX_ONE, sxNum(-1))
  );
  const F = integrateRational(sxSimplify(body), 't_trig_');
  return F === null ? null : sxReplaceSymbol(F, 't_trig_', sxCall('tan', sxMul(SX_HALF, u)));
}

const logOf = (e: Sx): Sx => sxCall('log', e);

const QUOTIENT_LOGS: Readonly<Record<string, (u: Sx) => Sx>> = {
  tan: (u) => sxNeg(logOf(sxCall('cos', u))),
  cot: (u) => logOf(sxCall('sin', u)),
  sec: (u) => logOf(sxAdd(sxCall('sec', u), sxCall('tan', u))),
  csc: (u) => sxNeg(logOf(sxAdd(sxCall('csc', u), sxCall('cot', u)))),
  tanh: (u) => logOf(sxCall('cosh', u)),
  coth: (u) => logOf(sxCall('sinh', u)),
};

function attempt(e: Sx, x: string, depth: number): Sx | null {
  if (!sxHas(e, x)) return sxMul(e, sxSym(x));
  const own = e.kind === 'pow' ? e : null;
  if (own !== null && !sxHas(own.exp, x) && sxRational(own.exp) !== null) {
    const u = linear(own.base, x);
    if (u !== null) {
      const up = sxAdd(own.exp, SX_ONE);
      return sxIsZero(up)
        ? sxDiv(sxCall('log', own.base), u.a)
        : sxDiv(sxPow(own.base, up), sxMul(u.a, up));
    }
  }
  if (e.kind === 'call' && Object.hasOwn(QUOTIENT_LOGS, e.fn)) {
    const u = linear(e.args[0], x);
    if (u !== null) return sxDiv(QUOTIENT_LOGS[e.fn](e.args[0]), u.a);
  }
  const exponential = integrateExponentials(e, x);
  if (exponential !== null) return exponential;
  const rational = integrateRational(e, x);
  if (rational !== null) return rational;
  const factors = e.kind === 'mul' ? e.factors : [e];
  const still = factors.filter((f) => !sxHas(f, x));
  if (still.length > 0) {
    const inner = attempt(sxMul(...factors.filter((f) => sxHas(f, x))), x, depth);
    return inner === null ? null : sxMul(...still, inner);
  }
  if (e.kind === 'add') {
    const parts = e.terms.map((t) => attempt(t, x, depth));
    if (parts.every((p): p is Sx => p !== null)) return sxAdd(...parts);
  }
  const found =
    integrateInverseRoot(e, x) ??
    integrateGaussian(e, x) ??
    integrateByParts(e, x, depth) ??
    integrateBySubstitution(e, x, depth) ??
    integrateByRoot(e, x, depth) ??
    integrateTrigonometric(e, x, depth);
  if (found !== null) return found;
  const wide = sxExpand(e);
  if (wide.kind === 'add' && wide.key !== e.key) {
    const parts = wide.terms.map((t) => attempt(t, x, depth + 1));
    if (depth < 3 && parts.every((p): p is Sx => p !== null)) return sxAdd(...parts);
  }
  if (depth > 0) return null;
  try {
    const text = symbolicIntegral(printSx(e), x);
    // A decimal in the text means that the integral is not exact.
    return /integral\(|\d\.\d{4}/.test(text) ? null : parseSx(text);
  } catch {
    return null;
  }
}

const SAMPLES = [0.3718, 0.7291, 1.4142, 2.2361];

/** True when `F' = f` at the sample points at which both have a value. */
function isAntiderivative(F: Sx, f: Sx, x: string): boolean {
  const d = differentiateSx(F, x);
  let seen = 0;
  for (const at of SAMPLES) {
    const scope: Record<string, number> = {};
    let k = 0;
    for (const s of [...sxFreeSymbols(f), ...sxFreeSymbols(F)]) {
      if (s !== x) scope[s] ??= 1.1 + 0.317 * ++k;
    }
    scope[x] = at;
    const a = evaluateSx(d, scope);
    const b = evaluateSx(f, scope);
    const values = [a.re, a.im, b.re, b.im];
    if (!values.every(Number.isFinite)) continue;
    seen++;
    if (Math.hypot(a.re - b.re, a.im - b.im) > 1e-8 * Math.max(1, a.m, b.m)) return false;
  }
  return seen > 0;
}

/** An antiderivative of `e` in `x`, or null when no rule applies. The result is verified. */
export function integrateSx(e: Sx, x: string): Sx | null {
  for (const form of [e, sxSimplify(e)]) {
    const F = attempt(form, x, 0);
    if (F !== null && isAntiderivative(F, e, x)) return F;
  }
  return null;
}
