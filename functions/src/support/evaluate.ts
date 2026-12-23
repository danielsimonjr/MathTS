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
  createMeanTransform,
  createStdTransform,
  createVarianceTransform,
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
  isMatrix,
} from '@danielsimonjr/mathts-core';
import { isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';

/** Map-like scope accepted by the expression compiler. */
interface Scope {
  has(key: string): boolean;
  get(key: string): unknown;
  set(key: string, value: unknown): void;
}

import { readJsonTypeTag } from '@danielsimonjr/mathts-core/internal';
import { bindLivePhysicalConstants } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  factoryScope,
  matrixWithNumber,
  nativeRoundingResult,
} from '@danielsimonjr/mathts-arithmetic/internal';
import { type BridgeMatrix } from '@danielsimonjr/mathts-matrix/internal';
import * as activatedFactories from '../factories/index.js';
import { expressionTransforms as transforms } from '../factories/transform-registry.js';
import * as typedFns from '../typed/expression-eval-barrel.js';
import { runWithConfig } from './config-api.js';
import { expressionBindings, isNamespaceObject } from './expression-capabilities.js';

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

/** Preserve the rounding factory's expression semantics and restore native matrix results. */
function withNativeMatrixRounding(factory: unknown) {
  return new Proxy(factory as (...args: unknown[]) => unknown, {
    apply(target, receiver, args) {
      const result = Reflect.apply(target, receiver, args);
      const operand = args.length === 2 ? matrixWithNumber(args[0], args[1]) : undefined;
      return operand ? nativeRoundingResult(result, operand) : result;
    },
  });
}

