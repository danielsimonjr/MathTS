/**
 * Pure {@link ScalarNode} formatting, equation CSV I/O, code generation
 * (JavaScript, SymPy, JAX, PyTorch), and computation-graph JSON export
 * (TF.js / ONNX IR descriptors).
 *
 * Every input tree is validated through {@link createScalarBuilder}`.from(...)`.
 * This module never calls `eval` or `new Function`, and has zero Node-only imports
 * so `@danielsimonjr/mathts-functions` stays 100% browser-safe.
 *
 * @packageDocumentation
 */

import {
  createScalarBuilder,
  mapScalar,
  scalarSymbols,
  type LoweredScalarFn,
  type ScalarNode,
  type ScalarOperator,
} from '@danielsimonjr/mathts-expression';
import type { ScoredCandidate } from './pareto-front.js';
import { NUMERIC_LITERAL } from './scalar-eval.js';
import { operatorSource, type OperatorSourceTarget } from './scalar-export-operators.js';

const exportBuilder = createScalarBuilder();

const MAX_PRECISION = 100;
const SAFE_JS_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
const SAFE_PY_IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const SAFE_FUNC_REF = /^[A-Za-z_$][A-Za-z0-9_$.]*$/;

const JS_FN_MAP: Readonly<Partial<Record<LoweredScalarFn, string>>> = {
  exp: 'Math.exp',
  log: 'Math.log',
  log10: 'Math.log10',
  log2: 'Math.log2',
  sin: 'Math.sin',
  cos: 'Math.cos',
  tan: 'Math.tan',
  sinh: 'Math.sinh',
  cosh: 'Math.cosh',
  tanh: 'Math.tanh',
  abs: 'Math.abs',
  sqrt: 'Math.sqrt',
  atan: 'Math.atan',
};

const SYMPY_FN_MAP: Readonly<Partial<Record<LoweredScalarFn, string>>> = {
  exp: 'exp',
  log: 'log',
  log10: 'log10',
  log2: 'log2',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  abs: 'Abs',
  sqrt: 'sqrt',
  atan: 'atan',
};

const JAX_FN_MAP: Readonly<Partial<Record<LoweredScalarFn, string>>> = {
  exp: 'jnp.exp',
  log: 'jnp.log',
  log10: 'jnp.log10',
  log2: 'jnp.log2',
  sin: 'jnp.sin',
  cos: 'jnp.cos',
  tan: 'jnp.tan',
  sinh: 'jnp.sinh',
  cosh: 'jnp.cosh',
  tanh: 'jnp.tanh',
  abs: 'jnp.abs',
  sqrt: 'jnp.sqrt',
  atan: 'jnp.arctan',
};

const TORCH_FN_MAP: Readonly<Partial<Record<LoweredScalarFn, string>>> = {
  exp: 'torch.exp',
  log: 'torch.log',
  log10: 'torch.log10',
  log2: 'torch.log2',
  sin: 'torch.sin',
  cos: 'torch.cos',
  tan: 'torch.tan',
  sinh: 'torch.sinh',
  cosh: 'torch.cosh',
  tanh: 'torch.tanh',
  abs: 'torch.abs',
  sqrt: 'torch.sqrt',
  atan: 'torch.atan',
};

const TF_BINARY_OP: Readonly<Partial<Record<ScalarOperator, string>>> = {
  '+': 'AddV2',
  '-': 'Sub',
  '*': 'Mul',
  '/': 'RealDiv',
  '^': 'Pow',
  max: 'Maximum',
  min: 'Minimum',
  mod: 'FloorMod',
};

const TF_UNARY_OP: Readonly<Partial<Record<Exclude<LoweredScalarFn, 'log10' | 'log2'>, string>>> = {
  exp: 'Exp',
  log: 'Log',
  sin: 'Sin',
  cos: 'Cos',
  tan: 'Tan',
  sinh: 'Sinh',
  cosh: 'Cosh',
  tanh: 'Tanh',
  abs: 'Abs',
  sqrt: 'Sqrt',
  atan: 'Atan',
  inv: 'Reciprocal',
  square: 'Square',
  neg: 'Neg',
  asin: 'Asin',
  acos: 'Acos',
  asinh: 'Asinh',
  acosh: 'Acosh',
  atanh: 'Atanh',
  erf: 'Erf',
  erfc: 'Erfc',
  log1p: 'Log1p',
  ceil: 'Ceil',
  floor: 'Floor',
  round: 'Rint',
  sign: 'Sign',
  relu: 'Relu',
};

const ONNX_BINARY_OP: Readonly<Partial<Record<ScalarOperator, string>>> = {
  '+': 'Add',
  '-': 'Sub',
  '*': 'Mul',
  '/': 'Div',
  '^': 'Pow',
  max: 'Max',
  min: 'Min',
};

