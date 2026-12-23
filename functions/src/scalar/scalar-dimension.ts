/**
 * SI dimension inference and parameter-dimension solving over {@link ScalarNode}.
 *
 * {@link inferScalarDimension} walks a scalar tree with rational exponents on the
 * seven base dimensions. {@link solveParameterDimensions} extends that walk with
 * linear forms and {@link rationalNullspace}.
 *
 * @packageDocumentation
 */

import {
  getScalarBinaryOperator,
  getScalarNaryOperator,
  getScalarUnaryOperator,
  type ScalarArgumentDimensionRule,
  type ScalarBinaryDimensionRule,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  Fraction,
  isFraction,
  SI_DIMENSION_LENGTH,
  toSiDimensionVector,
  Unit,
  UnitParseError,
  type SiDimensionVector,
} from '@danielsimonjr/mathts-core';
import { hasOwnProperty } from '@danielsimonjr/mathts-core/internal';
import { rationalNullspace } from '../numeric/matrix-numerics/rational-nullspace.js';

/** SI dimension vector with exact {@link Fraction} exponents. */
export type RationalDimension = SiDimensionVector;

/** Result of {@link inferScalarDimension}. */
export type DimensionInference =
  | { readonly ok: true; readonly dimension: RationalDimension }
  | {
      readonly ok: false;
      readonly violation:
        | 'add-mismatch'
        | 'transcendental-arg-not-dimensionless'
        | 'non-literal-exponent-on-dimensional-base'
        | 'unknown-symbol';
      readonly path: readonly number[];
    };

/** Result of {@link solveParameterDimensions}. */
export type ParameterDimensionResult =
  | { readonly solved: Readonly<Record<string, RationalDimension>> }
  | { readonly underdetermined: readonly string[] }
  | { readonly inconsistent: true };

const ADD_MISMATCH = 'add-mismatch' as const;

type DimensionViolation =
  | typeof ADD_MISMATCH
  | 'transcendental-arg-not-dimensionless'
  | 'non-literal-exponent-on-dimensional-base'
  | 'unknown-symbol';

const ZERO = new Fraction(0n, 1n);
const ONE = new Fraction(1n, 1n);
const NEG_ONE = new Fraction(-1n, 1n);

/** One SI component as a linear form in parameter dimensions. */
interface ComponentForm {
  known: Fraction;
  coeffs: Fraction[];
}

type LinearDimension = ComponentForm[];

interface InferContext {
  readonly mode: 'infer';
  readonly dims: Readonly<Record<string, RationalDimension>>;
}

interface SolveContext {
  readonly mode: 'solve';
  readonly dims: Readonly<Record<string, RationalDimension>>;
  readonly parameters: readonly string[];
  readonly paramIndex: ReadonlyMap<string, number>;
  /**
   * `constraints[k]` lists forms of SI component `k` that must be zero. A `+`
   * mismatch, a transcendental argument and a non-literal exponent each add
   * one per component whose form depends on a parameter.
   */
  readonly constraints: ComponentForm[][];
}

type WalkContext = InferContext | SolveContext;

type WalkSuccess = { readonly ok: true; readonly forms: LinearDimension };
type WalkFailure =
  | { readonly ok: false; readonly violation: DimensionViolation; readonly path: readonly number[] }
  | { readonly ok: false; readonly inconsistent: true }
  | { readonly ok: false; readonly underdetermined: readonly string[] };

function validateDimensionVector(vector: RationalDimension, label = 'dimension vector'): void {
  if (
    !Array.isArray(vector) ||
    vector.length !== SI_DIMENSION_LENGTH ||
    // `isFraction` reads the brand, so a Fraction of a second copy of core is valid (#1033).
    !vector.every((entry) => isFraction(entry))
  ) {
    throw new TypeError(`${label} must be a ${SI_DIMENSION_LENGTH}-tuple of Fractions`);
  }
}

/**
 * @internal Exported for `scalar-search.ts`'s option validation, not the package
 * barrel. The same length-and-`Fraction` check the inference entry points run.
 */
export { validateDimensionVector };

