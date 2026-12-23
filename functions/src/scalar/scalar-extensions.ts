/**
 * Operator extension helpers (`extendOperators`), expression specifications
 * (`ExpressionSpec`), and graph-mutation metadata descriptors
 * (`BreakConnectionMutation`, `FormConnectionMutation`) for symbolic regression.
 *
 * @packageDocumentation
 */

import {
  SCALAR_FUNCTION_LOWERING,
  getScalarOperator,
  hasScalarBinaryOperator,
  hasScalarUnaryOperator,
  isCustomScalarOperator,
  type CustomScalarOperatorName,
  type ScalarFunctionName,
  type ScalarNaryOperatorName,
  type ScalarOperator,
} from '@danielsimonjr/mathts-expression';

/** Default binary operators used by {@link SymbolicRegressor} and {@link extendOperators}. */
export const DEFAULT_BINARY_OPERATORS: readonly ScalarOperator[] = Object.freeze([
  '+',
  '-',
  '*',
  '/',
]);

/** Default unary operators used by {@link SymbolicRegressor} and {@link extendOperators}. */
export const DEFAULT_UNARY_OPERATORS: readonly ScalarFunctionName[] = Object.freeze([
  'sin',
  'cos',
  'exp',
  'ln',
]);

const VALID_UNARY_OPS: ReadonlySet<string> = new Set(Object.keys(SCALAR_FUNCTION_LOWERING));

/**
 * Expression specification metadata exposed as `SymbolicRegressor.expressionSpec_`
 * (mirroring PySR's `expression_spec_`).
 */
export interface ExpressionSpec {
  /** Expression family: `'standard'`, `'template'`, `'graph'`, or the `kind` of a custom one. */
  readonly kind: string;
  /** Active input feature names. */
  readonly variables: readonly string[];
  /** Fitted parameter names. */
  readonly parameters: readonly string[];
  /** Allowed binary operators. */
  readonly binaryOperators: readonly ScalarOperator[];
  /** Allowed unary functions. */
  readonly unaryOperators: readonly (ScalarFunctionName | CustomScalarOperatorName)[];
  /** Allowed operators with three or more arguments; omitted when there are none. */
  readonly naryOperators?: readonly ScalarOperator[];
  /** Maximum raw tree size (`grammar.maxSize`). */
  readonly maxSize: number;
  /** Optional maximum tree depth (`grammar.maxDepth`). */
  readonly maxDepth?: number;
  /** Optional template expression label when `kind === 'template'`. */
  readonly template?: string;
  /** Optional shared-node cap when `kind === 'graph'`. */
  readonly maxSharedNodes?: number;
}

/**
 * Descriptor for a built-in or extended symbolic regression operator
 * (SymbolicRegression.jl `@extend_operators` analogue).
 */
export interface OperatorDescriptor {
  /** Operator or function name (e.g. `'^'`, `'sqrt'`, `'atan'`, `'sinh'`). */
  readonly name: string;
  /** Number of arguments, an integer `>= 1`. */
  readonly arity: number;
  /** Optional complexity weight (`>= 0`, finite). Default `1`. */
  readonly complexity?: number;
  /** Optional SymPy function name override (`extraSympyMappings`). */
  readonly sympyMapping?: string;
  /** Optional JAX function name override (`extraJaxMappings`). */
  readonly jaxMapping?: string;
  /** Optional PyTorch function name override (`extraTorchMappings`). */
  readonly torchMapping?: string;
  /** Optional JavaScript function name override (`extraJsMappings`). */
  readonly jsMapping?: string;
}

/** Input base operator set accepted by {@link extendOperators}. */
export interface OperatorExtensionBase {
  readonly binary?: readonly ScalarOperator[];
  readonly unary?: readonly (ScalarFunctionName | CustomScalarOperatorName)[];
  /** Operators with three or more arguments. */
  readonly nary?: readonly (ScalarNaryOperatorName | CustomScalarOperatorName)[];
  readonly descriptors?: readonly OperatorDescriptor[];
}

