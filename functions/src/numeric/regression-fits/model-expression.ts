/**
 * Model formulas as text: parse an expression, find its coefficients and
 * compile it to a numeric function.
 *
 * @internal
 */

import { compileExpression, parse } from '@danielsimonjr/mathts-expression';
import { gammaNumber } from '@danielsimonjr/mathts-core/internal';
import { erfcScalar, erfNumber, lgammaScalar } from '@danielsimonjr/mathts-core/special';

type Real = (...args: number[]) => number;

const arithmetic: Record<string, Real> = {
  add: (...v) => v.reduce((a, b) => a + b),
  subtract: (a, b) => a - b,
  multiply: (...v) => v.reduce((a, b) => a * b),
  divide: (a, b) => a / b,
  pow: (a, b) => a ** b,
  unaryMinus: (a) => -a,
  unaryPlus: (a) => a,
};

/** Functions and constants of a model formula. */
const MODEL_SCOPE: Record<string, Real | number> = {
  ...arithmetic,
  dotMultiply: arithmetic.multiply,
  dotDivide: arithmetic.divide,
  dotPow: arithmetic.pow,
  mod: (a, b) => a - b * Math.floor(a / b),
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  atan2: Math.atan2,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  asinh: Math.asinh,
  acosh: Math.acosh,
  atanh: Math.atanh,
  exp: Math.exp,
  expm1: Math.expm1,
  log: Math.log,
  ln: Math.log,
  log10: Math.log10,
  log2: Math.log2,
  log1p: Math.log1p,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  sign: Math.sign,
  min: Math.min,
  max: Math.max,
  floor: Math.floor,
  ceil: Math.ceil,
  erf: erfNumber,
  erfc: erfcScalar,
  gamma: gammaNumber,
  lgamma: lgammaScalar,
  pi: Math.PI,
  e: Math.E,
};

/** Compiled model formula. @internal */
export interface ModelExpression {
  /** Names of the coefficients. */
  coefficients: string[];
  /** Names of the predictors that occur in the formula. */
  usedPredictors: string[];
  /** Value for coefficients and predictors, both in the order of their names. */
  evaluate(coefficients: readonly number[], predictors: readonly number[]): number;
}

const byNumber = /* @__PURE__ */ new Intl.Collator('en', { numeric: true });

/**
 * Compile a formula. All names that are not predictors, functions or the
 * constants `pi` and `e` are coefficients, sorted by name (`b2` before `b10`).
 *
 * @internal
 */
export function compileModelExpression(
  fnName: string,
  text: string,
  predictors: readonly string[],
  coefficientNames?: readonly string[]
): ModelExpression {
  const found = new Set<string>();
  parse(text).traverse((node, path, parent) => {
    const { name } = node as { name?: unknown };
    if (node.type === 'SymbolNode' && typeof name === 'string') {
      if (parent?.type === 'FunctionNode' && path === 'fn') {
        if (typeof (Object.hasOwn(MODEL_SCOPE, name) && MODEL_SCOPE[name]) !== 'function') {
          throw new RangeError(`${fnName}: unknown function ${name} in the formula`);
        }
      } else {
        found.add(name);
      }
    }
  });
  const usedPredictors = predictors.filter((v) => found.has(v));
  const names = [...found].filter((v) => !predictors.includes(v));
  let coefficients: string[];
  if (coefficientNames === undefined) {
    coefficients = names.filter((v) => !Object.hasOwn(MODEL_SCOPE, v)).sort(byNumber.compare);
  } else {
    coefficients = [...coefficientNames];
    const known = new Set(coefficients);
    const missing = names.find((v) => !known.has(v) && !Object.hasOwn(MODEL_SCOPE, v));
    if (missing !== undefined) {
      throw new RangeError(`${fnName}: ${missing} is neither a predictor nor a coefficient`);
    }
  }
  const compiled = compileExpression(parse, { ...MODEL_SCOPE }, text);
  const scope = new Map<string, unknown>();
  return {
    coefficients,
    usedPredictors,
    evaluate(values, x) {
      coefficients.forEach((name, k) => scope.set(name, values[k]));
      predictors.forEach((name, k) => scope.set(name, x[k]));
      const value = compiled.evaluate(scope);
      if (typeof value !== 'number') {
        throw new TypeError(`${fnName}: the formula must give a number`);
      }
      return value;
    },
  };
}