/** Exact equality of two {@link RationalDimension} vectors. */
export function rationalDimensionsEqual(a: RationalDimension, b: RationalDimension): boolean {
  validateDimensionVector(a, 'a');
  validateDimensionVector(b, 'b');
  for (let i = 0; i < SI_DIMENSION_LENGTH; i += 1) {
    if (!a[i].equals(b[i]!)) {
      return false;
    }
  }
  return true;
}

function readDimension(
  dims: Readonly<Record<string, RationalDimension>>,
  name: string
): RationalDimension | null {
  if (!hasOwnProperty(dims, name)) {
    return null;
  }
  const vector = dims[name];
  validateDimensionVector(vector, `dims['${name}']`);
  return vector;
}

function formsFromDimension(vector: RationalDimension, nParams: number): LinearDimension {
  validateDimensionVector(vector);
  return vector.map((known) => ({
    known,
    coeffs: Array.from({ length: nParams }, () => ZERO),
  }));
}

function zeroForms(nParams: number): LinearDimension {
  return Array.from({ length: SI_DIMENSION_LENGTH }, () => ({
    known: ZERO,
    coeffs: Array.from({ length: nParams }, () => ZERO),
  }));
}

function formIsZero(form: ComponentForm): boolean {
  if (!form.known.equals(ZERO)) return false;
  return form.coeffs.every((coeff) => coeff.equals(ZERO));
}

function formsAreDimensionless(forms: LinearDimension): boolean {
  return forms.every(formIsZero);
}

function formHasParameter(form: ComponentForm): boolean {
  return form.coeffs.some((coeff) => !coeff.equals(ZERO));
}

/**
 * Require every component of `forms` to be zero. A component with no parameter
 * term is decided here: a non-zero constant cannot be repaired by any
 * parameter value, so it returns `false`. A component that depends on a
 * parameter becomes an equation for the solver; infer mode has no parameters,
 * so it never reaches that branch.
 */
function requireZero(forms: LinearDimension, ctx: WalkContext): boolean {
  for (let k = 0; k < SI_DIMENSION_LENGTH; k++) {
    const form = forms[k];
    if (formHasParameter(form)) {
      if (ctx.mode === 'solve') ctx.constraints[k].push(form);
    } else if (!form.known.equals(ZERO)) {
      return false;
    }
  }
  return true;
}

function formAdd(a: ComponentForm, b: ComponentForm): ComponentForm {
  return {
    known: a.known.add(b.known),
    coeffs: a.coeffs.map((coeff, i) => coeff.add(b.coeffs[i])),
  };
}

function formSub(a: ComponentForm, b: ComponentForm): ComponentForm {
  return {
    known: a.known.sub(b.known),
    coeffs: a.coeffs.map((coeff, i) => coeff.sub(b.coeffs[i])),
  };
}

function formScale(form: ComponentForm, exponent: Fraction): ComponentForm {
  return {
    known: form.known.mul(exponent),
    coeffs: form.coeffs.map((coeff) => coeff.mul(exponent)),
  };
}

function scaleForms(forms: LinearDimension, exponent: Fraction): LinearDimension {
  return forms.map((form) => formScale(form, exponent));
}

function addForms(left: LinearDimension, right: LinearDimension): LinearDimension {
  return left.map((form, i) => formAdd(form, right[i]));
}

function subForms(left: LinearDimension, right: LinearDimension): LinearDimension {
  return left.map((form, i) => formSub(form, right[i]));
}

function formsToDimension(forms: LinearDimension): RationalDimension {
  return [
    forms[0].known,
    forms[1].known,
    forms[2].known,
    forms[3].known,
    forms[4].known,
    forms[5].known,
    forms[6].known,
  ];
}

function paramSet(parameters: readonly string[]): ReadonlySet<string> {
  return new Set(parameters);
}

function collectParametersInNode(
  node: ScalarNode,
  parameters: ReadonlySet<string>,
  found: Set<string>
): void {
  switch (node.kind) {
    case 'number':
      return;
    case 'symbol':
      if (parameters.has(node.name)) found.add(node.name);
      return;
    case 'op':
      for (const child of node.args) collectParametersInNode(child, parameters, found);
      return;
    case 'call':
      collectParametersInNode(node.arg, parameters, found);
      return;
  }
}

