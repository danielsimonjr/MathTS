import { BigNumber } from '@danielsimonjr/mathts-core';

// The literal patterns of decimal.js 10.6: `parseDecimal` reads an unsigned decimal literal, and
// `parseOther` reads the radix literals.
const decimalLiteral = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;
const radixLiteral =
  /^(?:0b([01]+(\.[01]*)?|\.[01]+)|0o([0-7]+(\.[0-7]*)?|\.[0-7]+)|0x([0-9a-f]+(\.[0-9a-f]*)?|\.[0-9a-f]+))(p[+-]?\d+)?$/i;
const radixZero = /^0[box][0.]*(?:p[+-]?\d+)?$/i;

/** Decimal.js stores digits in base-1e7 words. */
const LOG_BASE = 7;
const SAFE_BIGINT = 9007199254740992n;
const POW10_CACHE_LIMIT = 1400;

type DecimalInput = ConstructorParameters<typeof BigNumber>[0];

interface DecimalRoundingConfig {
  readonly precision: number;
  readonly rounding: number;
  readonly minE: number;
  readonly maxE: number;
}

interface DecimalSumConstructor extends DecimalRoundingConfig {
  new (value: DecimalInput): BigNumber;
}

type Sign = 1 | -1;

/** `sign * n * 10^x`, where `n > 0` has `d` digits and no trailing zero. */
interface Finite {
  readonly k: 3;
  readonly s: Sign;
  readonly n: bigint;
  readonly x: number;
  readonly d: number;
}

/** 0 = NaN, 1 = Infinity, 2 = zero, 3 = finite. */
type Term =
  | { readonly k: 0 }
  | { readonly k: 1; readonly s: Sign }
  | { readonly k: 2; readonly s: Sign }
  | Finite;

const NAN: Term = { k: 0 };

const pow10Cache: bigint[] = [];
function pow10(k: number): bigint {
  if (k <= POW10_CACHE_LIMIT) return (pow10Cache[k] ??= 10n ** BigInt(k));
  return 10n ** BigInt(k);
}

/** Decimal digits of a positive bigint. */
function decimalDigits(n: bigint): number {
  return n < SAFE_BIGINT ? String(Number(n)).length : n.toString().length;
}

/** A finite term from a positive coefficient that may end in zeros. */
function finite(s: Sign, n: bigint, x: number, d: number): Finite {
  while (n % 10n === 0n) {
    n /= 10n;
    x++;
    d--;
  }
  return { k: 3, s, n, x, d };
}

function parseUnsignedDecimal(str: string, s: Sign): Term {
  let e = str.indexOf('.');
  if (e > -1) str = str.replace('.', '');
  const i = str.search(/e/i);
  if (i > 0) {
    if (e < 0) e = i;
    e += +str.slice(i + 1);
    str = str.substring(0, i);
  } else if (e < 0) {
    e = str.length;
  }
  let lead = 0;
  while (str.charCodeAt(lead) === 48) lead++;
  let end = str.length;
  while (end > lead && str.charCodeAt(end - 1) === 48) end--;
  if (end === lead) return { k: 2, s };
  const order = e - lead - 1;
  if (!Number.isFinite(order)) return { k: order > 0 ? 1 : 2, s };
  const d = end - lead;
  return { k: 3, s, n: BigInt(str.slice(lead, end)), x: order - d + 1, d };
}

const DEFAULT_CFG: DecimalRoundingConfig = { precision: 20, rounding: 4, minE: -9e15, maxE: 9e15 };

function parseRadix(str: string, s: Sign, Ctor: DecimalSumConstructor): Term {
  const c1 = str.charCodeAt(1) | 32;
  const body = str.slice(2);
  const pi = body.search(/p/i);
  const man = pi > -1 ? body.slice(0, pi) : body;
  const p = pi > -1 ? Number(body.slice(pi + 1)) : 0;
  const dot = man.indexOf('.');
  const fb = (dot > -1 ? man.length - dot - 1 : 0) * (c1 === 98 ? 1 : c1 === 111 ? 3 : 4);
  const m = BigInt(str.slice(0, 2) + man.replace('.', ''));
  if (m === 0n) return { k: 2, s };
  let n = fb > 0 ? m * 5n ** BigInt(fb) : m;
  let x = -fb;
  if (p !== 0) {
    const small = Math.abs(p) < 54;
    let sc: Term;
    if (small) {
      sc = parseUnsignedDecimal(String(Math.pow(2, p)), 1);
    } else if (!(Math.abs(p) <= 29897352853986264)) {
      return { k: p > 0 ? 1 : 2, s };
    } else {
      const mul = (a: [bigint, bigint], b: [bigint, bigint]): [bigint, bigint] => {
        const mn = a[0] * b[0];
        const d = decimalDigits(mn) - 50;
        const mx = a[1] + b[1];
        return d > 0 ? [mn / pow10(d), mx + BigInt(d)] : [mn, mx];
      };
      let r: [bigint, bigint] = [1n, p > 0 ? 0n : BigInt(p)];
      let b: [bigint, bigint] = [p > 0 ? 2n : 5n, 0n];
      for (let e = BigInt(Math.abs(p)); e > 0n; e >>= 1n) {
        if (e & 1n) r = mul(r, b);
        if (e > 1n) b = mul(b, b);
      }
      sc = roundAndBound(finite(1, r[0], Number(r[1]), decimalDigits(r[0])), DEFAULT_CFG);
    }
    if (sc.k !== 3) return sc.k === 0 ? NAN : { k: sc.k, s };
    n *= sc.n;
    x += sc.x;
    if (!small) return roundAndBound(finite(s, n, x, decimalDigits(n)), Ctor);
  }
  return finite(s, n, x, decimalDigits(n));
}

