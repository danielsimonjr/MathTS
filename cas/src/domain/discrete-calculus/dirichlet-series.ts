/**
 * Dirichlet series and convolutions, and generalized Bernoulli numbers.
 *
 * @packageDocumentation
 */

import {
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import {
  printSx,
  requireVariable,
  sxIsZero,
  sxToNumber,
  toSx,
} from '../exact-expression/sx-text.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import {
  divisorsBigInt,
  factorizeBigInt,
} from '../../../../functions/src/combinatorics/integers.js';

/** `zeta(scale*s - shift)^power`. */
interface ZetaFactor {
  readonly scale: number;
  readonly shift: Sx;
  readonly power: number;
}

/** A coefficient times a product of zeta functions. */
interface DirichletTerm {
  readonly c: Sx;
  readonly zetas: readonly ZetaFactor[];
}

const zeta = (scale: number, shift: Sx, power: number): ZetaFactor => ({ scale, shift, power });

/** The Dirichlet series of arithmetic functions of `n`. */
const ARITHMETIC: Readonly<Record<string, (args: readonly Sx[]) => ZetaFactor[]>> = {
  moebiusMu: () => [zeta(1, SX_ZERO, -1)],
  eulerPhi: () => [zeta(1, SX_ONE, 1), zeta(1, SX_ZERO, -1)],
  divisorSigma: ([, k = SX_ONE]) => [zeta(1, SX_ZERO, 1), zeta(1, k, 1)],
  liouvilleLambda: () => [zeta(2, SX_ZERO, 1), zeta(1, SX_ZERO, -1)],
};

const joinZetas = (list: readonly ZetaFactor[]): ZetaFactor[] => {
  const out = new Map<string, ZetaFactor>();
  for (const z of list) {
    const shift = sxSimplify(z.shift);
    const key = `${z.scale}|${shift.key}`;
    out.set(key, { scale: z.scale, shift, power: (out.get(key)?.power ?? 0) + z.power });
  }
  return [...out.values()].filter((z) => z.power !== 0);
};

/** Read a sum of terms `c*n^k*g(n)` with at most one arithmetic function `g`. */
function readTerms(e: Sx, n: string, caller: string): DirichletTerm[] {
  const wide = sxExpand(e);
  return (wide.kind === 'add' ? wide.terms : [wide]).map((term) => {
    let c: Sx = SX_ONE;
    let power: Sx = SX_ZERO;
    let zetas: ZetaFactor[] | null = null;
    let sign = false;
    const cannot = (): RangeError =>
      new RangeError(`${caller}: no Dirichlet series for ${printSx(term)}`);
    for (const f of term.kind === 'mul' ? term.factors : [term]) {
      if (!sxHas(f, n)) {
        c = sxMul(c, f);
        continue;
      }
      if (f.kind === 'sym') {
        power = sxAdd(power, SX_ONE);
        continue;
      }
      if (f.kind === 'pow' && f.base.kind === 'sym' && !sxHas(f.exp, n)) {
        power = sxAdd(power, f.exp);
        continue;
      }
      if (f.kind === 'pow' && sxInteger(f.base) === -1 && sxIsZero(sxSub(f.exp, sxSym(n)))) {
        sign = !sign;
        continue;
      }
      const square = f.kind === 'pow' && sxInteger(f.exp) === 2 ? f.base : null;
      const call = square ?? f;
      if (zetas !== null || call.kind !== 'call') throw cannot();
      const at = call.args[0];
      if (square !== null) {
        if (call.fn !== 'moebiusMu' || at.kind !== 'sym') throw cannot();
        zetas = [zeta(1, SX_ZERO, 1), zeta(2, SX_ZERO, -1)];
        continue;
      }
      if (call.fn === 'DiscreteDelta' && sxIsZero(sxSub(at, sxSub(sxSym(n), SX_ONE)))) {
        zetas = [];
        continue;
      }
      if (!Object.hasOwn(ARITHMETIC, call.fn) || at.kind !== 'sym') throw cannot();
      if (call.args.slice(1).some((a) => sxHas(a, n))) throw cannot();
      zetas = ARITHMETIC[call.fn](call.args);
    }
    const own = zetas ?? [zeta(1, SX_ZERO, 1)];
    if (sign) {
      // sum (-1)^n*n^(k - s) = (2^(1 + k - s) - 1)*zeta(s - k): only the transform uses it.
      if (zetas !== null) throw cannot();
      throw new AlternatingTerm(c, power);
    }
    // A factor n^k moves s to s - k.
    return {
      c,
      zetas: joinZetas(
        own.map((z) => ({ ...z, shift: sxAdd(z.shift, sxMul(sxNum(z.scale), power)) }))
      ),
    };
  });
}