const ONNX_UNARY_OP: Readonly<Partial<Record<Exclude<LoweredScalarFn, 'log10' | 'log2'>, string>>> =
  {
    exp: 'Exp',
    log: 'Log',
    sin: 'Sin',
    cos: 'Cos',
    tan: 'Tan',
    sinh: 'Sinh',
    cosh: 'Cosh',
    tanh: 'Tanh',
    abs: 'Abs',
    sqrt: 'Sqrt',
    atan: 'Atan',
    inv: 'Reciprocal',
    neg: 'Neg',
    asin: 'Asin',
    acos: 'Acos',
    asinh: 'Asinh',
    acosh: 'Acosh',
    atanh: 'Atanh',
    erf: 'Erf',
    ceil: 'Ceil',
    floor: 'Floor',
    round: 'Round',
    sign: 'Sign',
    relu: 'Relu',
  };

/** Options for human-readable equation formatting. */
export interface ScalarFormatOptions {
  /** Parameter names to substitute with `parameters`. */
  readonly parameterNames?: readonly string[];
  /** Fitted parameter values aligned with `parameterNames`. */
  readonly parameters?: ArrayLike<number>;
  /** Significant digits for numeric literals (integer 1..100). Omitted: exact JS spelling. */
  readonly precision?: number;
  /** Optional custom operator/function name overrides. */
  readonly extraMappings?: Readonly<Record<string, string>>;
}

/** Options for code-source export helpers ({@link toJsSource}, {@link toSympySource}, {@link toJaxSource}, {@link toTorchSource}). */
export interface ScalarCodeExportOptions extends ScalarFormatOptions {
  /** Input variable order used when wrapping a callable function/module. */
  readonly variables?: readonly string[];
  /** Wrap the emitted expression in a complete function or module definition. Default `false`. */
  readonly wrapFunction?: boolean;
  /** Function or class identifier when `wrapFunction` is `true`. */
  readonly functionName?: string;
}

/** Options for graph-descriptor export ({@link toTensorFlowGraph}, {@link toOnnxGraph}). */
export interface ScalarGraphExportOptions {
  /** Input variable names (placeholder order). Defaults to symbols remaining after parameter substitution. */
  readonly variables?: readonly string[];
  /** Parameter names to fold into constant graph nodes. */
  readonly parameterNames?: readonly string[];
  /** Fitted parameter values aligned with `parameterNames`. */
  readonly parameters?: ArrayLike<number>;
}

/** Export bundle returned by {@link sympy2jax} and `SymbolicRegressor.jax()`. */
export interface JaxExport {
  /** Pure JAX expression string using `jnp.*`. */
  readonly expression: string;
  /** Complete Python/JAX function source string (`def predict(X, params=None): ...`). */
  readonly source: string;
  /** Ordered input feature variable names. */
  readonly variables: readonly string[];
  /** Parameter names retained or bound during export. */
  readonly parameterNames: readonly string[];
  /** Numeric parameter vector aligned with `parameterNames`. */
  readonly parameters: readonly number[];
}

/** Export bundle returned by {@link sympy2torch} and `SymbolicRegressor.pytorch()`. */
export interface TorchExport {
  /** Pure PyTorch expression string using `torch.*`. */
  readonly expression: string;
  /** Complete `torch.nn.Module` subclass source string. */
  readonly source: string;
  /** Ordered input feature variable names. */
  readonly variables: readonly string[];
  /** Parameter names retained or bound during export. */
  readonly parameterNames: readonly string[];
  /** Numeric parameter vector aligned with `parameterNames`. */
  readonly parameters: readonly number[];
}

/** One node in a TF.js-compatible computation graph descriptor. */
export interface TensorFlowGraphNode {
  readonly name: string;
  readonly op: string;
  readonly inputs: readonly string[];
  readonly attr?: Readonly<Record<string, number | string>>;
}

/** Plain JSON-serializable TF.js graph-model IR descriptor emitted by {@link toTensorFlowGraph}. */
export interface TensorFlowGraphDescriptor {
  readonly format: 'tfjs-graph-model-ir';
  readonly schemaVersion: 1;
  readonly inputs: readonly string[];
  readonly output: string;
  readonly nodes: readonly TensorFlowGraphNode[];
}

/** One operator node in an ONNX JSON graph descriptor. */
export interface OnnxGraphNode {
  readonly name: string;
  readonly opType: string;
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
}

/** Constant tensor initializer in an ONNX JSON graph descriptor. */
export interface OnnxGraphInitializer {
  readonly name: string;
  readonly dataType: 'DOUBLE';
  readonly dims: readonly number[];
  readonly doubleData: readonly number[];
}

/** Plain JSON-serializable ONNX IR descriptor emitted by {@link toOnnxGraph}. */
export interface OnnxGraphDescriptor {
  readonly format: 'onnx-json-ir';
  readonly irVersion: 9;
  readonly opsetImport: readonly { readonly domain: string; readonly version: number }[];
  readonly inputs: readonly { readonly name: string; readonly dataType: 'DOUBLE' }[];
  readonly outputs: readonly { readonly name: string; readonly dataType: 'DOUBLE' }[];
  readonly initializers: readonly OnnxGraphInitializer[];
  readonly nodes: readonly OnnxGraphNode[];
}

/** Options for {@link frontToCsv}. */
export interface FrontCsvOptions {
  /** Parameter names aligned with `fittedParameters`. */
  readonly parameterNames?: readonly string[];
  /** Fitted parameter vectors aligned with the front rows. */
  readonly fittedParameters?: readonly ArrayLike<number>[];
  /** Significant digits for loss and equation constants (integer 1..100). */
  readonly precision?: number;
}

