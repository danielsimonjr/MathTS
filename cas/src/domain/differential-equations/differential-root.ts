/**
 * Wolfram `DifferentialRootReduce` (#1619).
 *
 * @packageDocumentation
 */
import type { DifferentialRootSpec } from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import {
  exCompile,
  exDiff,
  exIsZero,
  exSimplify,
  exSubst,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_ZERO,
  ExUndefinedError,
  exAdd,
  exFn,
  exMul,
  exRat,
  exSym,
  exSymbols,
  type Ex,
} from '../calculus-kernel/ex.js';
import { variableName } from '../vector-fields/field-input.js';
import { annihilator, holonomicVector } from './holonomic-module.js';
import { evaluateAt } from './ode-problem.js';

/** A function as the solution of a linear differential equation with polynomial coefficients. */
export interface DifferentialRootForm {
  /** The order of the equation. */
  readonly order: number;
  /** The coefficients `p[k]` of `Σ p[k] y^(k) = 0`, from `k = 0`. */
  readonly coefficients: string[];
  /** The equation as text: `diff(y(x), x, 2) + y(x) == 0`. */
  readonly equation: string;
  /** Values that select the solution: `y(0) == 1`, `y'(0) == 0`, ... */
  readonly initial: string[];
  /** The argument for `DifferentialRoot`; null for order 0 and with symbols besides the variable. */
  readonly spec: DifferentialRootSpec | null;
}

/** The points for the initial values, in the order of preference. */
const POINTS: readonly Ex[] = [
  EX_ZERO,
  EX_ONE,
  /* @__PURE__ */ exRat(1, 2),
  /* @__PURE__ */ exRat(2),
  /* @__PURE__ */ exRat(3),
];

/**
 * A linear differential equation with polynomial coefficients for an expression, with initial
 * values (Wolfram `DifferentialRootReduce`).
 *
 * The expression can use sums, products and whole powers of rational functions, powers and roots
 * of them, `exp`, `sin`, `cos`, `sinh`, `cosh`, logarithms, inverse functions, error functions and
 * the other integrals of such functions, Bessel functions and Airy functions of rational
 * arguments; roots are allowed as arguments of the functions with an equation of order 2 in even
 * powers.
 *
 * @param expr - The expression
 * @param variable - The variable
 * @returns The equation of least order that the closure rules give, with values at the first of
 *   the points 0, 1, 1/2, 2, 3 where the equation is regular
 * @throws RangeError when the expression is not of this class, such as `tan(x)`
 *
 * @example
 * DifferentialRootReduce('exp(2*x)', 'x').equation // 'diff(y(x), x, 1) - 2 * y(x) == 0'
 * DifferentialRootReduce('x*exp(x)', 'x').coefficients // ['-x - 1', 'x']
 * DifferentialRootReduce('x*exp(x)', 'x').initial // ['y(1) == e']
 */
export function DifferentialRootReduce(expr: string, variable: string): DifferentialRootForm {
  const caller = 'DifferentialRootReduce';
  const x = variableName(variable, caller);
  const f = exSimplify(exParse(expr, caller));
  if (exIsZero(f)) {
    return { order: 0, coefficients: ['1'], equation: `y(${x}) == 0`, initial: [], spec: null };
  }
  const p = annihilator(holonomicVector(f, x, caller), x);
  const order = p.length - 1;
  const name = x === 'y' ? 'f' : 'y';
  const call = exFn(name, exSym(x));
  const equation = exAdd(
    ...p.map((c, k) => exMul(c, k === 0 ? call : exFn('diff', call, exSym(x), exRat(k))))
  );
  const start = initialValues(f, p, x, caller);
  return {
    order,
    coefficients: p.map(exText),
    equation: `${exText(equation)} == 0`,
    initial: start.values.map(
      (v, k) => `${name}${"'".repeat(k)}(${exText(start.at)}) == ${exText(v)}`
    ),
    spec: numericSpec(p, start, x),
  };
}

/** The values of the function and its derivatives at one point. */
interface StartValues {
  readonly at: Ex;
  readonly values: readonly Ex[];
}

/** The equation with numbers; null when a symbol has no value. */
function numericSpec(p: readonly Ex[], start: StartValues, x: string): DifferentialRootSpec | null {
  const initial = start.values.map(exValue);
  const x0 = exValue(start.at);
  if (x0 === null || initial.some((v) => v === null)) return null;
  if (p.some((c) => exSymbols(c).some((s) => s !== x && s !== 'pi'))) return null;
  const coeffs = p.map((c) => {
    const g = exCompile(c, [x]);
    return (t: number): number => g([t]);
  });
  return { coeffs, initial: initial.map((v) => v ?? 0), x0 };
}

function initialValues(f: Ex, p: readonly Ex[], x: string, caller: string): StartValues {
  const lead = p[p.length - 1];
  for (const at of POINTS) {
    if (exIsZero(exSubst(lead, { [x]: at }))) continue;
    try {
      const values: Ex[] = [];
      let d = f;
      for (let k = 0; k < p.length - 1; k++) {
        if (k > 0) d = exDiff(d, x);
        values.push(exSimplify(evaluateAt(d, x, at)));
      }
      return { at, values };
    } catch (err) {
      if (!(err instanceof ExUndefinedError)) throw err;
    }
  }
  throw new RangeError(`${caller}: no regular point with finite values`);
}
