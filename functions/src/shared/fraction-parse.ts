/**
 * Self-contained parser for fraction notation (decimals, repeating decimals,
 * ratios, mixed numbers, and Farey-sequence float approximation) replacing
 * the `fraction.js` runtime dependency in `@danielsimonjr/mathts-functions`.
 */

const ZERO = 0n;
const ONE = 1n;
const TEN = 10n;
const FAREY_MAX_DENOM = 10_000_000;

/** Reduced rational parts produced by {@link parseFractionInput}. */
export interface ParsedFraction {
  /** Sign: `1n` for non-negative values, `-1n` for negative values. */
  readonly s: bigint;
  /** Non-negative reduced numerator magnitude. */
  readonly n: bigint;
  /** Positive reduced denominator. */
  readonly d: bigint;
  /** Floating-point ratio `Number(s * n) / Number(d)`. */
  valueOf(): number;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < ZERO ? -a : a;
  let y = b < ZERO ? -b : b;
  if (x === ZERO) return y;
  if (y === ZERO) return x;
  while (true) {
    x %= y;
    if (x === ZERO) return y;
    y %= x;
    if (y === ZERO) return x;
  }
}

function parseDigits(token: string | undefined, sign: bigint): bigint {
  if (token === undefined) {
    throw new Error('Invalid argument');
  }
  try {
    return BigInt(token) * sign;
  } catch {
    throw new Error('Invalid argument');
  }
}

function parseNumberFraction(raw: number): { s: bigint; n: bigint; d: bigint } {
  if (Number.isNaN(raw)) {
    throw new Error('Invalid argument');
  }
  let s = ONE;
  let value = raw;
  if (value < 0) {
    s = -ONE;
    value = -value;
  }

  let n = ZERO;
  let d = ONE;

  if (value % 1 === 0) {
    n = BigInt(value);
  } else {
    let z = 1;
    let a = 0;
    let b = 1;
    let c = 1;
    let dd = 1;

    if (value >= 1) {
      z = 10 ** Math.floor(1 + Math.log10(value));
      value /= z;
    }

    // Farey sequence search with denominator ceiling 10_000_000
    let num = 0;
    let den = 1;
    while (b <= FAREY_MAX_DENOM && dd <= FAREY_MAX_DENOM) {
      const m = (a + c) / (b + dd);
      if (value === m) {
        if (b + dd <= FAREY_MAX_DENOM) {
          num = a + c;
          den = b + dd;
        } else if (dd > b) {
          num = c;
          den = dd;
        } else {
          num = a;
          den = b;
        }
        break;
      }
      if (value > m) {
        a += c;
        b += dd;
      } else {
        c += a;
        dd += b;
      }
      if (b > FAREY_MAX_DENOM) {
        num = c;
        den = dd;
      } else {
        num = a;
        den = b;
      }
    }

    n = BigInt(num) * BigInt(z);
    d = BigInt(den);
  }

  return { s, n, d };
}

function parseStringFraction(raw: string): { s: bigint; n: bigint; d: bigint } {
  let ndx = 0;
  let s = ONE;
  let v = ZERO;
  let w = ZERO;
  let x = ZERO;
  let y = ONE;
  let z = ONE;

  const match = raw.replace(/_/g, '').match(/\d+|./g);
  if (match === null) {
    throw new Error('Invalid argument');
  }

  if (match[ndx] === '-') {
    s = -ONE;
    ndx++;
  } else if (match[ndx] === '+') {
    ndx++;
  }

  if (match.length === ndx + 1) {
    w = parseDigits(match[ndx++], s);
  } else if (match[ndx + 1] === '.' || match[ndx] === '.') {
    if (match[ndx] !== '.') {
      v = parseDigits(match[ndx++], s);
    }
    ndx++;

    if (
      ndx + 1 === match.length ||
      (match[ndx + 1] === '(' && match[ndx + 3] === ')') ||
      (match[ndx + 1] === "'" && match[ndx + 3] === "'")
    ) {
      const fracToken = match[ndx];
      w = parseDigits(fracToken, s);
      y = TEN ** BigInt(fracToken !== undefined ? fracToken.length : 0);
      ndx++;
    }

    if (
      (match[ndx] === '(' && match[ndx + 2] === ')') ||
      (match[ndx] === "'" && match[ndx + 2] === "'")
    ) {
      const repToken = match[ndx + 1];
      x = parseDigits(repToken, s);
      z = TEN ** BigInt(repToken !== undefined ? repToken.length : 0) - ONE;
      ndx += 3;
    }
  } else if (match[ndx + 1] === '/' || match[ndx + 1] === ':') {
    w = parseDigits(match[ndx], s);
    y = parseDigits(match[ndx + 2], ONE);
    ndx += 3;
  } else if (match[ndx + 3] === '/' && match[ndx + 1] === ' ') {
    v = parseDigits(match[ndx], s);
    w = parseDigits(match[ndx + 2], s);
    y = parseDigits(match[ndx + 4], ONE);
    ndx += 5;
  }

  if (match.length > ndx) {
    throw new Error('Invalid argument');
  }

  const d = y * z;
  const n = x + d * v + z * w;
  return { s: n < ZERO ? -ONE : ONE, n: n < ZERO ? -n : n, d: d < ZERO ? -d : d };
}

/**
 * Parse a finite number or fraction string (integers, decimals, repeating
 * decimals like `"0.(3)"` / `"0.'3'"`, `"a/b"`, `"a:b"`, and mixed numbers
 * `"w a/b"`) into reduced rational parts `{ s, n, d }`.
 */
export function parseFractionInput(value: number | string): ParsedFraction {
  const raw = typeof value === 'number' ? parseNumberFraction(value) : parseStringFraction(value);
  if (raw.d === ZERO) {
    throw new Error('Division by Zero');
  }
  const absN = raw.n < ZERO ? -raw.n : raw.n;
  const absD = raw.d < ZERO ? -raw.d : raw.d;
  const g = gcdBigInt(absD, absN);
  const s = raw.s < ZERO ? -ONE : ONE;
  const n = absN / g;
  const d = absD / g;
  return {
    s,
    n,
    d,
    valueOf(): number {
      return Number(s * n) / Number(d);
    },
  };
}