/** One row parsed by {@link parseEquationCsv}. */
export interface EquationCsvRow {
  readonly complexity: number;
  readonly loss: number;
  readonly equation: string;
}

function validatePrecision(precision: number | undefined, fnName: string): number | undefined {
  if (precision === undefined) return undefined;
  if (typeof precision !== 'number') {
    throw new TypeError(`${fnName}: precision must be an integer from 1 to ${MAX_PRECISION}`);
  }
  if (!Number.isInteger(precision) || precision < 1 || precision > MAX_PRECISION) {
    throw new RangeError(
      `${fnName}: precision must be an integer from 1 to ${MAX_PRECISION}, got ${String(precision)}`
    );
  }
  return precision;
}

function validateExtraMappings(
  mappings: Readonly<Record<string, string>> | undefined,
  fnName: string
): Readonly<Record<string, string>> {
  if (mappings === undefined) return {};
  if (typeof mappings !== 'object' || mappings === null || Array.isArray(mappings)) {
    throw new TypeError(`${fnName}: extraMappings must be a plain record of strings`);
  }
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(mappings)) {
    if (typeof val !== 'string' || !SAFE_FUNC_REF.test(val)) {
      throw new RangeError(
        `${fnName}: extraMappings['${key}'] must be a valid function reference, got '${String(val)}'`
      );
    }
    clean[key] = val;
  }
  return clean;
}

function formatNumberLiteral(value: number, precision: number | undefined): string {
  if (!Number.isFinite(value)) {
    throw new RangeError(`scalar export: non-finite numeric literal ${String(value)}`);
  }
  const normalized = Object.is(value, -0) ? 0 : value;
  const text = precision === undefined ? String(normalized) : normalized.toPrecision(precision);
  return normalized < 0 ? `(${text})` : text;
}

function validateIdentifier(name: string, pattern: RegExp, fnName: string): string {
  if (typeof name !== 'string' || !pattern.test(name)) {
    throw new RangeError(`${fnName}: unsafe identifier '${String(name)}'`);
  }
  return name;
}

/**
 * Substitute fitted parameter symbols with numeric literal leaves without
 * mutating `node`. Validates `node` via `createScalarBuilder().from(node)`.
 *
 * @param node - Input scalar tree.
 * @param parameterNames - Parameter symbol names.
 * @param parameters - Parameter numeric values aligned with `parameterNames`.
 * @returns A validated {@link ScalarNode} with parameters substituted as numbers.
 * @throws RangeError when `parameters` length mismatches `parameterNames` or contains non-finite values.
 */
export function bindScalarParameters(
  node: ScalarNode,
  parameterNames?: readonly string[],
  parameters?: ArrayLike<number>
): ScalarNode {
  const validNode = exportBuilder.from(node);
  if (parameterNames === undefined || parameterNames.length === 0) {
    return validNode;
  }
  if (parameters === undefined) {
    return validNode;
  }
  if (parameters.length !== parameterNames.length) {
    throw new RangeError(
      `bindScalarParameters: expected ${parameterNames.length} parameters, got ${parameters.length}`
    );
  }
  const lookup = new Map<string, number>();
  for (let i = 0; i < parameterNames.length; i += 1) {
    const val = parameters[i];
    if (typeof val !== 'number') {
      throw new TypeError(`bindScalarParameters: parameter ${i} must be a number`);
    }
    if (!Number.isFinite(val)) {
      throw new RangeError(`bindScalarParameters: parameter ${i} must be finite, got ${val}`);
    }
    lookup.set(parameterNames[i]!, val);
  }
  return mapScalar(validNode, (n) => {
    if (n.kind !== 'symbol') return n;
    const bound = lookup.get(n.name);
    if (bound === undefined) return n;
    return { kind: 'number', value: Object.is(bound, -0) ? 0 : bound };
  });
}

const INFIX_OPERATORS: ReadonlySet<string> = new Set(['+', '-', '*', '/', '^']);

interface EmitConfig {
  /** Target of the operator templates; `'plain'` writes `name(a, b)`. */
  readonly target: OperatorSourceTarget | 'plain';
  readonly fnName: string;
  readonly precision: number | undefined;
  readonly fnMap: Readonly<Partial<Record<LoweredScalarFn, string>>>;
  readonly extraMappings: Readonly<Record<string, string>>;
  readonly identPattern: RegExp | null;
  readonly powerEmit: (base: string, exp: string) => string;
  readonly callEmit?: (fn: LoweredScalarFn, mapped: string, arg: string) => string;
}

/** `name(args)` for an operator that is not infix: a mapping, else a template, else an error. */
function emitNamed(
  kind: 'function' | 'operator',
  name: string,
  args: readonly string[],
  cfg: EmitConfig
): string {
  if (Object.prototype.hasOwnProperty.call(cfg.extraMappings, name)) {
    return `${cfg.extraMappings[name]}(${args.join(', ')})`;
  }
  const text =
    cfg.target === 'plain' ? `${name}(${args.join(', ')})` : operatorSource(cfg.target, name, args);
  if (text === undefined) {
    throw new RangeError(`${cfg.fnName}: unsupported scalar ${kind} "${name}"`);
  }
  return text;
}

