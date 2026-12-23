/**
 * Symbolic expression rewriting in terms of a target function family
 * (MATLAB `rewrite(expr, target)`).
 *
 * @module @danielsimonjr/mathts-functions/typed/algebra/rewrite
 */

import {
  rewriteCalls,
  hasTopLevelComma,
  isParenthesised,
} from '../expression-adapters/call-rewrite.js';
import { namedRewriteTargets, rewriteNamedFunctions } from './rewrite-named-functions.js';
import { expToTrig } from './trig-identities.js';

/** Supported target forms for {@link rewrite}. */
export type RewriteTarget =
  | 'exp'
  | 'sincos'
  | 'sin'
  | 'cos'
  | 'tan'
  | 'cot'
  | 'log'
  | 'ln'
  | 'sqrt'
  | 'sinh'
  | 'cosh'
  | 'tanh'
  | 'sinhcosh'
  | 'asin'
  | 'acos'
  | 'atan'
  | 'asinh'
  | 'atanh'
  | 'gamma'
  | 'factorial'
  | 'sign'
  | 'abs'
  | 'heaviside'
  | 'erf';

const VALID_TARGETS = /* @__PURE__ */ new Set<string>([
  'exp',
  'sincos',
  'sin',
  'cos',
  'tan',
  'cot',
  'log',
  'ln',
  'sqrt',
  'sinh',
  'cosh',
  'tanh',
  'sinhcosh',
  'asin',
  'acos',
  'atan',
  ...namedRewriteTargets,
]);

function group(arg: string): string {
  const trimmed = arg.trim();
  return /^[A-Za-z0-9_.]+$/.test(trimmed) || isParenthesised(trimmed) ? trimmed : `(${trimmed})`;
}

function applyUnaryRewriteMap(
  expr: string,
  rules: Readonly<Record<string, (w: string) => string>>
): string {
  const names = Object.keys(rules);
  const recurse = (text: string): string =>
    rewriteCalls(text, names, (name, raw, groupEnd) => {
      if (raw.trim() === '' || hasTopLevelComma(raw, groupEnd)) return undefined;
      const inner = recurse(raw).trim();
      return rules[name]!(group(inner));
    });
  return recurse(expr);
}

/** Rewrite half-integer powers and `hypot(a, b)` in terms of `sqrt`. */
function rewriteToSqrt(expr: string): string {
  // Rewrite hypot(a, b) -> sqrt((a)^2 + (b)^2)
  let out = rewriteCalls(expr, ['hypot'], (_name, raw) => {
    // Split on top-level comma
    let depth = 0;
    let commaIdx = -1;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth--;
      else if (ch === ',' && depth === 0) {
        if (commaIdx !== -1) return undefined;
        commaIdx = i;
      }
    }
    if (commaIdx === -1) return undefined;
    const a = rewriteToSqrt(raw.slice(0, commaIdx).trim());
    const b = rewriteToSqrt(raw.slice(commaIdx + 1).trim());
    return `sqrt(${group(a)}^2 + ${group(b)}^2)`;
  });

  // Rewrite `base^(1/2)`, `base^(0.5)`, `base^(-1/2)`, `base^(-0.5)`, `base^(n/2)` for odd n
  out = rewriteHalfPowers(out, 'ratio');
  out = rewriteHalfPowers(out, 'decimal');
  return out;
}

function isRewriteSpace(ch: string): boolean {
  return /\s/.test(ch);
}

function isIdentStart(text: string, i: number): boolean {
  const c = text.charCodeAt(i);
  return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
}

function isIdentPart(text: string, i: number): boolean {
  const c = text.charCodeAt(i);
  return isIdentStart(text, i) || (c >= 48 && c <= 57);
}

function isDigitChar(text: string, i: number): boolean {
  const c = text.charCodeAt(i);
  return c >= 48 && c <= 57;
}

/**
 * Base ending at `end`, read no further back than `from`: a parenthesized group, a name, a call,
 * or a decimal number. A digit belongs to a name when a letter or `_` stands before it in the same
 * run (`x2`), and to a coefficient when it leads the run (`2x`).
 */