function orderedUnderdeterminedParameters(
  parameters: readonly string[],
  involved: ReadonlySet<string>
): readonly string[] {
  return parameters.filter((name) => involved.has(name));
}

/**
 * Exact exponent of a literal `^`. A non-finite literal (`NaN`, `±Infinity`)
 * has no rational value, so it returns `null` and the caller reports a violation
 * instead of letting {@link Fraction.fromNumber} throw.
 */
function literalExponent(value: number): Fraction | null {
  if (!Number.isFinite(value)) return null;
  return Number.isInteger(value) ? new Fraction(BigInt(value), 1n) : Fraction.fromNumber(value);
}

function violationResult(violation: DimensionViolation, path: readonly number[]): WalkFailure {
  return { ok: false, violation, path };
}

const BINARY_FOLD_RULES: ReadonlySet<string> = new Set(['same', 'add', 'subtract', 'power']);

function isArgumentRule(rule: ScalarBinaryDimensionRule): rule is ScalarArgumentDimensionRule {
  return !BINARY_FOLD_RULES.has(rule.kind);
}

/** Applies one of the rules that work for any number of arguments. */
function walkArguments(
  args: readonly ScalarNode[],
  rule: ScalarArgumentDimensionRule,
  path: readonly number[],
  ctx: WalkContext
): WalkSuccess | WalkFailure {
  const nParams = ctx.mode === 'solve' ? ctx.parameters.length : 0;
  const walked: LinearDimension[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = walkScalar(args[i]!, [...path, i], ctx);
    if (!arg.ok) return arg;
    walked.push(arg.forms);
  }
  const dimensionless: WalkSuccess = { ok: true, forms: zeroForms(nParams) };
  const first = walked[0]!;
  switch (rule.kind) {
    case 'equal':
      for (const forms of walked.slice(1)) {
        if (!requireZero(subForms(first, forms), ctx)) {
          return violationResult(ADD_MISMATCH, path);
        }
      }
      return rule.result === 'first' ? { ok: true, forms: first } : dimensionless;
    case 'select':
      return { ok: true, forms: walked[rule.index]! };
    case 'any-to-dimensionless':
      return dimensionless;
    case 'dimensionless':
      return walked.every((forms) => requireZero(forms, ctx))
        ? dimensionless
        : violationResult('transcendental-arg-not-dimensionless', path);
    case 'product-sum': {
      const [x, y, z] = walked;
      const product = addForms(x!, y!);
      return requireZero(subForms(product, z!), ctx)
        ? { ok: true, forms: product }
        : violationResult(ADD_MISMATCH, path);
    }
  }
}

