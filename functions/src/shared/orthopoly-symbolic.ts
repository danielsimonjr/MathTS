/**
 * Exact symbolic polynomial generators for classical orthogonal polynomials
 * and Bernstein basis polynomials.
 *
 * Lives in `src/shared/` with zero layer imports so both `src/typed/special/`
 * and `src/special/` can produce exact rational-coefficient symbolic expressions
 * without violating module layer boundaries.
 *
 * @packageDocumentation
 */

/** Exact reduced rational number `n / d` with `d > 0n`. */
interface BigRat {
  readonly n: bigint;
  readonly d: bigint;
}

/** Ascending rational polynomial: `coeffs[k]` is the coefficient of `x^k`. */
type RatPoly = BigRat[];

const R_ZERO: BigRat = { n: 0n, d: 1n };
const R_ONE: BigRat = { n: 1n, d: 1n };

function absBI(a: bigint): bigint {
  return a < 0n ? -a : a;
}

function gcdBI(a: bigint, b: bigint): bigint {
  let x = absBI(a);
  let y = absBI(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function rat(n: bigint, d: bigint = 1n): BigRat {
  if (d === 0n) throw new RangeError('Division by zero in exact rational arithmetic');
  if (n === 0n) return R_ZERO;
  let num = n;
  let den = d;
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcdBI(num, den);
  return { n: num / g, d: den / g };
}

/**
 * Convert a finite JS number to an exact `BigRat` via continued-fraction
 * rationalization (exact for integers, dyadics, and small-denominator rationals
 * like `0.5`, `1/3`, `-0.75`).
 */
function numberToRat(x: number): BigRat {
  if (!Number.isFinite(x)) {
    throw new RangeError(`Expected finite parameter for symbolic polynomial, got ${x}`);
  }
  if (Number.isSafeInteger(x)) return rat(BigInt(x), 1n);
  const sign = x < 0 ? -1n : 1n;
  const ax = Math.abs(x);
  const maxDen = 1_000_000n;
  let p0 = 0n;
  let q0 = 1n;
  let p1 = 1n;
  let q1 = 0n;
  let rem = ax;
  for (let i = 0; i < 40; i++) {
    const a = BigInt(Math.floor(rem));
    const p2 = a * p1 + p0;
    const q2 = a * q1 + q0;
    if (q2 > maxDen) break;
    p0 = p1;
    q0 = q1;
    p1 = p2;
    q1 = q2;
    if (Math.abs(ax - Number(p1) / Number(q1)) <= 1e-12 * Math.max(1, ax)) {
      return rat(sign * p1, q1);
    }
    const frac = rem - Number(a);
    if (frac === 0) break;
    rem = 1 / frac;
  }
  // Fallback: exact decimal scaling to 12 digits
  const scaled = Math.round(ax * 1e12);
  return rat(sign * BigInt(scaled), 1_000_000_000_000n);
}

function rAdd(a: BigRat, b: BigRat): BigRat {
  if (a.n === 0n) return b;
  if (b.n === 0n) return a;
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

function rSub(a: BigRat, b: BigRat): BigRat {
  if (b.n === 0n) return a;
  if (a.n === 0n) return { n: -b.n, d: b.d };
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

function rMul(a: BigRat, b: BigRat): BigRat {
  if (a.n === 0n || b.n === 0n) return R_ZERO;
  return rat(a.n * b.n, a.d * b.d);
}

function rDiv(a: BigRat, b: BigRat): BigRat {
  if (b.n === 0n) throw new RangeError('Division by zero in exact rational arithmetic');
  if (a.n === 0n) return R_ZERO;
  return rat(a.n * b.d, a.d * b.n);
}

function trimRatPoly(p: RatPoly): RatPoly {
  let end = p.length - 1;
  while (end > 0 && p[end].n === 0n) end--;
  return p.slice(0, end + 1);
}

function polyAdd(a: RatPoly, b: RatPoly): RatPoly {
  const len = Math.max(a.length, b.length);
  const out: RatPoly = new Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = rAdd(a[i] ?? R_ZERO, b[i] ?? R_ZERO);
  }
  return trimRatPoly(out);
}

function polySub(a: RatPoly, b: RatPoly): RatPoly {
  const len = Math.max(a.length, b.length);
  const out: RatPoly = new Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = rSub(a[i] ?? R_ZERO, b[i] ?? R_ZERO);
  }
  return trimRatPoly(out);
}

function polyScale(a: RatPoly, c: BigRat): RatPoly {
  if (c.n === 0n) return [R_ZERO];
  return trimRatPoly(a.map((v) => rMul(v, c)));
}

function polyShiftX(a: RatPoly): RatPoly {
  if (a.length === 1 && a[0].n === 0n) return [R_ZERO];
  return [R_ZERO, ...a];
}

function polyDeriv(a: RatPoly, order: number): RatPoly {
  let cur = a;
  for (let k = 0; k < order; k++) {
    if (cur.length <= 1) return [R_ZERO];
    const next: RatPoly = new Array(cur.length - 1);
    for (let i = 1; i < cur.length; i++) {
      next[i - 1] = rMul(cur[i], rat(BigInt(i)));
    }
    cur = trimRatPoly(next);
  }
  return cur;
}

/** Validate a non-negative integer degree for symbolic polynomial generation. */
function assertSymbolicDegree(name: string, n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${name}: degree n must be a non-negative integer, got ${n}`);
  }
  if (n > 200) {
    throw new RangeError(`${name}: symbolic degree ${n} exceeds maximum of 200`);
  }
  return n;
}

/** Format a variable or expression atom, wrapping compound expressions in parentheses. */
function wrapVar(v: string): string {
  const trimmed = v.trim();
  if (trimmed.length === 0) {
    throw new TypeError('Symbolic variable expression must be a non-empty string');
  }
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmed) ? trimmed : `(${trimmed})`;
}

/**
 * Format an exact rational polynomial `coeffs[k] * var^k` in descending power
 * order with clean MathTS/SymPy notation (e.g. `'5*x^3/2 - 3*x/2'`).
 *
 * @param coeffs - Ascending rational coefficients
 * @param varExpr - Variable name or expression string
 * @returns Canonical polynomial expression string
 */
export function formatRatPoly(coeffs: RatPoly, varExpr: string): string {
  const v = wrapVar(varExpr);
  const terms: Array<{ neg: boolean; body: string }> = [];
  for (let k = coeffs.length - 1; k >= 0; k--) {
    const c = coeffs[k];
    if (c.n === 0n) continue;
    const neg = c.n < 0n;
    const absN = neg ? -c.n : c.n;
    const d = c.d;
    const mon = k === 0 ? '' : k === 1 ? v : `${v}^${k}`;
    let body: string;
    if (mon === '') {
      body = d === 1n ? absN.toString() : `${absN.toString()}/${d.toString()}`;
    } else if (absN === 1n) {
      body = d === 1n ? mon : `${mon}/${d.toString()}`;
    } else {
      body = d === 1n ? `${absN.toString()}*${mon}` : `${absN.toString()}*${mon}/${d.toString()}`;
    }
    terms.push({ neg, body });
  }
  if (terms.length === 0) return '0';
  return terms
    .map((t, idx) => {
      if (idx === 0) return t.neg ? `-${t.body}` : t.body;
      return t.neg ? ` - ${t.body}` : ` + ${t.body}`;
    })
    .join('');
}

/** Exact BigInt binomial coefficient `C(n, k)`. */
export function orthopolyBinomialBigInt(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  const kk = Math.min(k, n - k);
  let res = 1n;
  for (let i = 1; i <= kk; i++) {
    res = (res * BigInt(n - kk + i)) / BigInt(i);
  }
  return res;
}

/**
 * Symbolic Chebyshev polynomial of the first kind `T_n(x)`.
 *
 * @param n - Non-negative integer degree
 * @param varExpr - Variable or expression string
 * @returns Expanded symbolic polynomial string
 */
export function chebyshevTSymbolic(n: number, varExpr: string): string {
  const deg = assertSymbolicDegree('chebyshevT', n);
  if (deg === 0) return '1';
  let prev: RatPoly = [R_ONE];
  let curr: RatPoly = [R_ZERO, R_ONE];
  const two = rat(2n);
  for (let k = 2; k <= deg; k++) {
    const next = polySub(polyScale(polyShiftX(curr), two), prev);
    prev = curr;
    curr = next;
  }
  return formatRatPoly(curr, varExpr);
}

/**
 * Symbolic Chebyshev polynomial of the second kind `U_n(x)`.
 *
 * @param n - Non-negative integer degree
 * @param varExpr - Variable or expression string
 * @returns Expanded symbolic polynomial string
 */
export function chebyshevUSymbolic(n: number, varExpr: string): string {
  const deg = assertSymbolicDegree('chebyshevU', n);
  if (deg === 0) return '1';
  let prev: RatPoly = [R_ONE];
  let curr: RatPoly = [R_ZERO, rat(2n)];
  const two = rat(2n);
  for (let k = 2; k <= deg; k++) {
    const next = polySub(polyScale(polyShiftX(curr), two), prev);
    prev = curr;
    curr = next;
  }
  return formatRatPoly(curr, varExpr);
}

/**
 * Symbolic physicist's Hermite polynomial `H_n(x)`.
 *
 * @param n - Non-negative integer degree
 * @param varExpr - Variable or expression string
 * @returns Expanded symbolic polynomial string
 */
export function hermiteHSymbolic(n: number, varExpr: string): string {
  const deg = assertSymbolicDegree('hermiteH', n);
  if (deg === 0) return '1';
  let prev: RatPoly = [R_ONE];
  let curr: RatPoly = [R_ZERO, rat(2n)];
  const two = rat(2n);
  for (let k = 2; k <= deg; k++) {
    const next = polySub(
      polyScale(polyShiftX(curr), two),
      polyScale(prev, rat(BigInt(2 * (k - 1))))
    );
    prev = curr;
    curr = next;
  }
  return formatRatPoly(curr, varExpr);
}

/**
 * Symbolic ordinary (`alpha = 0`) or generalized Laguerre polynomial `L_n^(alpha)(x)`.
 *
 * @param n - Non-negative integer degree
 * @param alpha - Parameter alpha (default 0)
 * @param varExpr - Variable or expression string
 * @returns Expanded symbolic polynomial string
 */
export function laguerreLSymbolic(n: number, alpha: number, varExpr: string): string {
  const deg = assertSymbolicDegree('laguerreL', n);
  const a = numberToRat(alpha);
  if (deg === 0) return '1';
  let prev: RatPoly = [R_ONE];
  let curr: RatPoly = [rAdd(R_ONE, a), rat(-1n)];
  for (let k = 2; k <= deg; k++) {
    const kR = rat(BigInt(k));
    const c0 = rAdd(rat(BigInt(2 * k - 1)), a);
    // k * L_k = (2k - 1 + alpha - x) * L_{k-1} - (k - 1 + alpha) * L_{k-2}
    const term1 = polySub(polyScale(curr, c0), polyShiftX(curr));
    const term2 = polyScale(prev, rAdd(rat(BigInt(k - 1)), a));
    const next = polyScale(polySub(term1, term2), rDiv(R_ONE, kR));
    prev = curr;
    curr = next;
  }
  return formatRatPoly(curr, varExpr);
}

/** Build exact rational Legendre polynomial `P_n(x)`. */
function legendrePolyRat(deg: number): RatPoly {
  if (deg === 0) return [R_ONE];
  let prev: RatPoly = [R_ONE];
  let curr: RatPoly = [R_ZERO, R_ONE];
  for (let k = 2; k <= deg; k++) {
    const invK = rat(1n, BigInt(k));
    const t1 = polyScale(polyShiftX(curr), rat(BigInt(2 * k - 1)));
    const t2 = polyScale(prev, rat(BigInt(k - 1)));
    const next = polyScale(polySub(t1, t2), invK);
    prev = curr;
    curr = next;
  }
  return curr;
}

/**
 * Symbolic Legendre polynomial `P_n(x)`.
 *
 * @param n - Non-negative integer degree
 * @param varExpr - Variable or expression string
 * @returns Expanded symbolic polynomial string
 */
export function legendrePSymbolic(n: number, varExpr: string): string {
  const deg = assertSymbolicDegree('legendreP', n);
  return formatRatPoly(legendrePolyRat(deg), varExpr);
}

/**
 * Symbolic associated Legendre function `P_n^m(x)` with Condon-Shortley phase:
 * `P_n^m(x) = (-1)^m * (1 - x^2)^(m/2) * d^m/dx^m P_n(x)`.
 *
 * @param n - Non-negative integer degree
 * @param m - Integer order (`|m| <= n`; returns `'0'` when `|m| > n`)
 * @param varExpr - Variable or expression string
 * @returns Symbolic expression string
 */
export function legendrePAssociatedSymbolic(n: number, m: number, varExpr: string): string {
  const deg = assertSymbolicDegree('legendreP', n);
  if (!Number.isInteger(m)) {
    throw new RangeError(`legendreP: order m must be an integer, got ${m}`);
  }
  const absM = Math.abs(m);
  if (absM > deg) return '0';
  if (m === 0) return legendrePSymbolic(deg, varExpr);

  let deriv = polyDeriv(legendrePolyRat(deg), absM);
  // Apply Condon-Shortley phase (-1)^absM
  let phase = absM % 2 === 1 ? rat(-1n) : R_ONE;
  if (m < 0) {
    // P_n^{-m}(x) = (-1)^m * (n-m)! / (n+m)! * P_n^m(x)
    let ratio = 1n;
    for (let k = deg - absM + 1; k <= deg + absM; k++) ratio *= BigInt(k);
    const negFactor = rMul(absM % 2 === 1 ? rat(-1n) : R_ONE, rat(1n, ratio));
    phase = rMul(phase, negFactor);
  }
  deriv = polyScale(deriv, phase);

  const v = wrapVar(varExpr);
  if (absM % 2 === 0) {
    // (1 - x^2)^(absM/2) is a polynomial: multiply exactly!
    const half = absM / 2;
    let poly = deriv;
    for (let p = 0; p < half; p++) {
      // poly * (1 - x^2) = poly - x^2 * poly
      const x2p = polyShiftX(polyShiftX(poly));
      poly = polySub(poly, x2p);
    }
    return formatRatPoly(poly, varExpr);
  }

  // Odd absM: factor is (1 - x^2)^((absM - 1)/2) * sqrt(1 - x^2)
  const extraPow = (absM - 1) / 2;
  let poly = deriv;
  for (let p = 0; p < extraPow; p++) {
    const x2p = polyShiftX(polyShiftX(poly));
    poly = polySub(poly, x2p);
  }
  const polyText = formatRatPoly(poly, varExpr);
  const rad = `sqrt(1 - ${v}^2)`;
  if (polyText === '1') return rad;
  if (polyText === '-1') return `-${rad}`;
  const isSingleTerm = !polyText.slice(1).includes(' + ') && !polyText.slice(1).includes(' - ');
  return isSingleTerm ? `${polyText}*${rad}` : `(${polyText})*${rad}`;
}

/**
 * Symbolic Gegenbauer (ultraspherical) polynomial `C_n^(alpha)(x)`.
 *
 * @param n - Non-negative integer degree
 * @param alpha - Parameter alpha
 * @param varExpr - Variable or expression string
 * @returns Expanded symbolic polynomial string
 */
export function gegenbauerCSymbolic(n: number, alpha: number, varExpr: string): string {
  const deg = assertSymbolicDegree('gegenbauerC', n);
  const a = numberToRat(alpha);
  if (deg === 0) return '1';
  let prev: RatPoly = [R_ONE];
  let curr: RatPoly = [R_ZERO, rMul(rat(2n), a)];
  for (let k = 2; k <= deg; k++) {
    const invK = rat(1n, BigInt(k));
    const c1 = rMul(rat(2n), rAdd(rat(BigInt(k - 1)), a));
    const c2 = rAdd(rat(BigInt(k - 2)), rMul(rat(2n), a));
    const next = polyScale(polySub(polyScale(polyShiftX(curr), c1), polyScale(prev, c2)), invK);
    prev = curr;
    curr = next;
  }
  return formatRatPoly(curr, varExpr);
}

/**
 * Symbolic Jacobi polynomial `P_n^(alpha, beta)(x)`.
 *
 * @param n - Non-negative integer degree
 * @param alpha - Parameter alpha
 * @param beta - Parameter beta
 * @param varExpr - Variable or expression string
 * @returns Expanded symbolic polynomial string
 */
export function jacobiPSymbolic(n: number, alpha: number, beta: number, varExpr: string): string {
  const deg = assertSymbolicDegree('jacobiP', n);
  const a = numberToRat(alpha);
  const b = numberToRat(beta);
  if (deg === 0) return '1';
  const apb = rAdd(a, b);
  // P_1 = (alpha - beta)/2 + (alpha + beta + 2)/2 * x
  let prev: RatPoly = [R_ONE];
  let curr: RatPoly = [rDiv(rSub(a, b), rat(2n)), rDiv(rAdd(apb, rat(2n)), rat(2n))];
  for (let k = 2; k <= deg; k++) {
    const kR = rat(BigInt(k));
    const twoK = rat(BigInt(2 * k));
    const kApB = rAdd(kR, apb);
    const twoKApB = rAdd(twoK, apb);
    const twoKApBm1 = rSub(twoKApB, R_ONE);
    const twoKApBm2 = rSub(twoKApB, rat(2n));
    const a1 = rMul(rMul(twoK, kApB), twoKApBm2);
    const a2x = rMul(rMul(twoKApBm1, twoKApB), twoKApBm2);
    const a2c = rMul(twoKApBm1, rSub(rMul(a, a), rMul(b, b)));
    const a3 = rMul(
      rMul(rat(2n), rMul(rAdd(rat(BigInt(k - 1)), a), rAdd(rat(BigInt(k - 1)), b))),
      twoKApB
    );
    const termX = polyScale(polyShiftX(curr), a2x);
    const termC = polyScale(curr, a2c);
    const next = polyScale(polySub(polyAdd(termX, termC), polyScale(prev, a3)), rDiv(R_ONE, a1));
    prev = curr;
    curr = next;
  }
  return formatRatPoly(curr, varExpr);
}

/**
 * Symbolic Bernstein basis polynomial `B_{k,n}(x) = C(n, k) * x^k * (1 - x)^(n - k)`.
 *
 * @param n - Non-negative integer degree
 * @param k - Integer basis index (`0 <= k <= n`)
 * @param varExpr - Variable or expression string
 * @returns Canonical symbolic Bernstein basis expression string
 */
export function bernsteinBasisSymbolic(n: number, k: number, varExpr: string): string {
  const deg = assertSymbolicDegree('bernstein', n);
  if (!Number.isInteger(k)) {
    throw new RangeError(`bernstein: index k must be an integer, got ${k}`);
  }
  if (k < 0 || k > deg) return '0';
  const v = wrapVar(varExpr);
  const coeff = orthopolyBinomialBigInt(deg, k);
  const parts: string[] = [];
  if (coeff !== 1n || (k === 0 && deg === 0)) parts.push(coeff.toString());
  if (k === 1) parts.push(v);
  else if (k > 1) parts.push(`${v}^${k}`);
  const rem = deg - k;
  if (rem === 1) parts.push(parts.length > 0 ? `(1 - ${v})` : `1 - ${v}`);
  else if (rem > 1) parts.push(`(1 - ${v})^${rem}`);
  return parts.join('*') || '1';
}