function readRewriteBase(
  text: string,
  end: number,
  from: number
): { start: number; base: string } | null {
  if (end <= from) return null;
  const baseAt = (start: number) => ({ start, base: text.slice(start, end) });
  if (text[end - 1] === ')') {
    let open = end - 2;
    while (open >= from && text[open] !== '(' && text[open] !== ')') open--;
    if (open < from || text[open] !== '(') return null;
    const name = nameStartBefore(text, open, from);
    if (name >= 0) return baseAt(name);
    return end - open > 2 ? baseAt(open) : null;
  }
  const name = nameStartBefore(text, end, from);
  if (name >= 0) return baseAt(name);
  // No name ends here, so a run is all digits: `\d+(?:\.\d+)?`.
  const digits = digitRunStart(text, end, from);
  if (digits === end) return null;
  if (digits > from && text[digits - 1] === '.') {
    const whole = digitRunStart(text, digits - 1, from);
    if (whole < digits - 1) return baseAt(whole);
  }
  return baseAt(digits);
}

/** Start of the name `[A-Za-z_]\w*` that ends at `end`, or `-1`. Leading digits of the run are skipped. */
function nameStartBefore(text: string, end: number, from: number): number {
  let start = -1;
  for (let i = end - 1; i >= from && isIdentPart(text, i); i--) {
    if (isIdentStart(text, i)) start = i;
  }
  return start;
}

/** Start of the run of digits that ends at `end`; `end` when there is none. */
function digitRunStart(text: string, end: number, from: number): number {
  let i = end;
  while (i > from && isDigitChar(text, i - 1)) i--;
  return i;
}

function skipRewriteSpace(text: string, i: number): number {
  while (i < text.length && isRewriteSpace(text[i]!)) i++;
  return i;
}

/** Read a parenthesized half-power exponent such as `(1/2)` starting at `i`. */
function readRatioHalf(text: string, i: number): { next: number; num: string } | null {
  let p = skipRewriteSpace(text, i);
  if (text[p] !== '(') return null;
  p = skipRewriteSpace(text, p + 1);
  let sign = '';
  if (text[p] === '+' || text[p] === '-') {
    sign = text[p]!;
    p++;
  }
  const digits = p;
  while (p < text.length && isDigitChar(text, p)) p++;
  if (p === digits) return null;
  const num = sign + text.slice(digits, p);
  p = skipRewriteSpace(text, p);
  if (text[p] !== '/') return null;
  p = skipRewriteSpace(text, p + 1);
  if (text[p] !== '2') return null;
  p = skipRewriteSpace(text, p + 1);
  if (text[p] !== ')') return null;
  return { next: p + 1, num };
}

/** Read a decimal half exponent such as `0.5` or `(0.5)` starting at `i`. */
function readDecimalHalf(text: string, i: number): { next: number; exp: string } | null {
  let p = skipRewriteSpace(text, i);
  if (text[p] === '(') p = skipRewriteSpace(text, p + 1);
  const expStart = p;
  if (text[p] === '+' || text[p] === '-') p++;
  if (text[p] === '0') p++;
  if (text[p] !== '.' || text[p + 1] !== '5') return null;
  p += 2;
  const exp = text.slice(expStart, p);
  p = skipRewriteSpace(text, p);
  if (text[p] === ')') p++;
  return { next: p, exp };
}

function rewriteHalfPowers(text: string, kind: 'ratio' | 'decimal'): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const caret = text.indexOf('^', i);
    if (caret < 0) {
      out += text.slice(i);
      break;
    }
    let baseEnd = caret;
    while (baseEnd > i && isRewriteSpace(text[baseEnd - 1]!)) baseEnd--;
    const base = readRewriteBase(text, baseEnd, i);
    const exp =
      base === null
        ? null
        : kind === 'ratio'
          ? readRatioHalf(text, caret + 1)
          : readDecimalHalf(text, caret + 1);
    if (base === null || exp === null) {
      out += text.slice(i, caret + 1);
      i = caret + 1;
      continue;
    }
    out += text.slice(i, base.start);
    if (kind === 'ratio') {
      const n = Number((exp as { num: string }).num);
      if (n === 1) out += `sqrt(${base.base})`;
      else if (n === -1) out += `(1/sqrt(${base.base}))`;
      else if (n > 0) out += `(sqrt(${base.base})^${n})`;
      else out += `(1/(sqrt(${base.base})^${-n}))`;
    } else {
      const expStr = (exp as { exp: string }).exp;
      out += expStr.startsWith('-') ? `(1/sqrt(${base.base}))` : `sqrt(${base.base})`;
    }
    i = exp.next;
  }
  return out;
}