/** Immutable extended operator catalog returned by {@link extendOperators}. */
export interface OperatorExtensionResult {
  readonly binary: readonly ScalarOperator[];
  readonly unary: readonly (ScalarFunctionName | CustomScalarOperatorName)[];
  /** Operators with three or more arguments. */
  readonly nary: readonly (ScalarNaryOperatorName | CustomScalarOperatorName)[];
  readonly descriptors: readonly OperatorDescriptor[];
}

/** Export-target mappings extracted from extended {@link OperatorDescriptor}s. */
export interface OperatorExtraMappings {
  readonly extraSympyMappings: Readonly<Record<string, string>>;
  readonly extraJaxMappings: Readonly<Record<string, string>>;
  readonly extraTorchMappings: Readonly<Record<string, string>>;
  readonly extraJsMappings: Readonly<Record<string, string>>;
}

function isNaryOp(
  name: string,
  arity: number
): name is ScalarNaryOperatorName | CustomScalarOperatorName {
  return arity >= 3 && getScalarOperator(name)?.arity === arity;
}

function isUnaryFn(name: string): name is ScalarFunctionName {
  return VALID_UNARY_OPS.has(name);
}

/** An input name, or a custom operator with one argument. */
function isUnaryOperatorName(name: string): name is ScalarFunctionName | CustomScalarOperatorName {
  return isUnaryFn(name) || (isCustomScalarOperator(name) && hasScalarUnaryOperator(name));
}

function validateDescriptor(desc: OperatorDescriptor, index: number): OperatorDescriptor {
  if (typeof desc !== 'object' || desc === null || Array.isArray(desc)) {
    throw new TypeError(`extendOperators: addition[${index}] must be an OperatorDescriptor object`);
  }
  if (typeof desc.name !== 'string' || desc.name.length === 0) {
    throw new TypeError(`extendOperators: addition[${index}].name must be a non-empty string`);
  }
  if (!Number.isInteger(desc.arity) || desc.arity < 1) {
    throw new RangeError(
      `extendOperators: addition[${index}].arity must be an integer >= 1, got ${String(desc.arity)}`
    );
  }
  if (desc.complexity !== undefined) {
    if (typeof desc.complexity !== 'number') {
      throw new TypeError(`extendOperators: addition[${index}].complexity must be a number`);
    }
    if (!Number.isFinite(desc.complexity) || desc.complexity < 0) {
      throw new RangeError(
        `extendOperators: addition[${index}].complexity must be finite >= 0, got ${desc.complexity}`
      );
    }
  }
  for (const field of ['sympyMapping', 'jaxMapping', 'torchMapping', 'jsMapping'] as const) {
    const val = desc[field];
    if (val !== undefined && typeof val !== 'string') {
      throw new TypeError(`extendOperators: addition[${index}].${field} must be a string`);
    }
  }
  return Object.freeze({ ...desc });
}

/**
 * Produce an extended operator catalog without mutating the base set or
 * {@link DEFAULT_BINARY_OPERATORS} / {@link DEFAULT_UNARY_OPERATORS}
 * (SymbolicRegression.jl `@extend_operators` analogue).
 *
 * Built-in scalar operators and the custom ones of `defineScalarOperator` are
 * merged into `unary` / `binary` / `nary` by arity, without duplicates; all descriptors (including custom
 * export-mapping descriptors) are preserved in `descriptors`.
 *
 * @param base - Starting operator set (defaults to {@link DEFAULT_BINARY_OPERATORS} and {@link DEFAULT_UNARY_OPERATORS}).
 * @param additions - Additional {@link OperatorDescriptor} entries to include.
 * @returns A frozen {@link OperatorExtensionResult}.
 * @throws TypeError when `additions` is not an array or a descriptor has wrong field types.
 * @throws RangeError when a descriptor has invalid arity, invalid complexity, or duplicate `(name, arity)` in `additions`.
 */