/** Signals `c*(-1)^n*n^k`, whose series is not a product of zeta functions. */
class AlternatingTerm extends RangeError {
  constructor(
    readonly c: Sx,
    readonly power: Sx
  ) {
    super('DirichletConvolve: no rule for (-1)^n; give a number for the output variable');
    this.name = 'AlternatingTerm';
  }
}

/**
 * The Dirichlet series `sum f(n)/n^s` for `n = 1, 2, ...` (Wolfram `DirichletTransform`).
 *
 * @param f - A sum of terms `c*n^k*g(n)`, where `g` is `moebiusMu(n)`, `eulerPhi(n)`,
 *   `divisorSigma(n, k)`, `liouvilleLambda(n)`, `moebiusMu(n)^2`, `(-1)^n` or `DiscreteDelta(n - 1)`
 * @param n - The index
 * @param s - The variable of the series
 * @returns Text with `zeta`
 *
 * @example
 * DirichletTransform('eulerPhi(n)', 'n', 's'); // => 'zeta(s - 1)/zeta(s)'
 */
export function DirichletTransform(f: string, n: string, s: string): string {
  const caller = 'DirichletTransform';
  const index = requireVariable(n, caller, 'index');
  const out = requireVariable(s, caller, 'output variable');
  if (index === out) throw new RangeError(`${caller}: use two different variables`);
  const S = sxSym(out);
  const wide = sxExpand(toSx(f, caller));
  const parts = (wide.kind === 'add' ? wide.terms : [wide]).map((term) => {
    if (sxIsZero(term)) return SX_ZERO;
    try {
      const [{ c, zetas }] = readTerms(term, index, caller);
      return sxMul(
        c,
        ...zetas.map((z) =>
          sxPow(sxCall('zeta', sxSub(sxMul(sxNum(z.scale), S), z.shift)), sxNum(z.power))
        )
      );
    } catch (error) {
      if (!(error instanceof AlternatingTerm)) throw error;
      const u = sxSub(S, error.power);
      return sxMul(error.c, sxSub(sxPow(sxNum(2), sxSub(SX_ONE, u)), SX_ONE), sxCall('zeta', u));
    }
  });
  return printSx(sxAdd(...parts));
}