const EXP_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  sin: (w) => `((exp(i*${w}) - exp(-i*${w}))/(2*i))`,
  cos: (w) => `((exp(i*${w}) + exp(-i*${w}))/2)`,
  tan: (w) => `((exp(i*${w}) - exp(-i*${w}))/(i*(exp(i*${w}) + exp(-i*${w}))))`,
  cot: (w) => `((i*(exp(i*${w}) + exp(-i*${w})))/(exp(i*${w}) - exp(-i*${w})))`,
  sec: (w) => `(2/(exp(i*${w}) + exp(-i*${w})))`,
  csc: (w) => `((2*i)/(exp(i*${w}) - exp(-i*${w})))`,
  sinh: (w) => `((exp(${w}) - exp(-${w}))/2)`,
  cosh: (w) => `((exp(${w}) + exp(-${w}))/2)`,
  tanh: (w) => `((exp(${w}) - exp(-${w}))/(exp(${w}) + exp(-${w})))`,
  coth: (w) => `((exp(${w}) + exp(-${w}))/(exp(${w}) - exp(-${w})))`,
  sech: (w) => `(2/(exp(${w}) + exp(-${w})))`,
  csch: (w) => `(2/(exp(${w}) - exp(-${w})))`,
});

const SINCOS_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  tan: (w) => `(sin(${w})/cos(${w}))`,
  cot: (w) => `(cos(${w})/sin(${w}))`,
  sec: (w) => `(1/cos(${w}))`,
  csc: (w) => `(1/sin(${w}))`,
});

const SIN_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  cos: (w) => `sin(${w} + pi/2)`,
  tan: (w) => `(sin(${w})/sin(${w} + pi/2))`,
  cot: (w) => `(sin(${w} + pi/2)/sin(${w}))`,
  sec: (w) => `(1/sin(${w} + pi/2))`,
  csc: (w) => `(1/sin(${w}))`,
});

const COS_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  sin: (w) => `cos(${w} - pi/2)`,
  tan: (w) => `(cos(${w} - pi/2)/cos(${w}))`,
  cot: (w) => `(cos(${w})/cos(${w} - pi/2))`,
  sec: (w) => `(1/cos(${w}))`,
  csc: (w) => `(1/cos(${w} - pi/2))`,
});

const TAN_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  sin: (w) => `((2*tan(${w}/2))/(1 + tan(${w}/2)^2))`,
  cos: (w) => `((1 - tan(${w}/2)^2)/(1 + tan(${w}/2)^2))`,
  cot: (w) => `(1/tan(${w}))`,
  sec: (w) => `((1 + tan(${w}/2)^2)/(1 - tan(${w}/2)^2))`,
  csc: (w) => `((1 + tan(${w}/2)^2)/(2*tan(${w}/2)))`,
});

const COT_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  tan: (w) => `(1/cot(${w}))`,
  sin: (w) => `((2*cot(${w}/2))/(1 + cot(${w}/2)^2))`,
  cos: (w) => `((cot(${w}/2)^2 - 1)/(cot(${w}/2)^2 + 1))`,
  sec: (w) => `((cot(${w}/2)^2 + 1)/(cot(${w}/2)^2 - 1))`,
  csc: (w) => `((cot(${w}/2)^2 + 1)/(2*cot(${w}/2)))`,
});

const LOG_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  asinh: (w) => `log(${w} + sqrt(${w}^2 + 1))`,
  acosh: (w) => `log(${w} + sqrt(${w} - 1)*sqrt(${w} + 1))`,
  atanh: (w) => `((1/2)*log((1 + ${w})/(1 - ${w})))`,
  asin: (w) => `(-i*log(i*${w} + sqrt(1 - ${w}^2)))`,
  acos: (w) => `(-i*log(${w} + i*sqrt(1 - ${w}^2)))`,
  atan: (w) => `((i/2)*log((1 - i*${w})/(1 + i*${w})))`,
  log10: (w) => `(log(${w})/log(10))`,
  log2: (w) => `(log(${w})/log(2))`,
});

const SINHCOSH_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  exp: (w) => `(cosh(${w}) + sinh(${w}))`,
  tanh: (w) => `(sinh(${w})/cosh(${w}))`,
  coth: (w) => `(cosh(${w})/sinh(${w}))`,
  sech: (w) => `(1/cosh(${w}))`,
  csch: (w) => `(1/sinh(${w}))`,
});

const SINH_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  tanh: (w) => `(sinh(${w})/sqrt(1 + sinh(${w})^2))`,
  coth: (w) => `(sqrt(1 + sinh(${w})^2)/sinh(${w}))`,
  csch: (w) => `(1/sinh(${w}))`,
});