function fromWords(words: readonly number[] | null, e: number, rawSign: number): Term {
  if (words === null) return Number.isNaN(rawSign) ? NAN : { k: 1, s: rawSign < 0 ? -1 : 1 };
  const s: Sign = rawSign < 0 ? -1 : 1;
  if (words.length === 1 && words[0] === 0) return { k: 2, s };
  const text = words
    .map((w, i) => (i === 0 ? String(w) : String(w).padStart(LOG_BASE, '0')))
    .join('');
  return finite(
    s,
    BigInt(text),
    LOG_BASE * (Math.floor(e / LOG_BASE) - words.length + 1),
    text.length
  );
}

function fromBigNumber(v: BigNumber): Term {
  if (v.isNaN()) return NAN;
  const s: Sign = v.isNegative() ? -1 : 1;
  if (!v.isFinite()) return { k: 1, s };
  return v.isZero() ? { k: 2, s } : fromWords(v.coefficientWords(LOG_BASE) as number[], v.e, s);
}

function isForeignDecimal(
  v: unknown
): v is { readonly d: readonly number[] | null; readonly e: number; readonly s: number } {
  return (
    typeof v === 'object' &&
    v !== null &&
    'd' in v &&
    'e' in v &&
    's' in v &&
    (v.d === null || Array.isArray(v.d)) &&
    typeof v.e === 'number' &&
    typeof v.s === 'number'
  );
}

function applyBounds(t: Term, cfg: DecimalRoundingConfig): Term {
  if (t.k !== 3) return t;
  const o = t.x + t.d - 1;
  return o > cfg.maxE ? { k: 1, s: t.s } : o < cfg.minE ? { k: 2, s: t.s } : t;
}

function parseTerm(
  Ctor: DecimalSumConstructor,
  input: DecimalInput,
  bounded: boolean,
  st: { flipped: boolean }
): Term {
  st.flipped = false;
  const b = (t: Term): Term => (bounded ? applyBounds(t, Ctor) : t);
  if (typeof input === 'number') {
    if (input === 0) return { k: 2, s: 1 / input < 0 ? -1 : 1 };
    if (Number.isNaN(input)) return NAN;
    const s: Sign = input < 0 ? -1 : 1;
    return Number.isFinite(input)
      ? b(parseUnsignedDecimal(String(Math.abs(input)), s))
      : { k: 1, s };
  }
  if (typeof input === 'bigint') {
    return input === 0n
      ? { k: 2, s: 1 }
      : b(parseUnsignedDecimal((input < 0n ? -input : input).toString(), input < 0n ? -1 : 1));
  }
  if (typeof input === 'string') {
    let str = input;
    let s: Sign = 1;
    const c = str.charCodeAt(0);
    if (c === 45 || c === 43) {
      str = str.slice(1);
      if (c === 45) s = -1;
    }
    if (decimalLiteral.test(str)) return b(parseUnsignedDecimal(str, s));
    if (radixLiteral.test(str)) {
      if (radixZero.test(str)) {
        st.flipped = str.indexOf('.') > -1;
        return { k: 2, s };
      }
      st.flipped = true;
      return parseRadix(str, s, Ctor);
    }
    new Ctor(input);
    if (str.indexOf('_') > -1) {
      str = str.replace(/(\d)_(?=\d)/g, '$1');
      if (decimalLiteral.test(str)) return b(parseUnsignedDecimal(str, s));
    }
    return str === 'Infinity' ? { k: 1, s } : NAN;
  }
  if (input instanceof BigNumber) return b(fromBigNumber(input));
  const raw: unknown = input;
  return isForeignDecimal(raw) ? b(fromWords(raw.d, raw.e, raw.s)) : fromBigNumber(new Ctor(input));
}

