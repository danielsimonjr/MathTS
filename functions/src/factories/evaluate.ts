/**
 * Expression evaluator wired to the activated factory scope.
 *
 * Reuses the parse function and node constructors built in index.ts
 * and connects them to the full activated math scope, producing a top-level
 * `evaluate(expr, scope?)` function.
 *
 * @packageDocumentation
 */

import {
  createEvaluate,
  type createParse,
  compileExpressionWithDeps as _compileExpression,
  createParserClass,
  EXPRESSION_SCOPE_OMIT,
  reviveFunctionDefinition,
  type ParserConstructor,
  type ParserInstance,
} from '@danielsimonjr/mathts-expression';
import {
  BigNumber,
  Complex,
  Fraction,
  I,
  PHI,
  SQRT2,
  SQRT1_2,
  LN2,
  LN10,
  LOG2E,
  LOG10E,
  Range,
  Unit,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';

/** Map-like scope accepted by the expression compiler. */
interface Scope {
  has(key: string): boolean;
  get(key: string): unknown;
  set(key: string, value: unknown): void;
}

import { readJsonTypeTag } from '@danielsimonjr/mathts-core/internal';
import type { BridgeMatrix } from '../typed/public-type-exports.js';
import { factoryScope } from './scope.js';
import * as activatedFactories from './index.js';
import * as typedFns from '../typed/expression-eval-barrel.js';
import { bindLivePhysicalConstants } from '../type/unit/physicalConstants.js';

/**
 * Symbols that build or evaluate other expressions, or that are the typed-function
 * dispatcher. They stay out of every namespace the safe expression language can
 * resolve, including the one `Node.compile` and map/filter callbacks close over.
 * A denylist that only covers the object passed to `createEvaluate` is not enough:
 * those callbacks compile against `mathWithTransform`. The list is the
 * expression package's `EXPRESSION_SCOPE_OMIT` (also enforced on compat import).
 */
export const EVALUATE_SCOPE_OMIT = EXPRESSION_SCOPE_OMIT;

function omitEvaluateInternals(scope: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...scope };
  for (const key of EVALUATE_SCOPE_OMIT) {
    delete out[key];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Step 1: Build the full math scope
// ---------------------------------------------------------------------------

const evaluateConstantsAndOverrides: Record<string, unknown> = {
  // Use the rounding factories that also back parsed callbacks and support
  // decimal counts. The numeric typed versions only accept one argument.
  ceil: factoryScope.ceil,
  floor: factoryScope.floor,
  fix: factoryScope.fix,

  // Math constants (Unicode aliases for notebook input)
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: 2 * Math.PI,
  phi: PHI,
  i: I,
  SQRT2,
  SQRT1_2,
  LN2,
  LN10,
  LOG2E,
  LOG10E,
  Infinity: Infinity,
  NaN: NaN,
  null: null,
  true: true,
  false: false,
};

const transforms: Record<string, unknown> = {};

// ---------------------------------------------------------------------------
// Step 1b: Expression-language transforms (wired 2026-07-05)
// ---------------------------------------------------------------------------
// Overlay the expression-language transforms (built once in factories/index.ts
// against factoryScope and registered on `mathWithTransform`): 1-based
// indices/dimensions (`A[1]`, `row(M, 1)`, `max(M, 1)`), end-inclusive ranges,
// and lazy `and`/`or`/`??` via `rawArgs` (which the standalone compiler in
// expression/src/compiler honors). Only the EXPRESSION namespace gets these —
// the programmatic API stays zero-based, exactly like mathjs.
{
  const mwt = factoryScope.mathWithTransform as Record<string, unknown>;
  for (const key of [
    'and',
    'bitAnd',
    'bitOr',
    'column',
    'concat',
    'cumsum',
    'diff',
    'filter',
    'forEach',
    'index',
    'map',
    'mapSlices',
    'max',
    'mean',
    'min',
    'nullish',
    'or',
    'print',
    'quantileSeq',
    'range',
    'row',
    'std',
    'subset',
    'sum',
    'variance',
  ]) {
    if (typeof mwt[key] === 'function' && !EVALUATE_SCOPE_OMIT.has(key)) {
      transforms[key] = mwt[key];
    }
  }
  // Same object Node.compile and inline map/filter callbacks close over.
  for (const key of EVALUATE_SCOPE_OMIT) delete mwt[key];
}

// ---------------------------------------------------------------------------
// Step 1c: Array arguments for the plain-array functions (#1860)
// ---------------------------------------------------------------------------
// A matrix literal is a matrix under the default `config.matrix: 'Matrix'`. The typed functions
// declare their Matrix signatures, and the expression passes them the matrix. Most of the other
// (plain) functions of the namespace take plain arrays (`number[]`, `number[][]`): a signal, a
// point, a coefficient list, an adjacency array. Given a matrix, they throw or read `m[0]` as
// undefined. The expression language hands such a function the Array form of a matrix argument,
// so `dct([1, 2, 3, 4])` gives what `dct([1, 2, 3, 4])` gives in JavaScript.

/**
 * Plain functions that take a matrix as a matrix and are passed it unchanged: the constructors
 * keep the storage, the type guards test the kind, the converters and decompositions return a
 * matrix for a matrix, and `matrixPinv` and the CSparse kernels (`cs*`) need a matrix.
 */
const MATRIX_ARGUMENT_FUNCTIONS: ReadonlySet<string> = new Set([
  'bigint',
  'bignumber',
  'boolean',
  'complex',
  'eigs',
  'generalizedEig',
  'identityMutation',
  'integerNthRoot',
  'inv',
  'isArray',
  'isCollection',
  'isDenseMatrix',
  'isMatrix',
  'isObject',
  'isSparseMatrix',
  'matrix',
  'matrixPinv',
  'shapiroWilkTest',
  'sparse',
  'string',
]);

/** True for a matrix of this package (dense or sparse): the flag that both classes define. */
function isMatrixArgument(value: unknown): value is { toArray(): unknown } {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { isMatrix?: unknown }).isMatrix === true &&
    typeof (value as { toArray?: unknown }).toArray === 'function'
  );
}