function emitTree(node: ScalarNode, cfg: EmitConfig): string {
  switch (node.kind) {
    case 'number':
      return formatNumberLiteral(node.value, cfg.precision);
    case 'symbol': {
      if (NUMERIC_LITERAL.test(node.name)) {
        const parsed = Number(node.name);
        if (Number.isFinite(parsed)) {
          return formatNumberLiteral(parsed, cfg.precision);
        }
      }
      if (cfg.identPattern !== null) {
        return validateIdentifier(node.name, cfg.identPattern, cfg.fnName);
      }
      return node.name;
    }
    case 'call': {
      const arg = emitTree(node.arg, cfg);
      const mapped = cfg.fnMap[node.fn];
      if (
        mapped === undefined ||
        Object.prototype.hasOwnProperty.call(cfg.extraMappings, node.fn)
      ) {
        return emitNamed('function', node.fn, [arg], cfg);
      }
      if (cfg.callEmit !== undefined) {
        return cfg.callEmit(node.fn, mapped, arg);
      }
      return `${mapped}(${arg})`;
    }
    case 'op': {
      const { op, args } = node;
      if (!INFIX_OPERATORS.has(op)) {
        return emitNamed(
          'operator',
          op,
          args.map((arg) => emitTree(arg, cfg)),
          cfg
        );
      }
      if (args.length === 0) {
        return op === '*' || op === '/' ? '1' : '0';
      }
      if (args.length === 1) {
        const inner = emitTree(args[0]!, cfg);
        return op === '-' ? `(-${inner})` : inner;
      }
      if (op === '^') {
        const base = emitTree(args[0]!, cfg);
        const exp = emitTree(args[1]!, cfg);
        return cfg.powerEmit(base, exp);
      }
      let acc = emitTree(args[0]!, cfg);
      for (let i = 1; i < args.length; i += 1) {
        const rhs = emitTree(args[i]!, cfg);
        acc = `(${acc} ${op} ${rhs})`;
      }
      return acc;
    }
  }
}

const PLAIN_FN_MAP: Readonly<Partial<Record<LoweredScalarFn, string>>> = {
  exp: 'exp',
  log: 'log',
  log10: 'log10',
  log2: 'log2',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  abs: 'abs',
  sqrt: 'sqrt',
  atan: 'atan',
};

/**
 * Format a {@link ScalarNode} as a human-readable PySR-style infix equation string.
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Optional parameter substitution, `precision`, and `extraMappings`.
 * @returns Plain infix equation string (never evaluated).
 */
export function scalarToEquationString(node: ScalarNode, options?: ScalarFormatOptions): string {
  const precision = validatePrecision(options?.precision, 'scalarToEquationString');
  const extraMappings = validateExtraMappings(options?.extraMappings, 'scalarToEquationString');
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  return emitTree(bound, {
    fnName: 'scalarToEquationString',
    target: 'plain',
    precision,
    fnMap: PLAIN_FN_MAP,
    extraMappings,
    identPattern: null,
    powerEmit: (base, exp) => `(${base} ^ ${exp})`,
  });
}

/**
 * Generate a pure JavaScript expression (or function) source string using only
 * `Math.*` functions. The returned string is strictly for caller inspection or
 * code generation; MathTS never evaluates or executes it.
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Formatting, parameter binding, `extraMappings`, and `wrapFunction` options.
 * @returns Pure JavaScript source string.
 * @throws ScalarBuildError when `node` is not a valid scalar tree.
 * @throws RangeError when an identifier or precision is invalid.
 */
export function toJsSource(node: ScalarNode, options?: ScalarCodeExportOptions): string {
  const precision = validatePrecision(options?.precision, 'toJsSource');
  const extraMappings = validateExtraMappings(options?.extraMappings, 'toJsSource');
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  const expr = emitTree(bound, {
    fnName: 'toJsSource',
    target: 'js',
    precision,
    fnMap: JS_FN_MAP,
    extraMappings,
    identPattern: SAFE_JS_IDENTIFIER,
    powerEmit: (base, exp) => `Math.pow(${base}, ${exp})`,
  });
  if (!options?.wrapFunction) {
    return expr;
  }
  const vars = (options.variables ?? scalarSymbols(bound)).map((v) =>
    validateIdentifier(v, SAFE_JS_IDENTIFIER, 'toJsSource')
  );
  const fnName = validateIdentifier(
    options.functionName ?? 'predict',
    SAFE_JS_IDENTIFIER,
    'toJsSource'
  );
  return `export function ${fnName}(${vars.join(', ')}) {\n  return ${expr};\n}`;
}

/**
 * Generate a SymPy-compatible expression string from a {@link ScalarNode},
 * respecting optional `extraMappings` (`extra_sympy_mappings`).
 *
 * `log10(x)` is emitted as `log(x, 10)`, `log2(x)` as `log(x, 2)`, `abs(x)` as
 * `Abs(x)`, and power as `**` matching SymPy 1.14 syntax.
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Formatting, parameter substitution, and `extraMappings`.
 * @returns SymPy expression string.
 */
