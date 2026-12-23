import { invoke } from '../helpers/runtime.js';
import { describe, expect, it } from 'vitest';
import {
  SCALAR_BINARY_OPERATOR_NAMES,
  SCALAR_BINARY_OPERATORS,
  SCALAR_OPERATORS,
  SCALAR_UNARY_OPERATOR_NAMES,
  SCALAR_UNARY_OPERATORS,
  getScalarBinaryOperator,
  getScalarOperator,
  getScalarOperatorByBridgeFn,
  getScalarUnaryOperator,
  hasScalarBinaryOperator,
  hasScalarUnaryOperator,
} from '../../src/scalar-tree/scalar-operators.js';
import {
  SCALAR_FUNCTIONS,
  SCALAR_FUNCTION_LOWERING,
  ScalarBuildError,
  createScalarBuilder,
} from '../../src/scalar-tree/scalar-builder.js';
import {
  forEachScalar,
  mapScalar,
  scalarCanonical,
  scalarCanonicalKey,
  scalarComplexity,
  scalarDepth,
  scalarEquals,
  scalarSize,
  scalarSymbols,
} from '../../src/scalar-tree/scalar-structure.js';
import { enumerateScalars, scalarGrammarAccepts } from '../../src/scalar-tree/scalar-enumerate.js';
import * as expression from '../../src/index.js';

const LEGACY_SCALAR_FUNCTIONS = [
  'exp',
  'ln',
  'log',
  'log2',
  'log10',
  'sin',
  'cos',
  'tan',
  'sinh',
  'cosh',
  'tanh',
  'abs',
  'sqrt',
  'atan',
] as const;

const NONSMOOTH_UNARY_OPERATORS_1646 = [
  ...['ceil', 'floor', 'round', 'sign', 'relu', 'atanh_clip'],
] as const;

const NEW_UNARY_OPERATORS = [
  'inv',
  'square',
  'cube',
  'cbrt',
  'neg',
  'asin',
  'acos',
  'asinh',
  'acosh',
  'atanh',
  'erf',
  'erfc',
  'gamma',
  'log1p',
  'sqrt_abs',
  'log_abs',
  'log2_abs',
  'log10_abs',
  'log1p_abs',
  'acosh_abs',
] as const;

