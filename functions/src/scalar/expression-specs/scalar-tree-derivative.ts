/**
 * Symbolic derivative of a scalar tree, as a scalar tree. Template expressions use it
 * for `D(f, 1)(x)`.
 *
 * @packageDocumentation
 */

import { createScalarBuilder, type ScalarNode } from '@danielsimonjr/mathts-expression';

const b = /* @__PURE__ */ createScalarBuilder();
const num = (value: number): ScalarNode => b.number(value);
const ZERO = /* @__PURE__ */ num(0);
const ONE = /* @__PURE__ */ num(1);

function isNumber(node: ScalarNode, value: number): boolean {
  return node.kind === 'number' && node.value === value;
}

function add(left: ScalarNode, right: ScalarNode): ScalarNode {
  if (isNumber(left, 0)) return right;
  return isNumber(right, 0) ? left : b.op('+', [left, right]);
}

function subtract(left: ScalarNode, right: ScalarNode): ScalarNode {
  if (isNumber(right, 0)) return left;
  return isNumber(left, 0) ? multiply(num(-1), right) : b.op('-', [left, right]);
}

function multiply(left: ScalarNode, right: ScalarNode): ScalarNode {
  if (isNumber(left, 0) || isNumber(right, 0)) return ZERO;
  if (isNumber(left, 1)) return right;
  return isNumber(right, 1) ? left : b.op('*', [left, right]);
}

function divide(left: ScalarNode, right: ScalarNode): ScalarNode {
  if (isNumber(left, 0)) return ZERO;
  return isNumber(right, 1) ? left : b.op('/', [left, right]);
}

function power(base: ScalarNode, exponent: number): ScalarNode {
  return exponent === 1 ? base : b.op('^', [base, num(exponent)]);
}

const call = (fn: string, arg: ScalarNode): ScalarNode => ({ kind: 'call', fn: fn as 'sin', arg });
const square = (x: ScalarNode): ScalarNode => power(x, 2);
const reciprocalSqrt = (x: ScalarNode): ScalarNode => divide(ONE, call('sqrt', x));
const gaussian = (x: ScalarNode): ScalarNode =>
  multiply(num(2 / Math.sqrt(Math.PI)), call('exp', multiply(num(-1), square(x))));
const zero = (): ScalarNode => ZERO;

/** `f'(x)` for each unary operator that has one inside the operator set. */
const UNARY: Readonly<Record<string, (x: ScalarNode, self: ScalarNode) => ScalarNode>> = {
  sin: (x) => call('cos', x),
  cos: (x) => multiply(num(-1), call('sin', x)),
  tan: (_x, self) => add(ONE, square(self)),
  sinh: (x) => call('cosh', x),
  cosh: (x) => call('sinh', x),
  tanh: (_x, self) => subtract(ONE, square(self)),
  asin: (x) => reciprocalSqrt(subtract(ONE, square(x))),
  acos: (x) => multiply(num(-1), reciprocalSqrt(subtract(ONE, square(x)))),
  atan: (x) => divide(ONE, add(ONE, square(x))),
  asinh: (x) => reciprocalSqrt(add(square(x), ONE)),
  acosh: (x) => reciprocalSqrt(subtract(square(x), ONE)),
  atanh: (x) => divide(ONE, subtract(ONE, square(x))),
  exp: (_x, self) => self,
  log: (x) => divide(ONE, x),
  log2: (x) => divide(num(Math.LOG2E), x),
  log10: (x) => divide(num(Math.LOG10E), x),
  log1p: (x) => divide(ONE, add(ONE, x)),
  sqrt: (_x, self) => divide(num(0.5), self),
  cbrt: (_x, self) => divide(num(1 / 3), square(self)),
  square: (x) => multiply(num(2), x),
  cube: (x) => multiply(num(3), square(x)),
  inv: (x) => divide(num(-1), square(x)),
  neg: () => num(-1),
  abs: (x) => call('sign', x),
  erf: gaussian,
  erfc: (x) => multiply(num(-1), gaussian(x)),
  sqrt_abs: (x, self) => divide(multiply(num(0.5), call('sign', x)), self),
  log_abs: (x) => divide(ONE, x),
  log2_abs: (x) => divide(num(Math.LOG2E), x),
  log10_abs: (x) => divide(num(Math.LOG10E), x),
  log1p_abs: (x) => divide(call('sign', x), add(call('abs', x), ONE)),
  acosh_abs: (x) =>
    divide(call('sign', x), call('sqrt', subtract(square(add(call('abs', x), ONE)), ONE))),
  atanh_clip: (_x, self) => divide(ONE, subtract(ONE, square(call('tanh', self)))),
  relu: (x) => b.op('greater', [x, ZERO]),
  sign: zero,
  floor: zero,
  ceil: zero,
  round: zero,
};

/** Partials of the operators that take exactly two arguments. */
const BINARY: Readonly<
  Record<
    string,
    (x: ScalarNode, y: ScalarNode, self: ScalarNode) => readonly [ScalarNode, ScalarNode]
  >