export function toSympySource(node: ScalarNode, options?: ScalarCodeExportOptions): string {
  const precision = validatePrecision(options?.precision, 'toSympySource');
  const extraMappings = validateExtraMappings(options?.extraMappings, 'toSympySource');
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  return emitTree(bound, {
    fnName: 'toSympySource',
    target: 'sympy',
    precision,
    fnMap: SYMPY_FN_MAP,
    extraMappings,
    identPattern: SAFE_PY_IDENTIFIER,
    powerEmit: (base, exp) => `(${base} ** ${exp})`,
    callEmit: (fn, mapped, arg) => {
      if (fn === 'log10') return `log(${arg}, 10)`;
      if (fn === 'log2') return `log(${arg}, 2)`;
      return `${mapped}(${arg})`;
    },
  });
}

/**
 * Generate a pure JAX (`jax.numpy as jnp`) expression string from a {@link ScalarNode},
 * respecting optional `extraMappings` (`extra_jax_mappings`).
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Formatting, parameter substitution, `extraMappings`, and `wrapFunction`.
 * @returns Pure JAX expression or function source string.
 */
export function toJaxSource(node: ScalarNode, options?: ScalarCodeExportOptions): string {
  const precision = validatePrecision(options?.precision, 'toJaxSource');
  const extraMappings = validateExtraMappings(options?.extraMappings, 'toJaxSource');
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  const expr = emitTree(bound, {
    fnName: 'toJaxSource',
    target: 'jax',
    precision,
    fnMap: JAX_FN_MAP,
    extraMappings,
    identPattern: SAFE_PY_IDENTIFIER,
    powerEmit: (base, exp) => `jnp.power(${base}, ${exp})`,
  });
  if (!options?.wrapFunction) {
    return expr;
  }
  const vars = (options.variables ?? scalarSymbols(bound)).map((v) =>
    validateIdentifier(v, SAFE_PY_IDENTIFIER, 'toJaxSource')
  );
  const fnName = validateIdentifier(
    options.functionName ?? 'predict',
    SAFE_PY_IDENTIFIER,
    'toJaxSource'
  );
  const unpack = vars.map((v, idx) => `    ${v} = X[:, ${idx}]`).join('\n');
  return [
    ...(expr.includes('jax.scipy.') ? ['import jax'] : []),
    'import jax.numpy as jnp',
    '',
    `def ${fnName}(X):`,
    ...(unpack.length > 0 ? [unpack] : []),
    `    return ${expr}`,
  ].join('\n');
}

/**
 * PySR `sympy2jax` analogue: convert a {@link ScalarNode} into a structured
 * JAX export bundle containing the `jnp.*` expression, complete Python function
 * source, ordered variables, and fitted parameters.
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Variables, parameter bindings, `precision`, and `extraMappings`.
 * @returns A {@link JaxExport} bundle.
 */
export function sympy2jax(node: ScalarNode, options?: ScalarCodeExportOptions): JaxExport {
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  const variables = (options?.variables ?? scalarSymbols(bound)).slice();
  const parameterNames = (options?.parameterNames ?? []).slice();
  const parameters = options?.parameters === undefined ? [] : Array.from(options.parameters);
  const expression = toJaxSource(node, { ...options, wrapFunction: false });
  const source = toJaxSource(node, { ...options, variables, wrapFunction: true });
  return { expression, source, variables, parameterNames, parameters };
}

/**
 * Generate a pure PyTorch (`torch.*`) expression or `torch.nn.Module` source
 * string from a {@link ScalarNode}, respecting optional `extraMappings`
 * (`extra_torch_mappings`).
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Formatting, parameter substitution, `extraMappings`, and `wrapFunction`.
 * @returns Pure PyTorch expression or `nn.Module` class source string.
 */
export function toTorchSource(node: ScalarNode, options?: ScalarCodeExportOptions): string {
  const precision = validatePrecision(options?.precision, 'toTorchSource');
  const extraMappings = validateExtraMappings(options?.extraMappings, 'toTorchSource');
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  const expr = emitTree(bound, {
    fnName: 'toTorchSource',
    target: 'torch',
    precision,
    fnMap: TORCH_FN_MAP,
    extraMappings,
    identPattern: SAFE_PY_IDENTIFIER,
    powerEmit: (base, exp) => `torch.pow(${base}, ${exp})`,
  });
  if (!options?.wrapFunction) {
    return expr;
  }
  const vars = (options.variables ?? scalarSymbols(bound)).map((v) =>
    validateIdentifier(v, SAFE_PY_IDENTIFIER, 'toTorchSource')
  );
  const className = validateIdentifier(
    options.functionName ?? 'SymbolicModule',
    SAFE_PY_IDENTIFIER,
    'toTorchSource'
  );
  const unpack = vars.map((v, idx) => `        ${v} = X[:, ${idx}]`).join('\n');
  return [
    'import torch',
    'import torch.nn as nn',
    '',
    `class ${className}(nn.Module):`,
    '    def forward(self, X):',
    ...(unpack.length > 0 ? [unpack] : []),
    `        return ${expr}`,
  ].join('\n');
}