/**
 * The Array form of an argument: a matrix gives its nested array, a plain object gives a copy
 * whose matrix fields (at any plain-object depth) are arrays. Anything else, and a plain object
 * that holds no matrix, is returned as it is.
 */
function arrayFormOf(value: unknown, depth = 0): unknown {
  if (isMatrixArgument(value)) return value.toArray();
  if (
    depth > 3 ||
    typeof value !== 'object' ||
    value === null ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    return value;
  }
  let copy: Record<string, unknown> | undefined;
  for (const key of Object.keys(value)) {
    const field = (value as Record<string, unknown>)[key];
    const converted = arrayFormOf(field, depth + 1);
    if (converted !== field) {
      copy ??= { ...(value as Record<string, unknown>) };
      // A data property, so a key such as `__proto__` stays an own key of the copy.
      Object.defineProperty(copy, key, {
        value: converted,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }
  }
  return copy ?? value;
}

/**
 * The binding of `name` in the expression namespace: a plain function (no typed-function
 * signatures, no `rawArgs`, no own properties) that is not in {@link MATRIX_ARGUMENT_FUNCTIONS}
 * is wrapped so that each matrix argument arrives as its Array form. Every other value is
 * returned as it is.
 */
function expressionBinding(name: string, value: unknown): unknown {
  if (
    typeof value !== 'function' ||
    MATRIX_ARGUMENT_FUNCTIONS.has(name) ||
    /^[A-Z]|^cs[A-Z]/.test(name) ||
    typeof (value as { signatures?: unknown }).signatures === 'object' ||
    Object.keys(value).length > 0
  ) {
    return value;
  }
  const fn = value as (...args: unknown[]) => unknown;
  const withArrays = function (this: unknown, ...args: unknown[]): unknown {
    for (let i = 0; i < args.length; i++) args[i] = arrayFormOf(args[i]);
    return fn.apply(this, args);
  };
  Object.defineProperty(withArrays, 'name', { value: fn.name });
  return withArrays;
}

{
  const mwt = factoryScope.mathWithTransform as Record<string, unknown>;
  for (const key of Object.keys(mwt)) {
    const binding = Object.getOwnPropertyDescriptor(mwt, key);
    if (binding !== undefined && 'value' in binding)
      mwt[key] = expressionBinding(key, binding.value);
  }
}

const scopeLayers: ReadonlyArray<Record<string, unknown>> = [
  factoryScope,
  activatedFactories,
  typedFns,
  evaluateConstantsAndOverrides,
  transforms,
];
const scopeNames = new Set(scopeLayers.flatMap((layer) => Object.keys(layer)));
const mathScope: Record<string, unknown> = {};
const unsafeMathScope: Record<string, unknown> = {};
for (const key of scopeNames) {
  for (let i = scopeLayers.length - 1; i >= 0; i--) {
    const layer = scopeLayers[i];
    if (!Object.hasOwn(layer, key)) continue;
    const binding = expressionBinding(key, layer[key]);
    unsafeMathScope[key] = binding;
    if (!EVALUATE_SCOPE_OMIT.has(key)) mathScope[key] = binding;
    break;
  }
}

/**
 * The functions of the native math namespace for `chain` (#1860): every function an
 * expression can call (the factory scope, the activated factories and the typed functions,
 * not the 1-based expression transforms), plus the expression builders that the sandbox keeps
 * out of expressions (`evaluate`, `compile`, `parser`, `reviver`, ...), which a caller may
 * chain like any function. Read on the first `chain(...)` call only, so a bundle that does not
 * import `chain` keeps no reference to it.
 */
export function chainableNamespace(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const layer of [factoryScope, activatedFactories, typedFns] as ReadonlyArray<
    Record<string, unknown>
  >) {
    for (const key of Object.keys(layer)) {
      if (!Object.hasOwn(out, key)) out[key] = layer[key];
    }
  }
  out.evaluate = evaluate;
  out.compile = compileExpr;
  out.compileExpr = compileExpr;
  out.parser = parser;
  out.reviver = reviver;
  out.physicsScope = physicsScope;
  return out;
}

// ---------------------------------------------------------------------------
// Step 2: Reuse parse from index.ts (already built with node constructors)
// ---------------------------------------------------------------------------

/**
 * Parse a math expression string into an AST node.
 * Can be used for inspection or pre-compilation.
 *
 * Reuses the parse function built in index.ts to avoid duplicate
 * typed-function conversion registrations.
 */
export const parse = factoryScope.parse as ReturnType<typeof createParse> &
  Parameters<typeof createEvaluate>[0];

// ---------------------------------------------------------------------------
// Step 3: Create the evaluate function
// ---------------------------------------------------------------------------

/**
 * Literal parsing reads the live config (`number`, `numberFallback`,
 * `precision`, ...) through the overlay-aware view in `factoryScope.config`,
 * so a compiled expression is only reusable under the same config values.
 */
const liveConfig = factoryScope.config as Record<string, unknown> & { precision: number };
function configFingerprint(): string {
  let key = '';
  for (const k in liveConfig) key += k + '=' + String(liveConfig[k]) + ';';
  return key;
}

const preciseConstants: Record<string, () => BigNumber> = {
  e: () => BigNumber.eAt(),
  pi: () => BigNumber.piAt(),
  π: () => BigNumber.piAt(),
  tau: () => BigNumber.piAt().multiply(2),
  phi: () => BigNumber.fromNumber(5).sqrt().add(1).divide(2),
  SQRT2: () => BigNumber.fromNumber(2).sqrt(),
  SQRT1_2: () => BigNumber.fromNumber(0.5).sqrt(),
  LN2: () => BigNumber.ln2At(),
  LN10: () => BigNumber.ln10At(),
  LOG2E: () => BigNumber.fromNumber(1).divide(BigNumber.ln2At()),
  LOG10E: () => BigNumber.fromNumber(1).divide(BigNumber.ln10At()),
};

/** Compute a constant with guard digits under the evaluator's live precision. */
function evaluatePreciseConstant(compute: () => BigNumber): BigNumber {
  const { precision } = liveConfig;
  const saved = BigNumber.config();
  BigNumber.config({ precision: precision + 8 });
  try {
    return compute().roundToPrecision(precision);
  } finally {
    BigNumber.config({ precision: saved.precision });
  }
}

/** The live config and classes the physical constants are built with (see bindLivePhysicalConstants). */
const physicalConstantDeps = {
  config: liveConfig,
  Unit: factoryScope.Unit,
  BigNumber: factoryScope.BigNumber,
} as unknown as Parameters<typeof bindLivePhysicalConstants>[3];

/** Bind built-in constants under the live numeric config while preserving imported overrides. */
function bindNumericConstants(
  scope: Record<string, unknown>,
  imported: Record<string, unknown> = {}
): void {
  for (const [name, precise] of Object.entries(preciseConstants)) {
    if (!Object.hasOwn(scope, name) || Object.hasOwn(imported, name)) continue;
    const number = (evaluateConstantsAndOverrides as Record<string, number>)[name];
    Object.defineProperty(scope, name, {
      configurable: true,
      enumerable: true,
      get: () =>
        liveConfig.number === 'BigNumber' || liveConfig.number === 'bigint'
          ? evaluatePreciseConstant(precise)
          : number,
    });
  }
  bindLivePhysicalConstants(scope, imported, activatedFactories, physicalConstantDeps);
}

bindNumericConstants(mathScope);
bindNumericConstants(unsafeMathScope);
bindNumericConstants(factoryScope.mathWithTransform as Record<string, unknown>);

/**
 * The compiler's host setting for the kind of a matrix literal `[...]` (a symbol, so no
 * expression can name it). A literal is a matrix unless the live config (the process-wide
 * config or a `runWithConfig` overlay) says `matrix: 'Array'`, as the node classes of `parse`
 * decide it and as mathjs does (#1860). The kind is fixed when an expression compiles; the
 * compile cache keys on the config, so a later compile under the other setting does not reuse it.
 */
const MATRIX_LITERALS = Symbol.for('mathts.expression.matrixLiterals');
const matrixLiteralsFollowConfig = (): boolean => liveConfig.matrix !== 'Array';
for (const scope of [mathScope, unsafeMathScope]) {
  Object.defineProperty(scope, MATRIX_LITERALS, { value: matrixLiteralsFollowConfig });
}

const _evaluate = createEvaluate(parse, mathScope, configFingerprint);
const _evaluateUnsafe = createEvaluate(parse, unsafeMathScope, configFingerprint);

type EvaluateRunner = ReturnType<typeof createEvaluate>;
type ExpressionScope = Parameters<typeof _compileExpression>[1];

/** Expression strings in nested arrays, as `evaluate` and `compile` take them (mathjs). */
export type NestedExpressions = ReadonlyArray<string | NestedExpressions>;

/**
 * Apply `one` to every expression string of a collection: each entry of a nested Array, or of a
 * matrix (the result is a matrix of the same kind). Anything else is one expression. Each string
 * goes through `one` exactly as a single string does, so the sandbox sees every entry.
 */
function eachExpression<R>(exprs: unknown, one: (expr: string) => R): unknown {
  if (Array.isArray(exprs)) return exprs.map((e: unknown) => eachExpression(e, one));
  if ((exprs as { isMatrix?: unknown } | null)?.isMatrix === true) {
    return (exprs as BridgeMatrix).map((e) => eachExpression(e, one));
  }
  return one(exprs as string);
}

/**
 * Evaluate with the safe or the unsafe runner of one scope pair. The module-level `evaluate`
 * and the instance evaluator of `createInstanceEvaluator` share this body.
 */
function runEvaluate(
  safeRunner: EvaluateRunner,
  unsafeRunner: EvaluateRunner,
  exprOrExprs: string | NestedExpressions | BridgeMatrix,
  scope: Record<string, unknown> | Scope | undefined,
  options: PhysicsEvaluateOptions | undefined
): unknown {
  const physics = assertPhysicsOptions(options);
  const bound = physics === undefined ? scope : physicsScope(scope, physics);
  const inner = options?.unsafe === true ? { unsafe: true as const } : undefined;
  const runner = options?.unsafe === true ? unsafeRunner : safeRunner;
  // A collection evaluates each string with the same scope (mathjs).
  return eachExpression(exprOrExprs, (expr) => runner(expr, bound, inner));
}

/** A compiled expression: `evaluate(scope?)` runs it. */
export interface CompiledExpressionResult {
  evaluate(scope?: Record<string, unknown> | Scope): unknown;
}

/**
 * Compile in the safe or the unsafe scope of one scope pair. The module-level `compileExpr`
 * and the instance compiler of `createInstanceEvaluator` share this body.
 */
function compileInScope(
  safeScope: ExpressionScope,
  unsafeScope: ExpressionScope,
  expr: string,
  options: PhysicsEvaluateOptions | undefined,
  parseExpression: typeof parse = parse
): CompiledExpressionResult {
  const compiled = _compileExpression(
    parseExpression,
    options?.unsafe === true ? unsafeScope : safeScope,
    expr,
    options?.unsafe === true ? { unsafe: true } : undefined
  );
  const physics = assertPhysicsOptions(options);
  if (physics === undefined) return compiled;
  return {
    evaluate(scope?: Record<string, unknown> | Scope): unknown {
      return compiled.evaluate(physicsScope(scope, physics));
    },
  };
}

/**
 * Exact elementary charge (CODATA / 2019 SI), in coulombs.
 * Physics scopes bind `e0`, not bare `e`.
 */
const ELEMENTARY_CHARGE_COULOMB = 1.602176634e-19;

/** A fresh Unit so a caller cannot mutate the shared constant. */
function elementaryChargeUnit(): UnitInstance {
  return new Unit(ELEMENTARY_CHARGE_COULOMB, 'C');
}

/**
 * How {@link physicsScope} binds elementary charge (`e0`).
 *
 * `unit` is a `Unit` of `1.602176634e-19 C`. `scalar` is that same SI
 * magnitude as a plain number, so `1 - e0^2` is ordinary arithmetic.
 */
export type PhysicsCharge = 'unit' | 'scalar';

/**
 * Options for {@link evaluate}, {@link compileExpr}, and {@link parser}.
 */
export interface PhysicsEvaluateOptions {
  /**
   * When `true`, disables the pre-compile AST validator.
   * Only opt out when the host is providing trusted, hand-authored input.
   */
  unsafe?: boolean;
  /**
   * Opt-in physics constant bindings (CODATA units on `e0`, `G`, `c`, `hbar`, …).
   *
   * Bare `e` stays Euler's number; use `e0` or `elementaryCharge` for the
   * elementary charge. Pass `charge: 'scalar'` so `e0` is the plain SI
   * magnitude for dimensionless formulas such as `1 - e0^2`.
   * Default `false`: only the usual math scope applies, where `G`, `c`, and `hbar`
   * read as the units gauss, speed of light, and hectobar. With `true`, they read as
   * the constants, so `5 G to T` and `1 hbar to Pa` no longer work.
   */
  physics?: boolean;
  /**
   * Binding of `e0` when {@link physics} is `true`. Default `'unit'`.
   * Setting this without `physics: true` throws.
   */
  charge?: PhysicsCharge;
}

/** Options for {@link physicsScope}. */
export interface PhysicsScopeOptions {
  /** Default `'unit'`. `'scalar'` binds the SI magnitude instead of a Unit on `e0`. */
  charge?: PhysicsCharge;
}

function isMapScope(scope: object): scope is Scope {
  const candidate = scope as Partial<Scope>;
  return (
    typeof candidate.has === 'function' &&
    typeof candidate.get === 'function' &&
    typeof candidate.set === 'function'
  );
}

function physicsBinding(charge: PhysicsCharge | undefined): UnitInstance | number {
  return charge === 'scalar' ? ELEMENTARY_CHARGE_COULOMB : elementaryChargeUnit();
}

const PHYSICS_SCOPE_KEYS = ['e0', 'elementaryCharge', 'G', 'c', 'hbar'] as const;

type PhysicsScopeKey = (typeof PHYSICS_SCOPE_KEYS)[number];

function defaultPhysicsBindings(
  charge: PhysicsCharge | undefined
): Record<PhysicsScopeKey, unknown> {
  const factories = activatedFactories as Record<string, unknown>;
  return {
    e0: physicsBinding(charge),
    elementaryCharge: factories.elementaryCharge,
    G: factories.gravitationConstant,
    c: factories.speedOfLight,
    hbar: factories.reducedPlanckConstant,
  };
}

function mergePhysicsIntoRecord(
  scope: Record<string, unknown>,
  bindings: Record<PhysicsScopeKey, unknown>
): Record<string, unknown> {
  return { ...bindings, ...scope };
}

/**
 * Scope with CODATA physics constants (`e0`, `G`, `c`, `hbar`, …).
 *
 * This is how to read `G`, `c` and `hbar` as the constants: the default scope reads them as
 * the units gauss, speed of light and hectobar (`evaluate('G')` is the unit gauss).
 * Bare `e` is **not** rebound — it remains Euler's number on the math scope.
 * Pass the result as `evaluate`'s scope, or use `{ physics: true }`.
 * Explicit entries on `scope` win for each constant key.
 */
export function physicsScope(
  scope?: Record<string, unknown> | Scope,
  options?: PhysicsScopeOptions
): Record<string, unknown> | Scope {
  const bindings = defaultPhysicsBindings(options?.charge);
  if (scope == null) return { ...bindings };
  if (isMapScope(scope)) {
    return {
      has(key: string): boolean {
        return (bindings as Record<string, unknown>)[key] !== undefined || scope.has(key);
      },
      get(key: string): unknown {
        if (scope.has(key)) return scope.get(key);
        const bound = (bindings as Record<string, unknown>)[key];
        return bound === undefined ? scope.get(key) : bound;
      },
      set(key: string, value: unknown): void {
        scope.set(key, value);
      },
    };
  }
  return mergePhysicsIntoRecord(scope, bindings);
}

/**
 * Validate `evaluate`'s `physics` and `charge` options.
 *
 * @param options - The options that `evaluate` received.
 * @returns The scope options for the elementary-charge binding, or `undefined` when `physics` is off.
 * @throws TypeError - When `charge` is not `'unit'` or `'scalar'`, or is set without `physics`.
 */
function assertPhysicsOptions(options?: PhysicsEvaluateOptions): PhysicsScopeOptions | undefined {
  if (options?.charge !== undefined && options.charge !== 'unit' && options.charge !== 'scalar') {
    throw new TypeError('charge must be "unit" or "scalar"');
  }
  if (options?.physics !== true) {
    if (options?.charge !== undefined) {
      throw new TypeError('charge requires { physics: true }');
    }
    return undefined;
  }
  return { charge: options.charge ?? 'unit' };
}

/**
 * Evaluate a math expression string against the full activated math scope.
 *
 * In the default scope, a short symbol that names a unit reads as that unit: `G` is the
 * gauss, `hbar` is the hectobar (bar with the prefix `h`), `c` is the speed of light as a
 * unit (as in `GeV/c^2`), and `h` is the hour. `5 G to T` and `1 hbar to Pa` depend on
 * that reading, so the default does not bind these letters to constants. Use
 * `{ physics: true }` (or {@link physicsScope}) to bind `G`, `c`, `hbar`, `e0`, and
 * `elementaryCharge` to the CODATA constants. The long names (`gravitationConstant`,
 * `speedOfLight`, `reducedPlanckConstant`, ...) are in the default scope.
 *
 * @param expr - Expression string (e.g., '2 + 3', 'sin(pi/2)', 'x^2')
 * @param scope - Optional variable bindings (e.g., { x: 3 })
 * @param options - Optional flags. `{ physics: true }` adds CODATA physics constants.
 * @returns The result of evaluating the expression
 *
 * @example
 * ```ts
 * evaluate('2 + 3');                              // 5
 * evaluate('sin(pi / 2)');                        // 1
 * evaluate('x^2 + 1', { x: 3 });                  // 10
 * evaluate('e');                                  // Euler's number
 * evaluate('e0', undefined, { physics: true });   // 1.602176634e-19 C
 * evaluate('e0', undefined, { physics: true, charge: 'scalar' }); // 1.602176634e-19
 * evaluate('1 - e0^2', undefined, { physics: true, charge: 'scalar' }); // near 1
 * evaluate('exp(1)', undefined, { physics: true }); // Euler's number
 * evaluate([['1 + 1'], ['x']], { x: 3 });          // [[2], [3]]: each string, one scope
 * ```
 */
export function evaluate(
  expr: string,
  scope?: Record<string, unknown> | Scope,
  options?: PhysicsEvaluateOptions
): number;
export function evaluate(
  exprs: string[],
  scope?: Record<string, unknown> | Scope,
  options?: PhysicsEvaluateOptions
): number[];
/** Nested arrays of expressions give nested arrays of results. */
export function evaluate(
  exprs: NestedExpressions,
  scope?: Record<string, unknown> | Scope,
  options?: PhysicsEvaluateOptions
): unknown[];
/** A matrix of expressions gives a matrix of results. */
export function evaluate(
  exprs: BridgeMatrix,
  scope?: Record<string, unknown> | Scope,
  options?: PhysicsEvaluateOptions
): BridgeMatrix;
/** Implementation signature of the overloads above; the documented contract is on the first overload. */
export function evaluate(
  exprOrExprs: string | NestedExpressions | BridgeMatrix,
  scope?: Record<string, unknown> | Scope,
  options?: PhysicsEvaluateOptions
): number | unknown[] | BridgeMatrix {
  return runEvaluate(_evaluate, _evaluateUnsafe, exprOrExprs, scope, options) as
    number | unknown[] | BridgeMatrix;
}

/**
 * Compile a math expression into a reusable CompiledExpression.
 *
 * More efficient than `evaluate` when the same expression is evaluated
 * many times with different variable bindings. An Array (nested or not) or a matrix of
 * expression strings compiles each string, as `evaluate` evaluates each one, and gives the
 * collection of compiled expressions in the same container.
 *
 * @param expr - Expression string to compile, or a collection of them
 * @param options - Optional flags. `{ physics: true }` adds CODATA physics constants.
 * @returns CompiledExpression with an evaluate(scope?) method, or the collection of them
 *
 * @example
 * ```ts
 * const compiled = compileExpr('x^2 + y');
 * compiled.evaluate({ x: 2, y: 1 }); // 5
 * compiled.evaluate({ x: 3, y: 2 }); // 11
 * compileExpr('e0', { physics: true }).evaluate(); // 1.602176634e-19 C
 * compileExpr('1 - e0^2', { physics: true, charge: 'scalar' }).evaluate(); // near 1
 * compileExpr(['2', '3 + 1']).map((c) => c.evaluate()); // [2, 4]
 * ```
 */
export function compileExpr(exprs: BridgeMatrix, options?: PhysicsEvaluateOptions): BridgeMatrix;
/** Nested arrays of expressions give nested arrays of compiled expressions. */
export function compileExpr(exprs: NestedExpressions, options?: PhysicsEvaluateOptions): unknown[];
/** One expression string gives one compiled expression. */
export function compileExpr(
  expr: string,
  options?: PhysicsEvaluateOptions
): CompiledExpressionResult;
/** Implementation signature of the overloads above. */
export function compileExpr(
  expr: string | NestedExpressions | BridgeMatrix,
  options?: PhysicsEvaluateOptions
): CompiledExpressionResult | unknown[] | BridgeMatrix {
  return eachExpression(expr, (one) => compileInScope(mathScope, unsafeMathScope, one, options)) as
    CompiledExpressionResult | unknown[] | BridgeMatrix;
}

// ---------------------------------------------------------------------------
// Stateful parser (EXPANSION_PLAN W9; the Parser class, audit work package 7)
// ---------------------------------------------------------------------------

/** The evaluate a native `Parser` runs: this module's `evaluate`, with the parser's options. */
function parserEvaluate(
  expr: string | string[],
  scope?: Map<string, unknown>,
  options?: Readonly<Record<string, unknown>>
): unknown {
  return runEvaluate(
    _evaluate,
    _evaluateUnsafe,
    expr,
    scope,
    options as PhysicsEvaluateOptions | undefined
  );
}

/**
 * The native `Parser` class: a scope `Map` of variables and functions with `evaluate` (a
 * string or an array of strings), `get`, `getAll`, `getAllAsMap`, `set`, `remove`, `clear`,
 * `toJSON` and the static `fromJSON`, as in mathjs. `parser(options)` returns an instance.
 *
 * The parser evaluates with this package's `evaluate`, so it is sandboxed by default:
 * assignment (`x = 3`) and function definitions (`f(x) = x^2`) throw a `Security:` error.
 * The opt-out is per parser, `new Parser({ unsafe: true })` or `parser({ unsafe: true })`,
 * never per call. `toJSON` does not write the options, and `Parser.fromJSON` builds a parser
 * with the default policy: its variables are set by name (a name such as `__proto__` is a
 * plain key of the scope `Map`), and each serialized function must be one function
 * definition whose body passes the sandbox; it is compiled against the sandboxed namespace.
 *
 * @example
 * ```ts
 * const p = new Parser();
 * p.set('x', 3);
 * p.evaluate('x^2'); // 9
 * const q = new Parser({ unsafe: true });
 * q.evaluate('f(x) = x^2');
 * Parser.fromJSON(JSON.parse(JSON.stringify(q))).evaluate('f(3)'); // 9
 * ```
 */
export const Parser: ParserConstructor = /* #__PURE__ */ createParserClass({
  evaluate: parserEvaluate,
  parse,
  reviveFunction: (source: string, scope: Map<string, unknown>): unknown =>
    reviveFunctionDefinition(parse, mathScope, source, scope),
} as unknown as Parameters<typeof createParserClass>[0]);

/**
 * The instance type `parser()` returns: a {@link Parser} whose `scope` is the variables
 * `Map`. The scope is also typed as a record of `unknown` (true of any object: a property
 * read gives `unknown`), so code typed against the earlier plain-object parser, whose
 * `scope` was a record, still compiles.
 */
export type ParserScopeInstance = ParserInstance & {
  readonly scope: Map<string, unknown> & Record<string, unknown>;
};

/**
 * A stateful parser with a retained scope: an instance of {@link Parser}. Variables persist
 * across `evaluate` calls.
 *
 * By default the parser is sandboxed like {@link evaluate}: assignment (`x = 5`) and function
 * definitions throw a `Security:` error, so manage retained state with `set` / `get`. Pass
 * `{ unsafe: true }` to this call to build a parser that allows them; the choice holds for
 * every `evaluate` of that parser.
 *
 * @param options - Optional flags for every evaluate of the parser. `{ unsafe: true }` allows
 *   assignment and function definitions; `{ physics: true }` binds the physics constants.
 * @example
 * ```ts
 * const p = parser();
 * p.set('x', 3);
 * p.evaluate('x^2');               // 9
 * p.set('y', p.evaluate('x + 1')); // retain a computed value
 * p.get('y');                      // 4
 * p.getAll();                      // { x: 3, y: 4 }
 * parser({ unsafe: true }).evaluate('a = 2'); // 2
 * parser({ physics: true }).evaluate('exp(1)'); // Euler's number
 * ```
 */
export function parser(options?: PhysicsEvaluateOptions): ParserScopeInstance {
  const own: PhysicsEvaluateOptions | undefined =
    options?.physics === true || options?.unsafe === true || options?.charge !== undefined
      ? { physics: options?.physics, unsafe: options?.unsafe, charge: options?.charge }
      : undefined;
  return new Parser(own as Readonly<Record<string, unknown>> | undefined) as ParserScopeInstance;
}

// ---------------------------------------------------------------------------
// JSON reviver / replacer (EXPANSION_PLAN W9)
// ---------------------------------------------------------------------------

export { replacer } from '../utils/json-replacer.js';

/**
 * The classes whose JSON {@link reviver} turns back into instances through their static
 * `fromJSON`: the AST node classes that this package's `parse` builds (default policy; a
 * revived tree compiles against the sandboxed expression namespace, exactly as a parsed
 * one) and the `ResultSet` of a block. A lookup goes through `Object.hasOwn`, so a tag such
 * as `constructor` or `__proto__` names no class and the value stays as it is. A parser
 * revives with `Parser.fromJSON` (its variables through this reviver). `Parser` and `Chain`
 * are not revived here: the compat reviver delegates every tag it does not wrap to this
 * function, and an instance must revive its own `Parser` and `Chain` (#1782, #1786).
 */
const REVIVABLE_CLASSES: Readonly<Record<string, { fromJSON(json: unknown): unknown }>> =
  /* #__PURE__ */ (() => {
    const classes: Record<string, { fromJSON(json: unknown): unknown }> = Object.create(null);
    const scope = factoryScope as Record<string, unknown>;
    for (const name of [
      'AccessorNode',
      'ArrayNode',
      'AssignmentNode',
      'BlockNode',
      'ConditionalNode',
      'ConstantNode',
      'FunctionAssignmentNode',
      'FunctionNode',
      'IndexNode',
      'ObjectNode',
      'OperatorNode',
      'ParenthesisNode',
      'RangeNode',
      'RelationalNode',
      'SymbolNode',
      'ResultSet',
    ]) {
      const cls = scope[name] as { fromJSON?: unknown } | undefined;
      if (typeof cls?.fromJSON === 'function') {
        classes[name] = cls as { fromJSON(json: unknown): unknown };
      }
    }
    return classes;
  })();

/**
 * `JSON.parse` reviver that reconstructs `Complex`, `Fraction`, `BigNumber`, `Unit`, `Range`,
 * matrices (with their `datatype` when the JSON has one),
 * bigint values and non-finite numbers tagged by {@link replacer} / the types' own `toJSON()`,
 * and the expression classes: every AST node class and `ResultSet`. The type tag is read
 * under the key `mathts` and under the mathjs key `mathjs`.
 *
 * A revived node tree is built from the node classes of this package's `parse`, so it is the
 * tree `parse` would give: `node.evaluate()` compiles against the sandboxed expression
 * namespace and the default member-access rules. A parser revives with
 * `Parser.fromJSON(JSON.parse(text, reviver))`, with the default policy.
 *
 * @example
 * ```ts
 * const node = JSON.parse(JSON.stringify(parse('2 + x')), reviver);
 * node.evaluate({ x: 3 }); // 5
 * ```
 */
export function reviver(_key: string, value: unknown): unknown {
  const tag = readJsonTypeTag(value);
  if (tag !== undefined) {
    const tagged = value as Record<string, unknown>;
    if (Object.hasOwn(REVIVABLE_CLASSES, tag)) return REVIVABLE_CLASSES[tag].fromJSON(tagged);
    switch (tag) {
      case 'Complex':
        return Complex.fromJSON(tagged as unknown as { re: number; im: number });
      case 'Fraction':
        return Fraction.fromJSON(tagged as unknown as { n: string; d: string });
      case 'Range':
        // core's Range: start, end and step were revived first (a BigNumber stays one).
        return Range.fromJSON(tagged as unknown as Parameters<typeof Range.fromJSON>[0]);
      case 'Unit':
        return Unit.fromJSON(tagged as unknown as Parameters<typeof Unit.fromJSON>[0]);
      case 'BigNumber':
        return BigNumber.fromJSON({
          value: typeof tagged.value === 'string' ? tagged.value : String(tagged.value),
        });
      case 'DenseMatrix': {
        const Ctor = factoryScope.DenseMatrix as new (data: {
          data: unknown;
          size: number[];
          datatype?: unknown;
        }) => unknown;
        const data = tagged.data;
        const size = Array.isArray(tagged.size) ? (tagged.size as number[]) : [];
        // The datatype is kept when the JSON carries one (the constructor reads it).
        return new Ctor({ data, size, datatype: tagged.datatype });
      }
      case 'SparseMatrix': {
        const Ctor = factoryScope.SparseMatrix as new (data: {
          values: unknown;
          index: unknown;
          ptr: unknown;
          size: unknown;
          datatype?: unknown;
        }) => unknown;
        return new Ctor({
          values: tagged.values,
          index: tagged.index,
          ptr: tagged.ptr,
          size: tagged.size,
          datatype: tagged.datatype,
        });
      }
      case 'number':
        if (tagged.value === 'Infinity') return Infinity;
        if (tagged.value === '-Infinity') return -Infinity;
        if (tagged.value === 'NaN') return NaN;
        return Number(tagged.value);
      case 'bigint':
        if (typeof tagged.value === 'string') return BigInt(tagged.value);
        break;
    }
  }
  return value;
}

function scrubImportedExpressionScope(imported: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...imported };
  for (const key of EVALUATE_SCOPE_OMIT) {
    delete out[key];
  }
  return out;
}