describe('unified scalar operator registry', () => {
  it('exports the registry and helpers from @danielsimonjr/mathts-expression', () => {
    expect(expression.SCALAR_OPERATORS).toBe(SCALAR_OPERATORS);
    expect(expression.SCALAR_BINARY_OPERATORS).toBe(SCALAR_BINARY_OPERATORS);
    expect(expression.SCALAR_UNARY_OPERATORS).toBe(SCALAR_UNARY_OPERATORS);
    expect(expression.SCALAR_BINARY_OPERATOR_NAMES).toBe(SCALAR_BINARY_OPERATOR_NAMES);
    expect(expression.SCALAR_UNARY_OPERATOR_NAMES).toBe(SCALAR_UNARY_OPERATOR_NAMES);
    expect(expression.getScalarOperator).toBe(getScalarOperator);
    expect(expression.getScalarBinaryOperator).toBe(getScalarBinaryOperator);
    expect(expression.getScalarUnaryOperator).toBe(getScalarUnaryOperator);
    expect(expression.hasScalarBinaryOperator).toBe(hasScalarBinaryOperator);
    expect(expression.hasScalarUnaryOperator).toBe(hasScalarUnaryOperator);
    expect(expression.getScalarOperatorByBridgeFn).toBe(getScalarOperatorByBridgeFn);
  });

  it('preserves the legacy 14 SCALAR_FUNCTIONS prefix in exact order and appends the 20 new ops', () => {
    expect(SCALAR_FUNCTIONS.slice(0, LEGACY_SCALAR_FUNCTIONS.length)).toEqual([
      ...LEGACY_SCALAR_FUNCTIONS,
    ]);
    expect(SCALAR_FUNCTIONS.slice(LEGACY_SCALAR_FUNCTIONS.length)).toEqual([
      ...NEW_UNARY_OPERATORS,
      ...NONSMOOTH_UNARY_OPERATORS_1646,
    ]);
    expect(SCALAR_BINARY_OPERATOR_NAMES.slice(0, 6)).toEqual(['+', '-', '*', '/', '^', 'pow_abs']);
    expect(SCALAR_BINARY_OPERATOR_NAMES.slice(6)).toEqual([
      ...['max', 'min', 'mod', 'greater', 'greater_equal', 'less', 'less_equal'],
      ...['logical_and', 'logical_or', 'cond'],
    ]);
    const loweredFromMap = new Set<string>(Object.values(SCALAR_FUNCTION_LOWERING));
    const loweredFromRegistry = new Set<string>(SCALAR_UNARY_OPERATOR_NAMES);
    expect(loweredFromMap).toEqual(loweredFromRegistry);
  });

  it('exposes complete metadata (evaluate, gradient, tex, dimension, bridge, complexity) for every operator', () => {
    for (const name of SCALAR_BINARY_OPERATOR_NAMES) {
      const spec = getScalarBinaryOperator(name);
      expect(spec).toBeDefined();
      expect(getScalarOperator(name)).toBe(spec);
      expect(hasScalarBinaryOperator(name)).toBe(true);
      expect(spec!.name).toBe(name);
      expect(spec!.arity).toBe(2);
      expect(spec!.complexity).toBe(1);
      expect(typeof spec!.evaluate(2, 3)).toBe('number');
      expect(typeof spec!.gradientLeft(2, 3, spec!.evaluate(2, 3))).toBe('number');
      expect(typeof spec!.gradientRight(2, 3, spec!.evaluate(2, 3))).toBe('number');
      expect(spec!.tex('x', 'y').length).toBeGreaterThan(0);
      expect(getScalarOperatorByBridgeFn(spec!.bridge.fn)).toBe(spec);
    }

    // Division zero-numerator right partial avoids -0.
    expect(Object.is(SCALAR_BINARY_OPERATORS['/'].gradientRight(0, 3, 0), 0)).toBe(true);
    expect(SCALAR_BINARY_OPERATORS['/'].gradientRight(6, 3, 2)).toBeCloseTo(-2 / 3, 15);

    for (const name of SCALAR_UNARY_OPERATOR_NAMES) {
      const spec = getScalarUnaryOperator(name);
      expect(spec).toBeDefined();
      expect(getScalarOperator(name)).toBe(spec);
      expect(hasScalarUnaryOperator(name)).toBe(true);
      expect(spec!.name).toBe(name);
      expect(spec!.arity).toBe(1);
      expect(spec!.complexity).toBe(1);
      const x = name === 'acosh' ? 2 : 0.5;
      const y = spec!.evaluate(x);
      expect(Number.isFinite(y)).toBe(true);
      expect(Number.isFinite(spec!.gradient(x, y))).toBe(true);
      expect(spec!.tex('x').length).toBeGreaterThan(0);
      expect(getScalarOperatorByBridgeFn(spec!.bridge.fn)).toBe(spec);
    }

    // `ln` expression bridge alias maps to natural `log`.
    expect(getScalarOperatorByBridgeFn('ln')).toBe(SCALAR_UNARY_OPERATORS.log);
  });

  it('rejects unknown names, prototype keys, and non-string inputs safely', () => {
    for (const bad of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'nope', 'ln']) {
      expect(hasScalarUnaryOperator(bad)).toBe(false);
      expect(hasScalarBinaryOperator(bad)).toBe(false);
      expect(getScalarUnaryOperator(bad)).toBeUndefined();
      expect(getScalarBinaryOperator(bad)).toBeUndefined();
      expect(getScalarOperator(bad)).toBeUndefined();
    }
    expect(getScalarOperatorByBridgeFn('nope')).toBeUndefined();
    expect(invoke(getScalarOperator, undefined, 0.5)).toBeUndefined();
    expect(invoke(getScalarUnaryOperator, undefined, null)).toBeUndefined();
    expect(invoke(getScalarBinaryOperator, undefined, {})).toBeUndefined();
    expect(invoke(hasScalarUnaryOperator, undefined, 42)).toBe(false);
    expect(invoke(hasScalarBinaryOperator, undefined, undefined)).toBe(false);
    expect(invoke(getScalarOperatorByBridgeFn, undefined, 123)).toBeUndefined();
  });
});