export function extendOperators(
  base?: OperatorExtensionBase,
  additions: readonly OperatorDescriptor[] = []
): OperatorExtensionResult {
  if (!Array.isArray(additions)) {
    throw new TypeError('extendOperators: additions must be an array of OperatorDescriptor');
  }
  const binary: ScalarOperator[] = [...(base?.binary ?? DEFAULT_BINARY_OPERATORS)];
  const unary: (ScalarFunctionName | CustomScalarOperatorName)[] = [
    ...(base?.unary ?? DEFAULT_UNARY_OPERATORS),
  ];
  const nary: (ScalarNaryOperatorName | CustomScalarOperatorName)[] = [...(base?.nary ?? [])];
  const descriptors: OperatorDescriptor[] = [...(base?.descriptors ?? [])];

  const seenAdditionKeys = new Set<string>();
  const binarySet = new Set<string>(binary);
  const unarySet = new Set<string>(unary);
  const narySet = new Set<string>(nary);

  for (let i = 0; i < additions.length; i += 1) {
    const valid = validateDescriptor(additions[i]!, i);
    const key = `${valid.arity}:${valid.name}`;
    if (seenAdditionKeys.has(key)) {
      throw new RangeError(
        `extendOperators: duplicate operator '${valid.name}' with arity ${valid.arity}`
      );
    }
    seenAdditionKeys.add(key);
    descriptors.push(valid);
    if (valid.arity === 2 && hasScalarBinaryOperator(valid.name) && !binarySet.has(valid.name)) {
      binary.push(valid.name);
      binarySet.add(valid.name);
    }
    if (valid.arity === 1 && isUnaryOperatorName(valid.name) && !unarySet.has(valid.name)) {
      unary.push(valid.name);
      unarySet.add(valid.name);
    }
    if (isNaryOp(valid.name, valid.arity) && !narySet.has(valid.name)) {
      nary.push(valid.name);
      narySet.add(valid.name);
    }
  }

  return Object.freeze({
    binary: Object.freeze(binary),
    unary: Object.freeze(unary),
    nary: Object.freeze(nary),
    descriptors: Object.freeze(descriptors),
  });
}

/**
 * Extract SymPy, JAX, PyTorch, and JS operator mapping records from an
 * {@link OperatorExtensionResult} or descriptor array.
 *
 * @param source - Output of {@link extendOperators} or an array of {@link OperatorDescriptor}s.
 * @returns Per-backend mapping records ready for `SymbolicRegressor` options.
 */
export function extractExtraMappings(
  source: OperatorExtensionResult | readonly OperatorDescriptor[]
): OperatorExtraMappings {
  const descriptors: readonly OperatorDescriptor[] =
    'descriptors' in source ? source.descriptors : source;
  const extraSympyMappings: Record<string, string> = {};
  const extraJaxMappings: Record<string, string> = {};
  const extraTorchMappings: Record<string, string> = {};
  const extraJsMappings: Record<string, string> = {};
  for (const desc of descriptors) {
    const loweredKey =
      desc.arity === 1 && isUnaryFn(desc.name) ? SCALAR_FUNCTION_LOWERING[desc.name] : desc.name;
    if (desc.sympyMapping !== undefined) extraSympyMappings[loweredKey] = desc.sympyMapping;
    if (desc.jaxMapping !== undefined) extraJaxMappings[loweredKey] = desc.jaxMapping;
    if (desc.torchMapping !== undefined) extraTorchMappings[loweredKey] = desc.torchMapping;
    if (desc.jsMapping !== undefined) extraJsMappings[loweredKey] = desc.jsMapping;
  }
  return Object.freeze({
    extraSympyMappings: Object.freeze(extraSympyMappings),
    extraJaxMappings: Object.freeze(extraJaxMappings),
    extraTorchMappings: Object.freeze(extraTorchMappings),
    extraJsMappings: Object.freeze(extraJsMappings),
  });
}