/** The arithmetic function of a product of zeta functions, as an expression in `m`. */
function inverseTerm(zetas: readonly ZetaFactor[], m: Sx): Sx | null {
  if (zetas.length === 0) return sxCall('DiscreteDelta', sxSub(m, SX_ONE));
  const flat = zetas.flatMap((z) =>
    Array.from({ length: Math.abs(z.power) }, () => ({ ...z, power: Math.sign(z.power) }))
  );
  const power = (k: Sx): Sx => sxPow(m, k);
  if (flat.length === 1 && flat[0].scale === 1) {
    const [z] = flat;
    return z.power === 1 ? power(z.shift) : sxMul(power(z.shift), sxCall('moebiusMu', m));
  }
  if (flat.length !== 2) return null;
  const up = flat.filter((z) => z.power === 1);
  const down = flat.filter((z) => z.power === -1);
  if (up.length === 2 && up.every((z) => z.scale === 1)) {
    const gap = sxSimplify(sxSub(up[1].shift, up[0].shift));
    const k = sxInteger(gap);
    const [low, high] = k !== null && k < 0 ? [up[1], up[0]] : up;
    const order = sxSimplify(sxSub(high.shift, low.shift));
    return sxMul(power(low.shift), sxCall('divisorSigma', m, order));
  }
  if (up.length !== 1) return null;
  const [a, b] = [up[0], down[0]];
  if (a.scale === 1 && b.scale === 1 && sxIsZero(sxSub(a.shift, sxAdd(b.shift, SX_ONE)))) {
    return sxMul(power(b.shift), sxCall('eulerPhi', m));
  }
  const twice = (wide: ZetaFactor, one: ZetaFactor): boolean =>
    wide.scale === 2 && one.scale === 1 && sxIsZero(sxSub(wide.shift, sxMul(sxNum(2), one.shift)));
  if (twice(a, b)) return sxMul(power(b.shift), sxCall('liouvilleLambda', m));
  if (twice(b, a)) return sxMul(power(a.shift), sxPow(sxCall('moebiusMu', m), sxNum(2)));
  return null;
}

/** Replace the arithmetic functions of integers by their values. */
function arithmeticValues(e: Sx, caller: string): Sx {
  const n = sxMapChildren(e, (c) => arithmeticValues(c, caller));
  if (n.kind !== 'call') return n;
  const at = sxInteger(n.args[0]);
  if (n.fn === 'DiscreteDelta') return at === null ? n : sxNum(at === 0 ? 1 : 0);
  if (!Object.hasOwn(ARITHMETIC, n.fn) || at === null || at < 1) return n;
  const factors = factorizeBigInt(caller, BigInt(at));
  if (n.fn === 'moebiusMu') {
    return sxNum(factors.some(([, k]) => k > 1) ? 0 : factors.length % 2 === 0 ? 1 : -1);
  }
  if (n.fn === 'liouvilleLambda') {
    return sxNum(factors.reduce((s, [, k]) => s + k, 0) % 2 === 0 ? 1 : -1);
  }
  if (n.fn === 'eulerPhi') {
    return sxNum(factors.reduce((v, [p]) => (v / p) * (p - 1n), BigInt(at)));
  }
  const k = n.args[1] ?? SX_ONE;
  return sxAdd(...divisorsBigInt(BigInt(at)).map((d) => sxPow(sxNum(d), k)));
}

/**
 * The Dirichlet convolution `sum f(d)*g(m/d)` over the divisors `d` of `m` (Wolfram
 * `DirichletConvolve`).
 *
 * @param f - Expression in `n`, as for `DirichletTransform`; any expression when `m` is a number
 * @param g - Expression in `n`
 * @param n - The index of `f` and `g`
 * @param m - A variable name for a symbolic result, or a positive integer
 * @returns Text for a name; a number for an integer
 * @throws RangeError when the result has no form with the known arithmetic functions
 *
 * @example
 * DirichletConvolve('eulerPhi(n)', '1', 'n', 'm');  // => 'm'
 * DirichletConvolve('moebiusMu(n)', 'n', 'n', 12);  // => 4
 */
