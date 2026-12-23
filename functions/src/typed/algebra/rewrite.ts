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
  out = out.replace(
    /(\([^()]+\)|[A-Za-z_]\w*(?:\([^()]*\))?|\d+(?:\.\d+)?)\s*\^\s*\(\s*([+-]?\d+)\s*\/\s*2\s*\)/g,
    (_m, base: string, numStr: string) => {
      const n = Number(numStr);
      if (n === 1) return `sqrt(${base})`;
      if (n === -1) return `(1/sqrt(${base}))`;
      if (n > 0) return `(sqrt(${base})^${n})`;
      return `(1/(sqrt(${base})^${-n}))`;
    }
  );
  out = out.replace(
    /(\([^()]+\)|[A-Za-z_]\w*(?:\([^()]*\))?|\d+(?:\.\d+)?)\s*\^\s*\(?\s*([+-]?0?\.5)\s*\)?/g,
    (_m, base: string, expStr: string) =>
      expStr.startsWith('-') ? `(1/sqrt(${base}))` : `sqrt(${base})`
  );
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