> = {
  pow_abs: (x, y, self) => [
    multiply(multiply(y, b.op('pow_abs', [x, subtract(y, ONE)])), call('sign', x)),
    multiply(self, call('log_abs', x)),
  ],
  max: (x, y) => [b.op('greater_equal', [x, y]), b.op('less', [x, y])],
  min: (x, y) => [b.op('less', [x, y]), b.op('greater_equal', [x, y])],
  mod: (x, y) => [ONE, multiply(num(-1), call('floor', divide(x, y)))],
  cond: (x) => [ZERO, b.op('greater', [x, ZERO])],
  greater: () => [ZERO, ZERO],
  greater_equal: () => [ZERO, ZERO],
  less: () => [ZERO, ZERO],
  less_equal: () => [ZERO, ZERO],
  logical_and: () => [ZERO, ZERO],
  logical_or: () => [ZERO, ZERO],
};

function uses(node: ScalarNode, name: string): boolean {
  if (node.kind === 'number') return false;
  if (node.kind === 'symbol') return node.name === name;
  return node.kind === 'call' ? uses(node.arg, name) : node.args.some((arg) => uses(arg, name));
}

/** Whether {@link scalarDerivative} has a rule for the operator called `name`. */
export function hasSymbolicDerivative(name: string): boolean {
  return (
    ['+', '-', '*', '/', '^', 'fma', 'muladd', 'clamp'].includes(name) ||
    Object.prototype.hasOwnProperty.call(UNARY, name) ||
    Object.prototype.hasOwnProperty.call(BINARY, name)
  );
}

function chain(
  partials: readonly ScalarNode[],
  args: readonly ScalarNode[],
  name: string
): ScalarNode {
  return args.reduce<ScalarNode>(
    (sum, arg, i) => add(sum, multiply(partials[i]!, scalarDerivative(arg, name))),
    ZERO
  );
}

/**
 * The derivative of `node` with respect to the symbol `name`. Products with 0 and 1
 * are folded; nothing else is simplified. A step function has derivative 0.
 *
 * @throws RangeError when an operator on the path to `name` has no rule
 *   (`gamma` and custom operators).
 *
 * @example
 * ```ts
 * import { scalar, scalarDerivative, scalarToEquationString } from '@danielsimonjr/mathts-functions';
 * const x = scalar.symbol('x');
 * scalarToEquationString(scalarDerivative(scalar.call('sin', scalar.op('*', [scalar.number(3), x])), 'x'));
 * // '(cos((3 * x)) * 3)'
 * ```
 */
export function scalarDerivative(node: ScalarNode, name: string): ScalarNode {
  if (!uses(node, name)) return ZERO;
  if (node.kind === 'symbol') return ONE;
  if (node.kind === 'call') {
    const rule = Object.prototype.hasOwnProperty.call(UNARY, node.fn) ? UNARY[node.fn] : undefined;
    if (rule === undefined) {
      throw new RangeError(`scalarDerivative: operator '${node.fn}' has no symbolic derivative`);
    }
    return multiply(rule(node.arg, node), scalarDerivative(node.arg, name));
  }
  if (node.kind !== 'op') return ZERO;
  const { op, args } = node;
  switch (op) {
    case '+':
      return args.map((arg) => scalarDerivative(arg, name)).reduce(add);
    case '-':
      if (args.length === 1) return multiply(num(-1), scalarDerivative(args[0]!, name));
      return args.map((arg) => scalarDerivative(arg, name)).reduce(subtract);
    case '*':
      return args
        .map((arg, i) =>
          args.reduce(
            (product, other, j) => (j === i ? product : multiply(product, other)),
            scalarDerivative(arg, name)
          )
        )
        .reduce(add);
    case '/': {
      let value = args[0]!;
      let slope = scalarDerivative(value, name);
      for (const divisor of args.slice(1)) {
        const quotient = divide(value, divisor);
        slope = divide(
          subtract(slope, multiply(quotient, scalarDerivative(divisor, name))),
          divisor
        );
        value = quotient;
      }
      return slope;
    }
    case '^': {
      const [base, exponent] = args as readonly [ScalarNode, ScalarNode];
      const byBase = multiply(
        multiply(
          exponent,
          exponent.kind === 'number'
            ? power(base, exponent.value - 1)
            : b.op('^', [base, subtract(exponent, ONE)])
        ),
        scalarDerivative(base, name)
      );
      const byExponent = scalarDerivative(exponent, name);
      return isNumber(byExponent, 0)
        ? byBase
        : add(byBase, multiply(multiply(node, call('log', base)), byExponent));
    }
    case 'fma':
    case 'muladd':
      return chain([args[1]!, args[0]!, ONE], args, name);
    case 'clamp': {
      const [x, lo, hi] = args as readonly [ScalarNode, ScalarNode, ScalarNode];
      const atHigh = b.op('greater_equal', [x, hi]);
      const below = subtract(ONE, atHigh);
      const atLow = multiply(below, b.op('less', [x, lo]));
      return chain([subtract(below, atLow), atLow, atHigh], args, name);
    }
    default: {
      const rule = Object.prototype.hasOwnProperty.call(BINARY, op) ? BINARY[op] : undefined;
      if (rule === undefined) {
        throw new RangeError(`scalarDerivative: operator '${op}' has no symbolic derivative`);
      }
      return chain(rule(args[0]!, args[1]!, node), args, name);
    }
  }
}