function addFinite(a: Finite, b: Finite, pw: number, rm: number): Term {
  const wA = Math.floor((a.x + a.d - 1) / LOG_BASE);
  const wB = Math.floor((b.x + b.d - 1) / LOG_BASE);
  const gap = Math.abs(wA - wB);
  if (gap > pw + 1) {
    const bigA = wA > wB;
    const big = bigA ? a : b;
    const small = bigA ? b : a;
    const bw = bigA ? wA : wB;
    const lim = Math.max(pw, bw - Math.floor(big.x / LOG_BASE) + 1) + (a.s === b.s ? 1 : 2);
    if (gap > lim) {
      const sh = small.x - LOG_BASE * (bigA ? wB : wA);
      const lead = sh >= 0 ? small.n * pow10(sh) : small.n / pow10(-sh);
      const tr = finite(small.s, lead, LOG_BASE * (bw - lim), decimalDigits(lead));
      return bigA ? exactSum(a, tr, rm) : exactSum(tr, b, rm);
    }
  }
  return exactSum(a, b, rm);
}

function exactSum(a: Finite, b: Finite, rm: number): Term {
  const x = Math.min(a.x, b.x);
  const d = Math.max(a.d + a.x - x, b.d + b.x - x);
  const an = a.x === x ? a.n : a.n * pow10(a.x - x);
  const bn = b.x === x ? b.n : b.n * pow10(b.x - x);
  if (a.s === b.s) {
    const n = an + bn;
    return finite(a.s, n, x, n >= pow10(d) ? d + 1 : d);
  }
  const diff = an - bn;
  if (diff === 0n) return { k: 2, s: rm === 3 ? -1 : 1 };
  const n = diff < 0n ? -diff : diff;
  return finite(diff < 0n ? b.s : a.s, n, x, n >= pow10(d - 1) ? d : decimalDigits(n));
}

function step(x: Term, y: Term, pw: number, rm: number): Term {
  if (x.k === 0 || y.k === 0) return NAN;
  if (x.k === 1) return y.k === 1 && x.s !== y.s ? NAN : x;
  if (y.k === 1) return y;
  if (y.k === 2) return x.k !== 2 || x.s === y.s ? x : { k: 2, s: rm === 3 ? -1 : 1 };
  return x.k === 2 ? y : addFinite(x, y, pw, rm);
}

function roundAndBound(v: Finite, cfg: DecimalRoundingConfig): Term {
  const { precision: pr, rounding: rm } = cfg;
  const { s } = v;
  let { n, x, d } = v;
  if (d > pr) {
    const drop = d - pr;
    const p = pow10(drop);
    const q = n / p;
    const r = n - q * p;
    const half = p / 2n;
    const up =
      rm < 4
        ? rm === 0 || rm === (s < 0 ? 3 : 2)
        : r > half ||
          (r === half && (rm === 4 || (rm === 6 && (q & 1n) === 1n) || rm === (s < 0 ? 8 : 7)));
    n = up ? q + 1n : q;
    x += drop;
    d = up && n === pow10(pr) ? pr + 1 : pr;
  }
  return applyBounds(finite(s, n, x, d), cfg);
}

function finalise(v: Term, Ctor: DecimalSumConstructor): string | number {
  const r = v.k === 3 ? roundAndBound(v, Ctor) : v;
  if (r.k === 0) return 'NaN';
  if (r.k === 1) return r.s < 0 ? '-Infinity' : 'Infinity';
  if (r.k === 2) return r.s < 0 ? -0 : 0;
  return (r.s < 0 ? '-' : '') + r.n.toString() + 'e' + r.x;
}

/**
 * `Decimal.sum` of decimal.js 10.6 at a constructor's precision, rounding and exponent bounds,
 * computed natively with exact bigint coefficients.
 */
export function sumDecimal(
  Constructor: DecimalSumConstructor,
  inputs: readonly DecimalInput[],
  _reference?: unknown
): BigNumber | string | number {
  const pw = Math.ceil(Constructor.precision / LOG_BASE);
  const rm = Constructor.rounding;
  const st = { flipped: false };
  let total = parseTerm(Constructor, inputs[0], true, st);
  let external = false;
  for (let i = 1; i < inputs.length && total.k !== 0; i++) {
    let term = parseTerm(Constructor, inputs[i], external, st);
    if (st.flipped) {
      external = true;
      if ((total.k === 3 || total.k === 2) && term.k === 3 && total.s !== term.s) {
        term = applyBounds(term, Constructor);
      }
    }
    total = step(total, term, pw, rm);
    if (external && total.k === 3) total = roundAndBound(total, Constructor);
  }
  return finalise(total, Constructor);
}