/**
 * PySR `sympy2torch` analogue: convert a {@link ScalarNode} into a structured
 * PyTorch export bundle containing the `torch.*` expression, complete
 * `torch.nn.Module` source, ordered variables, and fitted parameters.
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Variables, parameter bindings, `precision`, and `extraMappings`.
 * @returns A {@link TorchExport} bundle.
 */
export function sympy2torch(node: ScalarNode, options?: ScalarCodeExportOptions): TorchExport {
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  const variables = (options?.variables ?? scalarSymbols(bound)).slice();
  const parameterNames = (options?.parameterNames ?? []).slice();
  const parameters = options?.parameters === undefined ? [] : Array.from(options.parameters);
  const expression = toTorchSource(node, { ...options, wrapFunction: false });
  const source = toTorchSource(node, { ...options, variables, wrapFunction: true });
  return { expression, source, variables, parameterNames, parameters };
}

/**
 * Export a {@link ScalarNode} as a plain, JSON-serializable TF.js graph-model
 * computation graph descriptor (`tfjs-graph-model-ir`).
 *
 * `log10(x)` and `log2(x)` are lowered to `RealDiv(Log(x), Const(ln(10)))` and
 * `RealDiv(Log(x), Const(ln(2)))` so every op belongs to standard TF GraphDef ops.
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Optional variable list and fitted parameter bindings.
 * @returns Plain JSON-serializable {@link TensorFlowGraphDescriptor}.
 */
export function toTensorFlowGraph(
  node: ScalarNode,
  options?: ScalarGraphExportOptions
): TensorFlowGraphDescriptor {
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  const inputs = (options?.variables ?? scalarSymbols(bound)).slice();
  const inputSet = new Set(inputs);
  const nodes: TensorFlowGraphNode[] = inputs.map((name) => ({
    name,
    op: 'Placeholder',
    inputs: [],
    attr: { dtype: 'float64' },
  }));
  let nextId = 0;
  const fresh = (prefix: string): string => `${prefix}_${nextId++}`;

  function emitConst(value: number): string {
    const name = fresh('const');
    nodes.push({ name, op: 'Const', inputs: [], attr: { dtype: 'float64', value } });
    return name;
  }

  function lower(n: ScalarNode): string {
    switch (n.kind) {
      case 'number':
        return emitConst(n.value);
      case 'symbol': {
        if (inputSet.has(n.name)) return n.name;
        if (NUMERIC_LITERAL.test(n.name)) {
          const v = Number(n.name);
          if (Number.isFinite(v)) return emitConst(v);
        }
        throw new RangeError(`toTensorFlowGraph: unbound symbol '${n.name}'`);
      }
      case 'call': {
        const argName = lower(n.arg);
        if (n.fn === 'log10' || n.fn === 'log2') {
          const logName = fresh('log');
          nodes.push({ name: logName, op: 'Log', inputs: [argName] });
          const denom = emitConst(n.fn === 'log10' ? Math.LN10 : Math.LN2);
          const outName = fresh(n.fn);
          nodes.push({ name: outName, op: 'RealDiv', inputs: [logName, denom] });
          return outName;
        }
        const tfUnaryOp = TF_UNARY_OP[n.fn];
        if (tfUnaryOp === undefined) {
          throw new RangeError(`toTFGraph: unsupported scalar function "${n.fn}"`);
        }
        const outName = fresh(n.fn);
        nodes.push({ name: outName, op: tfUnaryOp, inputs: [argName] });
        return outName;
      }
      case 'op': {
        if (n.args.length === 0) {
          return emitConst(n.op === '*' || n.op === '/' ? 1 : 0);
        }
        if (n.args.length === 1) {
          const inner = lower(n.args[0]!);
          if (n.op === '-') {
            const negName = fresh('neg');
            nodes.push({ name: negName, op: 'Neg', inputs: [inner] });
            return negName;
          }
          return inner;
        }
        const tfOp = TF_BINARY_OP[n.op];
        if (tfOp === undefined) {
          throw new RangeError(`toTFGraph: unsupported scalar operator "${n.op}"`);
        }
        let acc = lower(n.args[0]!);
        for (let i = 1; i < n.args.length; i += 1) {
          const rhs = lower(n.args[i]!);
          const outName = fresh(tfOp.toLowerCase());
          nodes.push({ name: outName, op: tfOp, inputs: [acc, rhs] });
          acc = outName;
        }
        return acc;
      }
    }
  }

  const output = lower(bound);
  return {
    format: 'tfjs-graph-model-ir',
    schemaVersion: 1,
    inputs,
    output,
    nodes,
  };
}

/**
 * Export a {@link ScalarNode} as a plain, JSON-serializable ONNX IR-compatible
 * graph descriptor (`onnx-json-ir`, opset 18, zero runtime dependencies).
 *
 * `log10(x)` and `log2(x)` are lowered to `Div(Log(x), Const(ln(10)))` and
 * `Div(Log(x), Const(ln(2)))` using standard ONNX opset 18 operators.
 *
 * @param node - Canonical {@link ScalarNode} tree.
 * @param options - Optional variable list and fitted parameter bindings.
 * @returns Plain JSON-serializable {@link OnnxGraphDescriptor}.
 */