/**
 * Graph-mutation specification descriptor for breaking a shared-subexpression
 * edge in DAG/graph symbolic regression (SymbolicRegression.jl `BreakConnectionMutation`).
 *
 * {@link GraphExpressionSpec} takes it to change how a search breaks or forms connections.
 */
export interface BreakConnectionMutation {
  readonly kind: 'break-connection';
  /** Relative selection weight (`>= 0`, finite). */
  readonly weight: number;
  /** Whether to preserve the duplicated subtree by cloning on disconnect. Default `true`. */
  readonly cloneSubtree: boolean;
}

/**
 * Graph-mutation specification descriptor for forming a shared-subexpression
 * edge in DAG/graph symbolic regression (SymbolicRegression.jl `FormConnectionMutation`).
 *
 * {@link GraphExpressionSpec} takes it to change how a search breaks or forms connections.
 */
export interface FormConnectionMutation {
  readonly kind: 'form-connection';
  /** Relative selection weight (`>= 0`, finite). */
  readonly weight: number;
  /** Optional cap on total shared subexpression nodes (`integer >= 1`). */
  readonly maxSharedNodes?: number;
}

/** Combined graph-mutation configuration metadata. */
export interface GraphMutationConfig {
  readonly breakConnection: BreakConnectionMutation;
  readonly formConnection: FormConnectionMutation;
}

function validateMutationWeight(weight: number, fnName: string): number {
  if (typeof weight !== 'number') {
    throw new TypeError(`${fnName}: weight must be a finite number >= 0, got ${typeof weight}`);
  }
  if (!Number.isFinite(weight) || weight < 0) {
    throw new RangeError(`${fnName}: weight must be a finite number >= 0, got ${weight}`);
  }
  return weight;
}

/**
 * Construct a validated {@link BreakConnectionMutation} descriptor.
 *
 * @param weight - Relative selection weight (finite `>= 0`). Default `0.1`.
 * @param options - Optional `{ cloneSubtree?: boolean }`.
 * @returns Frozen {@link BreakConnectionMutation} descriptor.
 */
export function createBreakConnectionMutation(
  weight = 0.1,
  options?: { readonly cloneSubtree?: boolean }
): BreakConnectionMutation {
  const validWeight = validateMutationWeight(weight, 'createBreakConnectionMutation');
  const cloneSubtree = options?.cloneSubtree ?? true;
  if (typeof cloneSubtree !== 'boolean') {
    throw new TypeError('createBreakConnectionMutation: cloneSubtree must be a boolean');
  }
  return Object.freeze({
    kind: 'break-connection',
    weight: validWeight,
    cloneSubtree,
  });
}

/**
 * Construct a validated {@link FormConnectionMutation} descriptor.
 *
 * @param weight - Relative selection weight (finite `>= 0`). Default `0.1`.
 * @param options - Optional `{ maxSharedNodes?: number }` (integer `>= 1`).
 * @returns Frozen {@link FormConnectionMutation} descriptor.
 */
export function createFormConnectionMutation(
  weight = 0.1,
  options?: { readonly maxSharedNodes?: number }
): FormConnectionMutation {
  const validWeight = validateMutationWeight(weight, 'createFormConnectionMutation');
  const maxSharedNodes = options?.maxSharedNodes;
  if (maxSharedNodes !== undefined) {
    if (typeof maxSharedNodes !== 'number') {
      throw new TypeError('createFormConnectionMutation: maxSharedNodes must be an integer >= 1');
    }
    if (!Number.isInteger(maxSharedNodes) || maxSharedNodes < 1) {
      throw new RangeError(
        `createFormConnectionMutation: maxSharedNodes must be an integer >= 1, got ${maxSharedNodes}`
      );
    }
  }
  return Object.freeze({
    kind: 'form-connection',
    weight: validWeight,
    ...(maxSharedNodes === undefined ? {} : { maxSharedNodes }),
  });
}