const COSH_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  sech: (w) => `(1/cosh(${w}))`,
});

const TANH_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  sinh: (w) => `((2*tanh(${w}/2))/(1 - tanh(${w}/2)^2))`,
  cosh: (w) => `((1 + tanh(${w}/2)^2)/(1 - tanh(${w}/2)^2))`,
  coth: (w) => `(1/tanh(${w}))`,
  sech: (w) => `((1 - tanh(${w}/2)^2)/(1 + tanh(${w}/2)^2))`,
  csch: (w) => `((1 - tanh(${w}/2)^2)/(2*tanh(${w}/2)))`,
  exp: (w) => `((1 + tanh(${w}/2))/(1 - tanh(${w}/2)))`,
});

const ASIN_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  acos: (w) => `(pi/2 - asin(${w}))`,
  atan: (w) => `asin(${w}/sqrt(1 + ${w}^2))`,
});

const ACOS_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  asin: (w) => `(pi/2 - acos(${w}))`,
  atan: (w) => `(pi/2 - acos(${w}/sqrt(1 + ${w}^2)))`,
});

const ATAN_RULES: Readonly<Record<string, (w: string) => string>> = Object.freeze({
  asin: (w) => `atan(${w}/sqrt(1 - ${w}^2))`,
  acos: (w) => `(pi/2 - atan(${w}/sqrt(1 - ${w}^2)))`,
});

/**
 * Rewrite a symbolic expression string in terms of a target function family
 * (MATLAB `rewrite(expr, target)`).
 *
 * Supported targets: `'exp'`, `'sincos'`, `'sin'`, `'cos'`, `'tan'`, `'cot'`,
 * `'log'`/`'ln'`, `'sqrt'`, `'sinh'`, `'cosh'`, `'tanh'`, `'sinhcosh'`,
 * `'asin'`, `'acos'`, `'atan'`, `'asinh'`, `'atanh'`, `'gamma'` and `'factorial'` (factorials,
 * binomial coefficients and beta functions), `'sign'`, `'abs'` and `'heaviside'` (absolute values,
 * signs, steps, and `max` and `min` of two arguments), and `'erf'`.
 *
 * @param expr - Input symbolic expression string
 * @param target - Target function family name
 * @returns Rewritten expression string mathematically equivalent to `expr`
 * @throws TypeError if `expr` or `target` is not a string
 * @throws RangeError if `target` is not a supported rewrite target
 */
export function rewrite(expr: string, target: RewriteTarget | string): string {
  if (typeof expr !== 'string') {
    throw new TypeError('rewrite: expr must be a string');
  }
  if (typeof target !== 'string') {
    throw new TypeError('rewrite: target must be a string');
  }
  const key = target.trim().toLowerCase();
  if (!VALID_TARGETS.has(key)) {
    throw new RangeError(
      `rewrite: unsupported target "${target}". Choices are: ${[...VALID_TARGETS].join(', ')}`
    );
  }
  if (namedRewriteTargets.includes(key)) return rewriteNamedFunctions(expr, key);
  switch (key) {
    case 'exp':
      return applyUnaryRewriteMap(expr, EXP_RULES);
    case 'sincos':
      return applyUnaryRewriteMap(expToTrig(expr), SINCOS_RULES);
    case 'sin':
      return applyUnaryRewriteMap(expr, SIN_RULES);
    case 'cos':
      return applyUnaryRewriteMap(expr, COS_RULES);
    case 'tan':
      return applyUnaryRewriteMap(expr, TAN_RULES);
    case 'cot':
      return applyUnaryRewriteMap(expr, COT_RULES);
    case 'log':
    case 'ln':
      return applyUnaryRewriteMap(expr, LOG_RULES);
    case 'sqrt':
      return rewriteToSqrt(expr);
    case 'sinhcosh':
      return applyUnaryRewriteMap(expr, SINHCOSH_RULES);
    case 'sinh':
      return applyUnaryRewriteMap(expr, SINH_RULES);
    case 'cosh':
      return applyUnaryRewriteMap(expr, COSH_RULES);
    case 'tanh':
      return applyUnaryRewriteMap(expr, TANH_RULES);
    case 'asin':
      return applyUnaryRewriteMap(expr, ASIN_RULES);
    case 'acos':
      return applyUnaryRewriteMap(expr, ACOS_RULES);
    case 'atan':
      return applyUnaryRewriteMap(expr, ATAN_RULES);
    default:
      throw new RangeError(`rewrite: unsupported target "${target}"`);
  }
}