export function toOnnxGraph(
  node: ScalarNode,
  options?: ScalarGraphExportOptions
): OnnxGraphDescriptor {
  const bound = bindScalarParameters(node, options?.parameterNames, options?.parameters);
  const inputNames = (options?.variables ?? scalarSymbols(bound)).slice();
  const inputSet = new Set(inputNames);
  const initializers: OnnxGraphInitializer[] = [];
  const nodes: OnnxGraphNode[] = [];
  let nextId = 0;
  const fresh = (prefix: string): string => `${prefix}_${nextId++}`;

  function emitInit(value: number): string {
    const name = fresh('init');
    initializers.push({ name, dataType: 'DOUBLE', dims: [], doubleData: [value] });
    return name;
  }

  function lower(n: ScalarNode): string {
    switch (n.kind) {
      case 'number':
        return emitInit(n.value);
      case 'symbol': {
        if (inputSet.has(n.name)) return n.name;
        if (NUMERIC_LITERAL.test(n.name)) {
          const v = Number(n.name);
          if (Number.isFinite(v)) return emitInit(v);
        }
        throw new RangeError(`toOnnxGraph: unbound symbol '${n.name}'`);
      }
      case 'call': {
        const argName = lower(n.arg);
        if (n.fn === 'log10' || n.fn === 'log2') {
          const logOut = fresh('log');
          nodes.push({
            name: `${logOut}_node`,
            opType: 'Log',
            inputs: [argName],
            outputs: [logOut],
          });
          const denom = emitInit(n.fn === 'log10' ? Math.LN10 : Math.LN2);
          const outName = fresh(n.fn);
          nodes.push({
            name: `${outName}_node`,
            opType: 'Div',
            inputs: [logOut, denom],
            outputs: [outName],
          });
          return outName;
        }
        const onnxUnaryOp = ONNX_UNARY_OP[n.fn];
        if (onnxUnaryOp === undefined) {
          throw new RangeError(`toONNXGraph: unsupported scalar function "${n.fn}"`);
        }
        const outName = fresh(n.fn);
        nodes.push({
          name: `${outName}_node`,
          opType: onnxUnaryOp,
          inputs: [argName],
          outputs: [outName],
        });
        return outName;
      }
      case 'op': {
        if (n.args.length === 0) {
          return emitInit(n.op === '*' || n.op === '/' ? 1 : 0);
        }
        if (n.args.length === 1) {
          const inner = lower(n.args[0]!);
          if (n.op === '-') {
            const negOut = fresh('neg');
            nodes.push({
              name: `${negOut}_node`,
              opType: 'Neg',
              inputs: [inner],
              outputs: [negOut],
            });
            return negOut;
          }
          return inner;
        }
        const onnxOp = ONNX_BINARY_OP[n.op];
        if (onnxOp === undefined) {
          throw new RangeError(`toONNXGraph: unsupported scalar operator "${n.op}"`);
        }
        let acc = lower(n.args[0]!);
        for (let i = 1; i < n.args.length; i += 1) {
          const rhs = lower(n.args[i]!);
          const outName = fresh(onnxOp.toLowerCase());
          nodes.push({
            name: `${outName}_node`,
            opType: onnxOp,
            inputs: [acc, rhs],
            outputs: [outName],
          });
          acc = outName;
        }
        return acc;
      }
    }
  }

  const outputName = lower(bound);
  return {
    format: 'onnx-json-ir',
    irVersion: 9,
    opsetImport: [{ domain: '', version: 18 }],
    inputs: inputNames.map((name) => ({ name, dataType: 'DOUBLE' as const })),
    outputs: [{ name: outputName, dataType: 'DOUBLE' as const }],
    initializers,
    nodes,
  };
}

function csvEscape(cell: string): string {
  if (cell.includes(',') || cell.includes('"') || cell.includes('\n') || cell.includes('\r')) {
    return `"${cell.replaceAll('"', '""')}"`;
  }
  return cell;
}

/**
 * Export a scored Pareto front as a PySR-compatible `hall_of_fame.csv` string
 * with columns `Complexity,Loss,Equation`.
 *
 * @param scored - Scored Pareto front rows.
 * @param options - Optional fitted parameters and `precision`.
 * @returns RFC 4180 CSV text.
 * @throws RangeError when a row has non-finite complexity, invalid `precision`, or mismatched `fittedParameters` length.
 */