function walkScalar(
  node: ScalarNode,
  path: readonly number[],
  ctx: WalkContext
): WalkSuccess | WalkFailure {
  const nParams = ctx.mode === 'solve' ? ctx.parameters.length : 0;

  switch (node.kind) {
    case 'number':
      return { ok: true, forms: zeroForms(nParams) };

    case 'symbol': {
      const bound = readDimension(ctx.dims, node.name);
      if (ctx.mode === 'infer') {
        if (bound === null) {
          return violationResult('unknown-symbol', path);
        }
        return { ok: true, forms: formsFromDimension(bound, 0) };
      }
      if (bound !== null) {
        return { ok: true, forms: formsFromDimension(bound, nParams) };
      }
      const index = ctx.paramIndex.get(node.name);
      if (index === undefined) {
        return { ok: false, inconsistent: true };
      }
      const forms = zeroForms(nParams);
      for (let k = 0; k < SI_DIMENSION_LENGTH; k++) {
        forms[k].coeffs[index] = ONE;
      }
      return { ok: true, forms };
    }

    case 'call': {
      const arg = walkScalar(node.arg, [...path, 0], ctx);
      if (!arg.ok) return arg;
      const spec = getScalarUnaryOperator(node.fn);
      if (spec === undefined) {
        return violationResult('transcendental-arg-not-dimensionless', path);
      }
      switch (spec.dimension.kind) {
        case 'preserve':
          return { ok: true, forms: arg.forms };
        case 'scale':
          return {
            ok: true,
            forms: scaleForms(
              arg.forms,
              new Fraction(spec.dimension.numerator, spec.dimension.denominator)
            ),
          };
        case 'dimensionless':
          if (!requireZero(arg.forms, ctx)) {
            return violationResult('transcendental-arg-not-dimensionless', path);
          }
          return { ok: true, forms: zeroForms(nParams) };
        case 'any-to-dimensionless':
          return { ok: true, forms: zeroForms(nParams) };
      }
    }

    case 'op': {
      const spec = getScalarBinaryOperator(node.op) ?? getScalarNaryOperator(node.op);
      if (spec !== undefined && isArgumentRule(spec.dimension)) {
        if (node.args.length !== spec.arity) {
          throw new TypeError(
            `inferScalarDimension: '${node.op}' needs exactly ${spec.arity} args`
          );
        }
        return walkArguments(node.args, spec.dimension, path, ctx);
      }
      if (spec?.dimension.kind === 'power') {
        if (node.args.length !== 2) {
          throw new TypeError(`inferScalarDimension: '${node.op}' needs exactly 2 args`);
        }
        if (ctx.mode === 'solve') {
          const involved = new Set<string>();
          collectParametersInNode(node.args[1], paramSet(ctx.parameters), involved);
          if (involved.size > 0) {
            return {
              ok: false,
              underdetermined: orderedUnderdeterminedParameters(ctx.parameters, involved),
            };
          }
        }
        const base = walkScalar(node.args[0], [...path, 0], ctx);
        if (!base.ok) return base;
        const exponentNode = node.args[1];
        if (exponentNode.kind === 'number') {
          if (formsAreDimensionless(base.forms)) {
            return { ok: true, forms: zeroForms(nParams) };
          }
          const exponent = literalExponent(exponentNode.value);
          if (exponent === null) {
            return violationResult('non-literal-exponent-on-dimensional-base', path);
          }
          return { ok: true, forms: scaleForms(base.forms, exponent) };
        }
        const exponentWalk = walkScalar(exponentNode, [...path, 1], ctx);
        if (!exponentWalk.ok) return exponentWalk;
        if (!requireZero(exponentWalk.forms, ctx)) {
          return violationResult('transcendental-arg-not-dimensionless', path);
        }
        if (!requireZero(base.forms, ctx)) {
          return violationResult('non-literal-exponent-on-dimensional-base', path);
        }
        return { ok: true, forms: zeroForms(nParams) };
      }

      const args = node.args;
      if (args.length === 0) {
        return { ok: true, forms: zeroForms(nParams) };
      }
      if (args.length === 1) {
        return walkScalar(args[0], [...path, 0], ctx);
      }

      if (spec?.dimension.kind === 'same') {
        const first = walkScalar(args[0], [...path, 0], ctx);
        if (!first.ok) return first;
        for (let i = 1; i < args.length; i++) {
          const next = walkScalar(args[i], [...path, i], ctx);
          if (!next.ok) return next;
          if (!requireZero(subForms(first.forms, next.forms), ctx)) {
            return violationResult(ADD_MISMATCH, path);
          }
        }
        return { ok: true, forms: first.forms };
      }

      let acc = walkScalar(args[0], [...path, 0], ctx);
      if (!acc.ok) return acc;
      for (let i = 1; i < args.length; i++) {
        const next = walkScalar(args[i], [...path, i], ctx);
        if (!next.ok) return next;
        acc = {
          ok: true,
          forms:
            spec?.dimension.kind === 'add'
              ? addForms(acc.forms, next.forms)
              : subForms(acc.forms, next.forms),
        };
      }
      return acc;
    }
  }
}

/**
 * Infer the SI dimension of a scalar tree, or report a structural violation.
 */
export function inferScalarDimension(
  node: ScalarNode,
  dims: Readonly<Record<string, RationalDimension>>
): DimensionInference {
  const result = walkScalar(node, [], { mode: 'infer', dims });
  if (!result.ok) {
    if ('inconsistent' in result || 'underdetermined' in result) {
      throw new Error('inferScalarDimension: internal walk failure');
    }
    return { ok: false, violation: result.violation, path: result.path };
  }
  return { ok: true, dimension: formsToDimension(result.forms) };
}