const evaluateConstantsAndOverrides: Record<string, unknown> = {
  ceil: withNativeMatrixRounding(factoryScope.ceil),
  floor: withNativeMatrixRounding(factoryScope.floor),
  fix: withNativeMatrixRounding(factoryScope.fix),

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
  for (const key of EVALUATE_SCOPE_OMIT) delete transforms[key];
  // Native statistics support options such as { ddof } and { skipNaN }. Preserve the
  // factory transform for its existing signatures and use the native transform only when
  // the final argument is an options object.
  for (const [name, create] of [
    ['mean', createMeanTransform],
    ['std', createStdTransform],
    ['variance', createVarianceTransform],
  ] as const) {
    const native = create({
      typed: factoryScope.typed,
      mean: typedFns.mean,
      std: typedFns.std,
      variance: typedFns.variance,
    });
    const original = transforms[name] as (...args: unknown[]) => unknown;
    transforms[name] = new Proxy(original, {
      apply(target, receiver, args: unknown[]): unknown {
        if (args.length >= 2 && args.length <= 3) {
          const last = args[args.length - 1];
          const prototype =
            last !== null && typeof last === 'object' ? Object.getPrototypeOf(last) : undefined;
          if (prototype === Object.prototype || prototype === null) {
            const first = args[0];
            const collection =
              Array.isArray(first) ||
              ArrayBuffer.isView(first) ||
              isMatrix(first) ||
              isDenseMatrix(first) ||
              isSparseMatrix(first);
            if (collection) {
              return Reflect.apply(native as (...values: unknown[]) => unknown, receiver, args);
            }
          }
        }
        return Reflect.apply(target, receiver, args);
      },
    });
    // Native parse nodes and inline map/filter callbacks close over this scope.
    mwt[name] = transforms[name];
  }
  // The NumPy names of max and min (#1609) take the same one-based dimension.
  mwt.amax = transforms.amax = transforms.max;
  mwt.amin = transforms.amin = transforms.min;
  // Same object Node.compile and inline map/filter callbacks close over.
  for (const key of EVALUATE_SCOPE_OMIT) delete mwt[key];
  // A namespace in it would hand the deleted names back (`math.parse`).
  for (const key of Object.keys(mwt)) if (isNamespaceObject(mwt[key])) delete mwt[key];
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
      if (key.startsWith('factory_')) continue;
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
  phi: () => new BigNumber(5).sqrt().add(1).divide(2),
  SQRT2: () => new BigNumber(2).sqrt(),
  SQRT1_2: () => new BigNumber(0.5).sqrt(),
  LN2: () => BigNumber.ln2At(),
  LN10: () => BigNumber.ln10At(),
  LOG2E: () => new BigNumber(1).divide(BigNumber.ln2At()),
  LOG10E: () => new BigNumber(1).divide(BigNumber.ln10At()),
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
type PhysicalDeps = Parameters<typeof bindLivePhysicalConstants>[3];
const physicalConstantDeps: PhysicalDeps = {
  config: factoryScope.config as PhysicalDeps['config'],
  Unit: factoryScope.Unit as PhysicalDeps['Unit'],
  BigNumber: factoryScope.BigNumber as PhysicalDeps['BigNumber'],
};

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

/** Whether an expression reads the name as a unit when nothing else has it. */
function isUnitName(name: string): boolean {
  return (factoryScope.Unit as { isValuelessUnit(name: string): boolean }).isValuelessUnit(name);
}

/** Prepare the scope of compiled nodes and map/filter callbacks: a unit wins over a constant. */
function bindCompileScope(scope: Record<string, unknown>): void {
  for (const [name, value] of Object.entries(scope)) {
    if (typeof value !== 'function' && isUnitName(name)) delete scope[name];
  }
  bindNumericConstants(scope);
}

bindCompileScope(factoryScope.mathWithTransform as Record<string, unknown>);

/**
 * The compiler's host setting for the kind of a matrix literal `[...]` (a symbol, so no
 * expression can name it). A literal is a matrix unless the live config (the process-wide
 * config or a `runWithConfig` overlay) says `matrix: 'Array'`, as the node classes of `parse`
 * decide it and as mathjs does (#1860). The kind is fixed when an expression compiles; the
 * compile cache keys on the config, so a later compile under the other setting does not reuse it.
 */
const MATRIX_LITERALS = Symbol.for('mathts.expression.matrixLiterals');
const matrixLiteralsFollowConfig = (): boolean => liveConfig.matrix !== 'Array';

type EvaluateRunner = ReturnType<typeof createEvaluate>;

/** The merged expression namespaces and their evaluators, built on first use (#2682 PR 13). */
interface ExpressionScopes {
  /**
   * The sandboxed namespace: every scope layer minus `EVALUATE_SCOPE_OMIT`, and minus the
   * bindings that reach past math values and stateless functions (`expressionBindings`).
   */
  readonly safe: Record<string, unknown>;
  /** The namespace of the `{ unsafe: true }` paths: every scope layer. */
  readonly unsafe: Record<string, unknown>;
  readonly evaluate: EvaluateRunner;
  readonly evaluateUnsafe: EvaluateRunner;
}

let expressionScopesCache: ExpressionScopes | undefined;

/** The functions that the denylist holds back, from every layer. No getter of a layer runs. */
function deniedFunctions(layers: ReadonlyArray<Record<string, unknown>>): Set<unknown> {
  const denied = new Set<unknown>();
  for (const layer of layers) {
    for (const key of EVALUATE_SCOPE_OMIT) {
      const value: unknown = Object.getOwnPropertyDescriptor(layer, key)?.value;
      if (typeof value === 'function') denied.add(value);
    }
  }
  return denied;
}

/**
 * Merge `scopeLayers` (later layers win) into the safe and unsafe namespaces, bind the live
 * numeric and physical constants and the matrix-literal host setting, and build both
 * evaluators. The work runs on the first evaluate/compile/parser/reviver call instead of at
 * module load, so importing this module does not copy the whole namespace (#2671).
 */
function expressionScopes(): ExpressionScopes {
  if (expressionScopesCache) return expressionScopesCache;
  // Record owners first so shadowed getters never run. Map preserves first insertion order.
  const scopeLayers: Record<string, unknown>[] = [
    factoryScope,
    activatedFactories,
    typedFns,
    evaluateConstantsAndOverrides,
    transforms,
  ];
  const owners = new Map<string, Record<string, unknown>>();
  for (const layer of scopeLayers) {
    for (const key of Object.keys(layer)) owners.set(key, layer);
  }
  const unsafeMathScope: Record<string, unknown> = {};
  for (const [key, owner] of owners) {
    const value = owner[key];
    // `1 slug` is a mass: the unit wins over a physical constant of the same name.
    if (typeof value !== 'function' && isUnitName(key)) continue;
    unsafeMathScope[key] = value;
  }
  const mathScope = expressionBindings(
    omitEvaluateInternals(unsafeMathScope),
    deniedFunctions(scopeLayers)
  );
  bindNumericConstants(mathScope);
  bindNumericConstants(unsafeMathScope);
  for (const scope of [mathScope, unsafeMathScope]) {
    Object.defineProperty(scope, MATRIX_LITERALS, { value: matrixLiteralsFollowConfig });
  }
  expressionScopesCache = {
    safe: mathScope,
    unsafe: unsafeMathScope,
    evaluate: createEvaluate(parse, mathScope, configFingerprint),
    evaluateUnsafe: createEvaluate(parse, unsafeMathScope, configFingerprint),
  };
  return expressionScopesCache;
}
type ExpressionScope = Parameters<typeof _compileExpression>[1];

/** The namespace that sandboxed expressions resolve against. A worksheet takes a copy of it. */
export function sandboxedNamespace(): Record<string, unknown> {
  return expressionScopes().safe;
}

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

/** The policy flags for the expression package, or `undefined` for the default policy. */
function policyOf(
  options: PhysicsEvaluateOptions | undefined
): { unsafe: true } | { definitions: true } | undefined {
  if (options?.unsafe === true) return { unsafe: true };
  return options?.definitions === true ? { definitions: true } : undefined;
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
  const digits = options?.digits;
  if (digits !== undefined) {
    if (typeof digits !== 'number' || !Number.isInteger(digits) || digits < 1) {
      throw new RangeError('evaluate: digits must be a positive integer');
    }
  }
  const bound = physics === undefined ? scope : physicsScope(scope, physics);
  const inner = policyOf(options);
  const runner = options?.unsafe === true ? unsafeRunner : safeRunner;
  // A collection evaluates each string with the same scope (mathjs).
  const exec = () => eachExpression(exprOrExprs, (expr) => runner(expr, bound, inner));
  if (digits !== undefined) {
    return runWithConfig({ number: 'BigNumber', precision: digits }, exec);
  }
  return exec();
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
    policyOf(options)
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
   * When `true`, the sandbox also takes definitions: `x = 2`, `A[1] = 2`, `f(x) = x^2` and
   * blocks of them, which write into the scope. The other rules of the sandbox stay.
   */
  definitions?: boolean;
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
  /**
   * Per-call arbitrary-precision decimal digits (analogous to Mathematica `N[expr, digits]`).
   * Evaluates under a synchronous `{ number: 'BigNumber', precision: digits }` overlay
   * without mutating global config. Must be a positive integer.
   */
  digits?: number;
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
  const { evaluate: run, evaluateUnsafe } = expressionScopes();
  return runEvaluate(run, evaluateUnsafe, exprOrExprs, scope, options) as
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
  const { safe, unsafe } = expressionScopes();
  return eachExpression(expr, (one) => compileInScope(safe, unsafe, one, options)) as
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
  const { evaluate: run, evaluateUnsafe } = expressionScopes();
  return runEvaluate(
    run,
    evaluateUnsafe,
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
    reviveFunctionDefinition(parse, expressionScopes().safe, source, scope),
} as Parameters<typeof createParserClass>[0]);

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
 * `{ definitions: true }` to this call to build a parser that allows them and stays sandboxed;
 * the choice holds for every `evaluate` of that parser. `{ unsafe: true }` has no sandbox.
 *
 * @param options - Optional flags for every evaluate of the parser. `{ definitions: true }`
 *   allows assignment and function definitions; `{ physics: true }` binds the physics constants.
 * @example
 * ```ts
 * const p = parser();
 * p.set('x', 3);
 * p.evaluate('x^2');               // 9
 * p.set('y', p.evaluate('x + 1')); // retain a computed value
 * p.get('y');                      // 4
 * p.getAll();                      // { x: 3, y: 4 }
 * parser({ definitions: true }).evaluate('a = 2'); // 2
 * parser({ physics: true }).evaluate('exp(1)'); // Euler's number
 * ```
 */
export function parser(options?: PhysicsEvaluateOptions): ParserScopeInstance {
  const own: PhysicsEvaluateOptions | undefined =
    options?.physics === true ||
    options?.unsafe === true ||
    options?.definitions === true ||
    options?.charge !== undefined
      ? {
          physics: options?.physics,
          unsafe: options?.unsafe,
          definitions: options?.definitions,
          charge: options?.charge,
        }
      : undefined;
  return new Parser(own as Readonly<Record<string, unknown>> | undefined) as ParserScopeInstance;
}

// ---------------------------------------------------------------------------
// JSON reviver / replacer (EXPANSION_PLAN W9)
// ---------------------------------------------------------------------------

export { replacer } from '@danielsimonjr/mathts-core/factory-substrate';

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
      'Index',
      'ImmutableDenseMatrix',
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
        return Complex.fromJSON(tagged as { re: number; im: number });
      case 'Fraction':
        return Fraction.fromJSON(tagged as { n: string; d: string });
      case 'Range':
        // core's Range: start, end and step were revived first (a BigNumber stays one).
        return Range.fromJSON(tagged as Parameters<typeof Range.fromJSON>[0]);
      case 'Unit':
        return Unit.fromJSON(tagged as Parameters<typeof Unit.fromJSON>[0]);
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
  const mathScope = expressionScopes().safe;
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
  const unsafeMathScope = expressionScopes().unsafe;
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