/**
 * The safe scope of an instance: the math scope without the `hidden` names, then the
 * imported names. An imported name in `hidden` resolves.
 */
function buildScopedMathNamespace(
  imported: Record<string, unknown>,
  hidden: ReadonlySet<string>
): Record<string, unknown> {
  const base: Record<string, unknown> = {};
  for (const key of Object.keys(mathScope)) {
    if (!hidden.has(key)) base[key] = Object.getOwnPropertyDescriptor(mathScope, key)?.value;
  }
  const scoped = omitEvaluateInternals({ ...base, ...scrubImportedExpressionScope(imported) });
  bindNumericConstants(scoped, imported);
  return scoped;
}

function buildUnsafeScopedMathNamespace(
  imported: Record<string, unknown>,
  hidden: ReadonlySet<string>
): Record<string, unknown> {
  const scoped = buildScopedMathNamespace(imported, hidden);
  for (const key of EVALUATE_SCOPE_OMIT) {
    if (!hidden.has(key) && Object.hasOwn(unsafeMathScope, key)) {
      scoped[key] = unsafeMathScope[key];
    }
  }
  return scoped;
}

/**
 * Evaluate/compile pair that closes over per-instance imports (compat `math.import`).
 * Denylisted symbols cannot be reached from safe evaluate, even if import tries to
 * override them.
 *
 * @param importedExpressionScope - The names that the instance imported.
 * @param hiddenNames - Names of the math scope that the instance does not resolve
 *   (compat hides the internal names of the functions namespace, #1216). An imported
 *   name resolves even when it is in this list. Default: none.
 * @param matrixLiterals - Whether the host enables Matrix literals according to its live config.
 * @param constants - Optional live reads of the host's built-in constants.
 * @param compatSyntax - Use the mathjs tokenizer for this instance.
 * @param decimalLiteral - Convert parsed BigNumber literals to the host decimal type.
 */