/** `A x = b` for one SI component, from its constraints (`form = 0`). */
function buildComponentSystem(
  constraints: readonly ComponentForm[],
  n: number,
  dimensionlessOnly: boolean
): { readonly rows: Fraction[][]; readonly rhs: Fraction[] } {
  const rows: Fraction[][] = [];
  const rhs: Fraction[] = [];
  for (const form of constraints) {
    rows.push(form.coeffs.slice());
    rhs.push(form.known.mul(NEG_ONE));
  }
  if (dimensionlessOnly) {
    for (let j = 0; j < n; j++) {
      const row = Array.from({ length: n }, () => ZERO);
      row[j] = ONE;
      rows.push(row);
      rhs.push(ZERO);
    }
  }
  return { rows, rhs };
}

function homogeneousParameterNames(
  rows: Fraction[][],
  parameters: readonly string[]
): readonly string[] {
  const { basis } =
    rows.length === 0
      ? rationalNullspace([], { columns: parameters.length })
      : rationalNullspace(rows);
  const names = new Set<string>();
  for (const vector of basis) {
    for (let j = 0; j < parameters.length; j++) {
      if (!vector[j].equals(ZERO)) names.add(parameters[j]);
    }
  }
  return parameters.filter((name) => names.has(name));
}

/**
 * Solve one component. Consistency is decided before uniqueness: a system with
 * no solution is `inconsistent` even when it is also rank-deficient, because no
 * choice of the free parameters can repair it.
 */
function solveComponent(
  rows: Fraction[][],
  rhs: readonly Fraction[],
  parameters: readonly string[]
):
  | { readonly values: Fraction[] }
  | { readonly inconsistent: true }
  | { readonly underdetermined: readonly string[] } {
  const n = parameters.length;
  if (rows.length === 0) {
    return { values: Array.from({ length: n }, () => ZERO) };
  }

  const augmented = rows.map((row, rowIndex) => [...row, rhs[rowIndex].mul(NEG_ONE)]);
  const { basis } = rationalNullspace(augmented);
  const particular = basis.find((vector) => !vector[n].equals(ZERO));
  if (particular === undefined) {
    return { inconsistent: true };
  }

  const free = homogeneousParameterNames(rows, parameters);
  if (free.length > 0) {
    return { underdetermined: free };
  }
  const scale = particular[n];
  return { values: particular.slice(0, n).map((entry) => entry.div(scale)) };
}

/**
 * Solve unknown parameter dimensions so the tree matches a target dimension.
 *
 * One walk of the tree collects, for each SI component, the equations that the
 * parameters must satisfy: both sides of a `+` or `-` agree, the argument of a
 * transcendental call and a non-literal exponent are dimensionless, and the root
 * equals `target`. `x + c` with a length `x` therefore solves `c` as a length,
 * and `sin(c * t)` solves `c` as one over `t`. The seven component systems are
 * solved exactly with {@link rationalNullspace}.
 *
 * The result is `solved` (every parameter has one value), `underdetermined` (the
 * named parameters are not fixed by the equations, or one sits in an exponent,
 * which this solver does not treat as linear), or `inconsistent` (no values can
 * satisfy the tree, including a symbol that is neither in `dims` nor in
 * `parameters`).
 */