export function DirichletConvolve(f: string, g: string, n: string, m: string): string;
export function DirichletConvolve(f: string, g: string, n: string, m: number): number;
export function DirichletConvolve(
  f: string,
  g: string,
  n: string,
  m: string | number
): string | number {
  const caller = 'DirichletConvolve';
  const index = requireVariable(n, caller, 'index');
  const [F, G] = [toSx(f, caller), toSx(g, caller)];
  if (typeof m === 'number') {
    if (!Number.isSafeInteger(m) || m < 1) {
      throw new RangeError(`${caller}: m must be a positive integer`);
    }
    const at = (e: Sx, k: bigint): Sx =>
      arithmeticValues(sxReplaceSymbol(e, index, sxNum(k)), caller);
    const M = BigInt(m);
    const sum = sxAdd(...divisorsBigInt(M).map((d) => sxMul(at(F, d), at(G, M / d))));
    const value = sxFreeSymbols(sum).size > 0 ? null : sxToNumber(sum);
    if (value === null) throw new RangeError(`${caller}: ${printSx(sum)} is not a real number`);
    return value;
  }
  const out = sxSym(requireVariable(m, caller, 'output variable'));
  const [a, b] = [readTerms(F, index, caller), readTerms(G, index, caller)];
  const groups = new Map<string, { zetas: ZetaFactor[]; c: Sx }>();
  for (const p of a) {
    for (const q of b) {
      const zetas = joinZetas([...p.zetas, ...q.zetas]);
      const key = zetas
        .map((z) => `${z.scale}|${z.shift.key}|${z.power}`)
        .sort()
        .join(';');
      const old = groups.get(key);
      groups.set(key, { zetas, c: sxAdd(old?.c ?? SX_ZERO, sxMul(p.c, q.c)) });
    }
  }
  const parts = [...groups.values()].map(({ zetas, c }) => {
    if (sxIsZero(c)) return SX_ZERO;
    const e = inverseTerm(zetas, out);
    if (e === null) {
      throw new RangeError(`${caller}: the result has no known form; give a number for ${m}`);
    }
    return sxMul(c, e);
  });
  return printSx(sxAdd(...parts));
}

/**
 * The generalized Bernoulli polynomial of Norlund (Wolfram `NorlundB`): `n!` times the coefficient
 * of `t^n` in `(t/(exp(t) - 1))^a*exp(x*t)`.
 *
 * @param n - Non-negative integer
 * @param a - The order: a number, or text for a polynomial in a symbol
 * @param x - The argument (default 0): a number or text
 * @returns A number when `a` and `x` are numbers, else text
 *
 * @example
 * NorlundB(2, 1);       // => 0.16666666666666666 (the Bernoulli number)
 * NorlundB(2, 'a');     // => 'a^2/4 - a/12'
 */
export function NorlundB(n: number, a: number, x?: number): number;
export function NorlundB(n: number, a: number | string, x?: number | string): string;
export function NorlundB(n: number, a: number | string, x: number | string = 0): number | string {
  const caller = 'NorlundB';
  if (!Number.isInteger(n) || n < 0 || n > 300) {
    throw new RangeError(`${caller}: n must be an integer from 0 to 300`);
  }
  const [A, X] = [toSx(a, caller, 'order'), toSx(x, caller, 'argument')];
  // ((exp(t) - 1)/t)^(-a) by the recurrence of Miller; h_j = 1/(j + 1)!.
  const h: bigint[] = [1n];
  for (let j = 1; j <= n; j++) h.push(h[j - 1] * BigInt(j + 1));
  const c: Sx[] = [SX_ONE];
  for (let k = 1; k <= n; k++) {
    const terms: Sx[] = [];
    for (let j = 1; j <= k; j++) {
      const w = sxSub(sxNeg(sxMul(sxNum(j), A)), sxNum(k - j));
      terms.push(sxMul(w, sxNum(1n, h[j] * BigInt(k)), c[k - j]));
    }
    c.push(sxExpand(sxAdd(...terms)));
  }
  let factorial = 1n;
  const terms: Sx[] = [];
  for (let j = n; j >= 0; j--) {
    // n!/(n - j)!*c_j*x^(n - j), with factorial = (n - j)!
    if (n - j > 0) factorial *= BigInt(n - j);
    terms.push(sxMul(c[j], sxNum(1n, factorial), n === j ? SX_ONE : sxPow(X, sxNum(n - j))));
  }
  const value = sxMul(sxNum(factorial), sxAdd(...terms));
  if (typeof a === 'number' && typeof x === 'number') {
    const v = sxToNumber(value);
    if (v === null) throw new RangeError(`${caller}: the value is not finite`);
    return v;
  }
  return printSx(sxSimplify(sxExpand(value)));
}