export function createInstanceEvaluator(
  importedExpressionScope: Record<string, unknown>,
  hiddenNames: Iterable<string> = [],
  matrixLiterals = false,
  constants: Readonly<Record<string, () => unknown>> = {},
  compatSyntax = false,
  decimalLiteral?: (value: unknown) => unknown,
  /**
   * Optional expression-only names for the unsafe scope (compat `create(all)`).
   * Ignored unless the caller passes them; native evaluate is unchanged.
   */
  expressionUnsafeBindings?: Record<string, unknown>
): {
  evaluate: typeof evaluate;
  compile: typeof compileExpr;
  parse: typeof parse;
} {
  const hidden: ReadonlySet<string> = new Set(hiddenNames);
  const safeScope = buildScopedMathNamespace(importedExpressionScope, hidden);
  const unsafeScope = buildUnsafeScopedMathNamespace(importedExpressionScope, hidden);
  if (expressionUnsafeBindings) {
    for (const [key, value] of Object.entries(expressionUnsafeBindings)) {
      if (EVALUATE_SCOPE_OMIT.has(key) && !hidden.has(key)) {
        unsafeScope[key] = value;
      }
    }
  }
  // Node.compile uses the factory transforms (including one-based indexing).
  // Overlay the same instance bindings without replacing its other operators.
  const parseScope = omitEvaluateInternals({
    ...(factoryScope.mathWithTransform as Record<string, unknown>),
    ...scrubImportedExpressionScope(importedExpressionScope),
  });
  for (const key of hidden) {
    if (!Object.hasOwn(importedExpressionScope, key)) delete parseScope[key];
  }
  for (const [name, get] of Object.entries(constants)) {
    if (
      EVALUATE_SCOPE_OMIT.has(name) ||
      hidden.has(name) ||
      Object.hasOwn(importedExpressionScope, name)
    ) {
      continue;
    }
    const descriptor = { enumerable: true, get };
    Object.defineProperty(safeScope, name, descriptor);
    Object.defineProperty(unsafeScope, name, descriptor);
    Object.defineProperty(parseScope, name, descriptor);
  }
  if (matrixLiterals) {
    Object.defineProperty(safeScope, MATRIX_LITERALS, { value: matrixLiteralsFollowConfig });
    Object.defineProperty(unsafeScope, MATRIX_LITERALS, { value: matrixLiteralsFollowConfig });
  }
  const scopedParse = activatedFactories.factory_compatBridge.createScopedParse(
    parseScope,
    compatSyntax,
    decimalLiteral
  );
  const safeEvaluate = createEvaluate(scopedParse, safeScope, configFingerprint);
  const unsafeEvaluate = createEvaluate(scopedParse, unsafeScope, configFingerprint);

  function evaluateBound(
    exprOrExprs: string | NestedExpressions | BridgeMatrix,
    scope?: Record<string, unknown> | Scope,
    options?: PhysicsEvaluateOptions
  ): unknown {
    return runEvaluate(safeEvaluate, unsafeEvaluate, exprOrExprs, scope, options);
  }

  function compileBound(
    expr: string | NestedExpressions | BridgeMatrix,
    options?: PhysicsEvaluateOptions
  ): unknown {
    return eachExpression(expr, (one) =>
      compileInScope(safeScope, unsafeScope, one, options, scopedParse)
    );
  }

  return {
    evaluate: evaluateBound as typeof evaluate,
    compile: compileBound as typeof compileExpr,
    parse: scopedParse,
  };
}