export function solveParameterDimensions(
  node: ScalarNode,
  dims: Readonly<Record<string, RationalDimension>>,
  target: RationalDimension,
  parameters: readonly string[],
  options?: { readonly dimensionlessOnly?: boolean }
): ParameterDimensionResult {
  validateDimensionVector(target, 'target');
  const dimensionlessOnly = options?.dimensionlessOnly ?? false;
  const n = parameters.length;
  const paramIndex = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    paramIndex.set(parameters[i], i);
  }
  const ctx: SolveContext = {
    mode: 'solve',
    dims,
    parameters,
    paramIndex,
    constraints: Array.from({ length: SI_DIMENSION_LENGTH }, () => []),
  };

  const walked = walkScalar(node, [], ctx);
  if (!walked.ok) {
    if ('underdetermined' in walked) {
      return { underdetermined: walked.underdetermined };
    }
    return { inconsistent: true };
  }

  const rootGap = subForms(walked.forms, formsFromDimension(target, n));
  if (!requireZero(rootGap, ctx)) {
    return { inconsistent: true };
  }
  if (n === 0) {
    return { solved: {} };
  }

  const underdetermined = new Set<string>();
  const valuesByComponent: Fraction[][] = Array.from({ length: SI_DIMENSION_LENGTH }, () => []);
  for (let k = 0; k < SI_DIMENSION_LENGTH; k++) {
    const { rows, rhs } = buildComponentSystem(ctx.constraints[k], n, dimensionlessOnly);
    const solved = solveComponent(rows, rhs, parameters);
    if ('inconsistent' in solved) {
      return { inconsistent: true };
    }
    if ('underdetermined' in solved) {
      for (const name of solved.underdetermined) underdetermined.add(name);
      continue;
    }
    valuesByComponent[k] = solved.values;
  }

  if (underdetermined.size > 0) {
    const involved = new Set<string>();
    collectParametersInNode(node, paramSet(parameters), involved);
    const names = parameters.filter((name) => underdetermined.has(name) && involved.has(name));
    if (names.length > 0) {
      return { underdetermined: names };
    }
  }

  const solved: Record<string, RationalDimension> = {};
  for (let j = 0; j < n; j++) {
    // defineProperty, not assignment: a parameter named `__proto__` must become
    // an own key rather than replace the prototype of the result.
    Object.defineProperty(solved, parameters[j], {
      value: [
        valuesByComponent[0][j],
        valuesByComponent[1][j],
        valuesByComponent[2][j],
        valuesByComponent[3][j],
        valuesByComponent[4][j],
        valuesByComponent[5][j],
        valuesByComponent[6][j],
      ] satisfies RationalDimension,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return { solved };
}

/** Options for {@link unitToRationalDimension}. */
export interface UnitDimensionOptions {
  /** Caller map from a unit name to its seven-axis dimension. Set: no `Unit` is built and the information axis is not read. */
  readonly mapUnit?: (unitName: string) => RationalDimension;
}

/**
 * The SI dimension of a unit name as a {@link RationalDimension}.
 *
 * Builds `new Unit(1, unitName)` and maps its length-10 exponent vector through
 * {@link toSiDimensionVector}. Supplementary angle and solid-angle exponents
 * (`rad`, `deg`, `sr`, …) map to a dimensionless 7-vector. Information units
 * (`bit`, `byte`, …) are not representable in the seven SI base dimensions and
 * throw {@link UnitParseError}. An unknown unit name throws the same
 * {@link UnitParseError} `Unit` already throws. `unitName` must be a string.
 *
 * With `options.mapUnit` the caller's map gives the dimension, so a unit such as `bit` can map to a caller-chosen vector.
 *
 * @example
 * ```ts
 * import { unitToRationalDimension } from '@danielsimonjr/mathts-functions';
 * unitToRationalDimension('m')[0].toString(); // '1'
 * ```
 */
export function unitToRationalDimension(
  unitName: string,
  options?: UnitDimensionOptions
): RationalDimension {
  if (typeof unitName !== 'string') {
    throw new TypeError('unitToRationalDimension: unitName must be a string');
  }
  const mapUnit = options?.mapUnit;
  if (mapUnit !== undefined) {
    if (typeof mapUnit !== 'function') {
      throw new TypeError('unitToRationalDimension: options.mapUnit must be a function');
    }
    const result = mapUnit(unitName);
    validateDimensionVector(result, 'unitToRationalDimension: mapUnit result');
    return result;
  }
  const unit = new Unit(1, unitName);
  const vector = unit.dimensions as number[];
  if (vector[8] !== 0) {
    throw new UnitParseError(
      `unit "${unitName}" has an information (bit) dimension; SI dimensional analysis uses seven base dimensions only`
    );
  }
  const ignoreExtra = vector[7] !== 0 || vector[9] !== 0;
  return toSiDimensionVector(vector, ignoreExtra ? { ignoreExtra: true } : undefined);
}