export function frontToCsv(
  scored: readonly ScoredCandidate<ScalarNode>[],
  options?: FrontCsvOptions
): string {
  const precision = validatePrecision(options?.precision, 'frontToCsv');
  if (
    options?.fittedParameters !== undefined &&
    options.fittedParameters.length !== scored.length
  ) {
    throw new RangeError(
      `frontToCsv: fittedParameters length (${options.fittedParameters.length}) must match scored length (${scored.length})`
    );
  }
  const lines: string[] = ['Complexity,Loss,Equation'];
  for (let i = 0; i < scored.length; i += 1) {
    const row = scored[i]!;
    if (!Number.isFinite(row.complexity)) {
      throw new RangeError(
        `frontToCsv: row ${i} has complexity ${String(row.complexity)}; it must be finite`
      );
    }
    const lossText =
      Number.isFinite(row.loss) && precision !== undefined
        ? row.loss.toPrecision(precision)
        : String(row.loss);
    const equation = scalarToEquationString(row.item, {
      parameterNames: options?.parameterNames,
      parameters: options?.fittedParameters?.[i],
      precision,
    });
    lines.push(`${row.complexity},${lossText},${csvEscape(equation)}`);
  }
  return lines.join('\n');
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let i = 0;
  while (i <= line.length) {
    if (i < line.length && line[i] === '"') {
      i += 1;
      let cell = '';
      while (i < line.length) {
        if (line[i] === '"') {
          if (line[i + 1] === '"') {
            cell += '"';
            i += 2;
          } else {
            i += 1;
            break;
          }
        } else {
          cell += line[i]!;
          i += 1;
        }
      }
      fields.push(cell);
      if (i < line.length && line[i] === ',') {
        i += 1;
      } else {
        break;
      }
    } else {
      const comma = line.indexOf(',', i);
      if (comma === -1) {
        fields.push(line.slice(i));
        break;
      }
      fields.push(line.slice(i, comma));
      i = comma + 1;
    }
  }
  return fields;
}

/**
 * Parse a PySR-compatible `Complexity,Loss,Equation` CSV string into structured rows.
 * Pure string parsing — never calls `eval` or `new Function`.
 *
 * @param csv - CSV text previously produced by {@link frontToCsv} or PySR.
 * @returns Parsed {@link EquationCsvRow} entries.
 * @throws TypeError when `csv` is not a string.
 * @throws RangeError when the CSV header or any row is malformed.
 */
export function parseEquationCsv(csv: string): EquationCsvRow[] {
  if (typeof csv !== 'string') {
    throw new TypeError(`parseEquationCsv: expected a CSV string, got ${typeof csv}`);
  }
  const normalized = csv.replaceAll('\r\n', '\n').trim();
  if (normalized.length === 0) {
    throw new RangeError('parseEquationCsv: CSV input is empty');
  }
  const lines = normalized.split('\n');
  const header = parseCsvLine(lines[0]!).map((h) => h.trim());
  if (
    header.length < 3 ||
    header[0] !== 'Complexity' ||
    header[1] !== 'Loss' ||
    header[2] !== 'Equation'
  ) {
    throw new RangeError(
      `parseEquationCsv: expected header 'Complexity,Loss,Equation', got '${lines[0]}'`
    );
  }
  const rows: EquationCsvRow[] = [];
  for (let idx = 1; idx < lines.length; idx += 1) {
    const rawLine = lines[idx]!.trim();
    if (rawLine.length === 0) continue;
    const cols = parseCsvLine(rawLine);
    if (cols.length < 3) {
      throw new RangeError(`parseEquationCsv: row ${idx} has fewer than 3 columns`);
    }
    const complexity = Number(cols[0]!.trim());
    const loss = Number(cols[1]!.trim());
    if (!Number.isFinite(complexity)) {
      throw new RangeError(`parseEquationCsv: row ${idx} has invalid complexity '${cols[0]}'`);
    }
    if (cols[1]!.trim() !== 'NaN' && Number.isNaN(loss)) {
      throw new RangeError(`parseEquationCsv: row ${idx} has invalid loss '${cols[1]}'`);
    }
    rows.push({
      complexity,
      loss,
      equation: cols[2]!,
    });
  }
  return rows;
}

/**
 * Shared LaTeX `tabular` formatter used by `frontToLatexTable` and
 * `SymbolicRegressor.toLatexTable` to avoid duplicate formatting logic.
 *
 * @internal
 */
export function renderFrontLatexTable(
  scored: readonly ScoredCandidate<ScalarNode>[],
  renderTex: (node: ScalarNode) => string,
  precision = 6
): string {
  if (!Number.isInteger(precision) || precision < 1 || precision > MAX_PRECISION) {
    throw new RangeError(
      `frontToLatexTable: precision must be an integer from 1 to ${MAX_PRECISION}, got ${String(precision)}`
    );
  }
  const formatCell = (value: number | null): string => {
    if (value === null) return '';
    if (value === Infinity) return '$\\infty$';
    if (value === -Infinity) return '$-\\infty$';
    if (Number.isNaN(value)) return 'NaN';
    return value.toPrecision(precision);
  };
  const lines: string[] = ['\\begin{tabular}{cccc}', 'complexity & loss & score & equation \\\\'];
  scored.forEach((row, index) => {
    if (!Number.isFinite(row.complexity)) {
      throw new RangeError(
        `frontToLatexTable: row ${index} has complexity ${String(row.complexity)}; it must be finite`
      );
    }
    const equation = `$${renderTex(row.item)}$`;
    const loss = formatCell(row.loss);
    const score = formatCell(row.score);
    lines.push(`${row.complexity} & ${loss} & ${score} & ${equation} \\\\`);
  });
  lines.push('\\end{tabular}');
  return lines.join('\n');
}