describe('pow_abs and smooth operators in scalar-structure and scalar-enumerate', () => {
  const b = createScalarBuilder();
  const x = b.symbol('x');
  const y = b.symbol('y');

  it('canonicalizes pow_abs distinctly from ^ and preserves exact arity', () => {
    const powAbs = b.op('pow_abs', [x, b.number(3)]);
    const powStd = b.op('^', [x, b.number(3)]);
    expect(scalarCanonical(powAbs)).toEqual(powAbs);
    expect(scalarCanonical(scalarCanonical(powAbs))).toEqual(powAbs);
    expect(scalarCanonicalKey(powAbs)).toBe(
      '{"k":"b","f":"pow_abs","a":[{"k":"s","v":"x"},{"k":"n","v":"3"}]}'
    );
    expect(scalarEquals(powAbs, powStd)).toBe(false);

    // Inner children are still canonicalized inside pow_abs.
    const nested = b.op('pow_abs', [b.op('+', [y, x]), b.op('*', [x, x])]);
    const reordered = b.op('pow_abs', [b.op('+', [x, y]), b.op('^', [x, b.number(2)])]);
    expect(scalarEquals(nested, reordered)).toBe(true);

    // Structural metrics and traversal work over pow_abs.
    expect(scalarSize(powAbs)).toBe(3);
    expect(scalarDepth(powAbs)).toBe(2);
    expect(scalarSymbols(b.op('pow_abs', [y, x]))).toEqual(['x', 'y']);
    expect(scalarComplexity(powAbs)).toBe(3);
    expect(scalarComplexity(powAbs, { op: { pow_abs: 4 } })).toBe(6);

    const visited: string[] = [];
    forEachScalar(powAbs, (n) => visited.push(n.kind));
    expect(visited).toEqual(['op', 'symbol', 'number']);
    const mapped = mapScalar(powAbs, (n) => (n.kind === 'symbol' ? y : n));
    expect(mapped).toEqual(b.op('pow_abs', [y, b.number(3)]));

    // Bad arity on pow_abs throws ScalarBuildError in builder and canonicalizer.
    expect(() => b.op('pow_abs', [x])).toThrow(ScalarBuildError);
    expect(() => b.op('pow_abs', [x, y, x])).toThrow(/exactly 2 args/);
    expect(() =>
      invoke(scalarCanonical, undefined, { kind: 'op', op: 'pow_abs', args: [x] })
    ).toThrow(/exactly 2 args/);
  });

  it('gives single-node operators square, cube, and inv complexity 2 with one leaf', () => {
    expect(scalarComplexity(b.call('square', x))).toBe(2);
    expect(scalarComplexity(b.call('cube', x))).toBe(2);
    expect(scalarComplexity(b.call('inv', x))).toBe(2);
    expect(scalarComplexity(b.call('neg', x))).toBe(2);
    expect(scalarComplexity(b.op('^', [x, b.number(2)]))).toBe(3);
    expect(scalarComplexity(b.call('square', x), { call: { square: 2.5 } })).toBe(4);
  });

  it('enumerates and validates grammars with pow_abs and new unary operators', () => {
    const grammar = {
      variables: ['x'] as const,
      binary: ['pow_abs'] as const,
      unary: ['square', 'inv', 'erf', 'sqrt_abs'] as const,
      maxSize: 3,
    };
    const nodes = [...enumerateScalars(grammar, { maxCandidates: 50 })];
    expect(nodes.some((n) => n.kind === 'op' && n.op === 'pow_abs')).toBe(true);
    expect(nodes.some((n) => n.kind === 'call' && n.fn === 'square')).toBe(true);
    expect(nodes.some((n) => n.kind === 'call' && n.fn === 'inv')).toBe(true);
    expect(nodes.some((n) => n.kind === 'call' && n.fn === 'erf')).toBe(true);
    expect(nodes.some((n) => n.kind === 'call' && n.fn === 'sqrt_abs')).toBe(true);
    expect(scalarGrammarAccepts(grammar, b.op('pow_abs', [x, x]))).toBe(true);
    expect(scalarGrammarAccepts(grammar, b.op('^', [x, x]))).toBe(false);
    expect(scalarGrammarAccepts(grammar, b.call('gamma', x))).toBe(false);
    // Reject unregistered runtime operator names even if smuggled into a grammar array.
    const badGrammar = {
      variables: ['x'],
      binary: ['bogus_op' as '+'],
      unary: ['bogus_fn' as 'sin'],
      maxSize: 3,
    };
    expect(
      invoke(scalarGrammarAccepts, undefined, badGrammar, {
        kind: 'call',
        fn: 'bogus_fn',
        arg: x,
      })
    ).toBe(false);
    expect(
      invoke(scalarGrammarAccepts, undefined, badGrammar, {
        kind: 'op',
        op: 'bogus_op',
        args: [x, x],
      })
    ).toBe(false);
  });
});
