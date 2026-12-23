/**
 * Scikit-learn / PySR style {@link SymbolicRegressor} and
 * {@link MultitargetSymbolicRegressor} estimators wrapping {@link searchScalars}.
 *
 * Provides `fit`, `predict`, `predictGradient`, `score` ($R^2$), `getBest`,
 * `equations`, checkpointed `warmStart` resume, structured/TensorBoard logging,
 * genealogy tracing, code/graph exports (JS, SymPy, JAX, PyTorch, TF.js, ONNX),
 * and safe JSON/CSV persistence (validating every `ScalarNode` through
 * `createScalarBuilder().from(...)` with zero `eval` or `new Function`).
 *
 * 100% browser-safe: zero `node:fs` imports; optional {@link RegressorStorageAdapter}
 * lets callers persist files to any storage backend.
 *
 * @packageDocumentation
 */

import { createSeededRng, pairwiseSum } from '@danielsimonjr/mathts-core';
import type { AbortSignalLike } from '@danielsimonjr/mathts-core/internal';
import {
  createScalarBuilder,
  hasScalarBinaryOperator,
  hasScalarNaryOperator,
  hasScalarUnaryOperator,
  SCALAR_FUNCTION_LOWERING,
  scalarCanonicalKey,
  type ScalarComplexityWeights,
  type ScalarFunctionName,
  type ScalarGrammar,
  type ScalarNode,
  type ScalarOperator,
} from '@danielsimonjr/mathts-expression';
import {
  scalarOperatorSet,
  type ScalarOperatorEntry,
  type ScalarOperatorsByArity,
} from './user-operators/operator-set.js';
import type { NamedScalarLoss } from './fit-scalar.js';
import type { ScoredCandidate } from './pareto-front.js';
import { selectFrontModel } from './pareto-front.js';
import type { ScalarPopulationParallelOptions } from './scalar-batch-parallel.js';
import {
  compileScalar,
  compileScalarVariableGradient,
  type CompiledScalar,
  type CompiledScalarVariableGradient,
} from './scalar-compile.js';
import {
  frontToCsv,
  renderFrontLatexTable,
  scalarToEquationString,
  sympy2jax,
  sympy2torch,
  toJaxSource,
  toJsSource,
  toOnnxGraph,
  toSympySource,
  toTensorFlowGraph,
  toTorchSource,
  type FrontCsvOptions,
  type JaxExport,
  type OnnxGraphDescriptor,
  type ScalarCodeExportOptions,
  type TensorFlowGraphDescriptor,
  type TorchExport,
} from './scalar-export.js';
import {
  DEFAULT_BINARY_OPERATORS,
  DEFAULT_UNARY_OPERATORS,
  type ExpressionSpec,
} from './scalar-extensions.js';
import { denoiseTarget, type DenoiseTargetOptions } from './data-scale/denoise.js';
import { selectKFeatures } from './data-scale/feature-selection.js';
import type { ScalarBatchingOptions } from './data-scale/row-batches.js';
import type { ScalarEvolutionOptions } from './evolution/evolution-options.js';
import {
  AbstractExpressionSpec,
  type ExpressionSpecExports,
  type ScalarExpressionView,
} from './expression-specs/abstract-expression-spec.js';
import type { ScalarPrecision } from './tape-engine/scalar-precision.js';
import type { AbstractLoggerSpec, TracingFrontEntry, TracingRecord } from './scalar-logger.js';
import {
  searchScalars,
  validateSearchCheckpoint,
  type ScalarDimensionFilter,
  type ScalarEarlyStopOptions,
  type ScalarFitOptions,
  type ScalarSearchOptions,
  type ScalarSearchResult,
  type ScalarSearchStopReason,
  type ScalarWarmupMaxSizeOptions,
  type SearchCheckpoint,
  type SerializedSearchNumber,
} from './scalar-search.js';
import { renderScalarTex } from './scalar-simplifier.js';

const regressorBuilder = createScalarBuilder();
const DEFAULT_MAX_EVALUATIONS = 200;
const DEFAULT_MAX_SIZE = 10;
const DEFAULT_LITERALS: readonly number[] = [1, 2];

/** Columnar feature table accepted by {@link SymbolicRegressor.fit} and {@link SymbolicRegressor.predict}. */
export interface ColumnarFeatureInput {
  readonly columns: readonly Float64Array[];
  readonly variables?: readonly string[];
}

/**
 * Input feature matrix accepted by {@link SymbolicRegressor} and
 * {@link MultitargetSymbolicRegressor}:
 * - 2D row-major matrix (`[nSamples][nFeatures]`)
 * - 1D `Float64Array` for single-feature datasets (`[nSamples]`)
 * - Named column record (`{ x: Float64Array | number[], ... }`)
 * - Explicit columnar table (`{ columns: Float64Array[], variables?: string[] }`)
 */
export type FeatureMatrixInput =
  | readonly (readonly number[] | Float64Array)[]
  | Float64Array
  | Readonly<Record<string, Float64Array | readonly number[]>>
  | ColumnarFeatureInput;

/** Single-target response vector accepted by {@link SymbolicRegressor.fit} and {@link SymbolicRegressor.score}. */
export type TargetVectorInput =
  Float64Array | readonly number[] | readonly (readonly number[] | Float64Array)[];

/** Multi-target response matrix (`[nSamples][nout]`) accepted by {@link MultitargetSymbolicRegressor}. */
export type MultiTargetMatrixInput = readonly (readonly number[] | Float64Array)[];

/**
 * Browser-safe text storage adapter for persisting equation CSVs, checkpoints,
 * and trace logs without importing `node:fs`.
 */
export interface RegressorStorageAdapter {
  /** Write UTF-8 text content to a logical `path`. */
  writeText(path: string, content: string): void;
  /** Optional reader used by `SymbolicRegressor.fromFile(path, { storageAdapter })`. */
  readText?(path: string): string;
}

/** Configuration options for {@link SymbolicRegressor} and {@link MultitargetSymbolicRegressor}. */
export interface SymbolicRegressorOptions extends ScalarEvolutionOptions {
  /** Explicit grammar. When omitted, built from `binaryOperators`, `unaryOperators`, `literals`, `parameters`, `maxSize`, `maxDepth`. */
  readonly grammar?: ScalarGrammar;
  /** Input feature names. Defaults to `x0, x1, ...` derived from `X` in `fit`. */
  readonly variables?: readonly string[];
  /**
   * Allowed binary operators when `grammar` is omitted: names, handles of
   * `defineScalarOperator`, or formulas (`'hill(x, k) = x / (k + x)'`).
   * Default `['+', '-', '*', '/']`.
   */
  readonly binaryOperators?: readonly ScalarOperatorEntry[];
  /**
   * Allowed unary functions when `grammar` is omitted, in the same forms.
   * Default `['sin', 'cos', 'exp', 'ln']`.
   */
  readonly unaryOperators?: readonly ScalarOperatorEntry[];
  /**
   * Operators keyed by number of arguments (PySR `operators`), for example
   * `{ 1: ['sin'], 2: ['+', '*'], 3: ['clamp'] }`. An arity that is not a key has
   * no operators. Cannot be combined with `binaryOperators` or `unaryOperators`.
   */
  readonly operators?: ScalarOperatorsByArity;
  /** Numeric literal pool when `grammar` is omitted. Default `[1, 2]`. */
  readonly literals?: readonly number[];
  /** Named free parameters fitted per candidate expression. Default `[]`. */
  readonly parameters?: readonly string[];
  /** Maximum raw tree size when `grammar` is omitted. Default `10`. */
  readonly maxSize?: number;
  /** Optional maximum tree depth when `grammar` is omitted. */
  readonly maxDepth?: number;
  /** Deterministic integer or string seed. Default `0`. */
  readonly seed?: number | string;
  /** Evaluation budget per `fit()` call (defaults to `200` when both `maxEvaluations` and `iterations` are omitted). */
  readonly maxEvaluations?: number;
  /** Maximum outer evolution generations per `fit()` call. */
  readonly iterations?: number;
  /** Population size per island. */
  readonly populationSize?: number;
  /** Number of independent islands. */
  readonly populations?: number;
  /** Tournament size. */
  readonly tournamentSize?: number;
  /** Tournament selection probability. */
  readonly tournamentP?: number;
  /** Offspring cycles per generation. */
  readonly cyclesPerGeneration?: number;
  /** Parameter optimization probability. */
  readonly optimizeProbability?: number;
  /** Subtree crossover probability. */
  readonly crossoverProbability?: number;
  /** Constant perturbation factor. */
  readonly perturbationFactor?: number;
  /** Migration fraction replaced. */
  readonly fractionReplaced?: number;
  /** Toggle simulated annealing. */
  readonly annealing?: boolean;
  /** Initial annealing temperature. */
  readonly initialTemperature?: number;
  /** Constant parsimony penalty. */
  readonly parsimony?: number;
  /** Adaptive parsimony toggle. */
  readonly adaptiveParsimony?: boolean;
  /** Adaptive parsimony scaling. */
  readonly adaptiveParsimonyScaling?: number;
  /** Residual loss function (`'l2' | 'l1' | 'huber'`). */
  readonly loss?: NamedScalarLoss;
  /** Huber loss threshold. */
  readonly huberDelta?: number;
  /** Invalid-row ranking policy. */
  readonly invalidRows?: 'reject' | 'penalize';
  /** Per-node complexity weights. */
  readonly complexityWeights?: ScalarComplexityWeights;
  /** Custom complexity function (mutually exclusive with `complexityWeights`). */
  readonly complexityOf?: (node: ScalarNode) => number;
  /** Parameter fitting options. */
  readonly fit?: ScalarFitOptions;
  /** Candidate simplification mode. */
  readonly simplify?: 'off' | 'constants' | 'algebraic';
  /** Opt-in SI dimension filter. */
  readonly dimensions?: ScalarDimensionFilter;
  /** Front model selection mode (`'best' | 'accuracy' | 'score'`). Default `'best'`. */
  readonly modelSelection?: 'accuracy' | 'score' | 'best';
  /** Best-loss factor forwarded to `selectFrontModel`. */
  readonly bestLossFactor?: number;
  /** Early stopping criteria. */
  readonly earlyStop?: ScalarEarlyStopOptions;
  /** Gradual `maxSize` warm-up schedule. */
  readonly warmupMaxSize?: ScalarWarmupMaxSizeOptions;
  /** Wall-clock budget in milliseconds. */
  readonly maxWallClockMs?: number;
  /** Initial seed trees. */
  readonly seeds?: readonly ScalarNode[];
  /** Worker-pool scoring configuration. */
  readonly parallel?: ScalarPopulationParallelOptions;

  /** Unique run identifier (`run_id`). Default `'run-<seed>'`. */
  readonly runId?: string;
  /** Logical output directory label (`output_directory`). Browser-safe metadata unless `storageAdapter` is supplied. */
  readonly outputDirectory?: string;
  /** Resume evolution from previous checkpoint on subsequent `fit()` calls (`warm_start`). Default `false`. */
  readonly warmStart?: boolean;
  /** Significant digits for formatted equations (`print_precision`, integer 1..100). */
  readonly printPrecision?: number;
  /** Logger for per-generation scalar telemetry (`logger_spec`). */
  readonly loggerSpec?: AbstractLoggerSpec;
  /** Record per-generation Pareto/search trace during `fit()` (`use_tracing`). Default `false`. */
  readonly useTracing?: boolean;
  /** Logical filename for trace JSONL output (`tracing_file`). Default `'trace.jsonl'`. */
  readonly tracingFile?: string;
  /** Include `jaxFormat` column on `equations()` rows (`output_jax_format`). Default `false`. */
  readonly outputJaxFormat?: boolean;
  /** Include `torchFormat` column on `equations()` rows (`output_torch_format`). Default `false`. */
  readonly outputTorchFormat?: boolean;
  /** Custom SymPy function mappings (`extra_sympy_mappings`). */
  readonly extraSympyMappings?: Readonly<Record<string, string>>;
  /** Custom JAX function mappings (`extra_jax_mappings`). */
  readonly extraJaxMappings?: Readonly<Record<string, string>>;
  /** Custom PyTorch function mappings (`extra_torch_mappings`). */
  readonly extraTorchMappings?: Readonly<Record<string, string>>;
  /** Custom JavaScript function mappings. */
  readonly extraJsMappings?: Readonly<Record<string, string>>;
  /**
   * What is evolved (`expression_spec`): a `TemplateExpressionSpec`, a
   * `GraphExpressionSpec` or another {@link AbstractExpressionSpec}. A plain object is
   * only copied to `expressionSpec_` and can describe standard expressions only.
   */
  readonly expressionSpec?: AbstractExpressionSpec | Partial<ExpressionSpec>;
  /** Bits of the numbers in the search and in `predict`: 16, 32 or 64 (default). */
  readonly precision?: ScalarPrecision;
  /** Breeds on random batches of rows (`batching`, `batch_size`). */
  readonly batching?: ScalarBatchingOptions;
  /**
   * Smooths `y` with {@link denoiseTarget} before the search (`denoise`). An object sets
   * the restarts and the seed; the default seed is the one of the regressor, or 0 when
   * that is a string.
   */
  readonly denoise?: boolean | Pick<DenoiseTargetOptions, 'restarts' | 'seed'>;
  /**
   * Searches on the `k` most important features only (`select_k_features`), see
   * {@link selectKFeatures}. Cannot be combined with `selectionMask`.
   */
  readonly selectKFeatures?: number;
  /**
   * Loss added to an equation whose units do not match `xUnits` and `yUnits`
   * (`dimensional_constraint_penalty`). Omitted: such an equation is rejected.
   */
  readonly dimensionalConstraintPenalty?: number;
  /** Boolean feature selection mask (`selection_mask_`). */
  readonly selectionMask?: readonly boolean[];
  /** Optional browser-safe storage adapter for writing/reading artifacts. */
  readonly storageAdapter?: RegressorStorageAdapter;
}

/** Per-call overrides for {@link SymbolicRegressor.fit}. */
export interface SymbolicRegressorFitOptions {
  /** Override variable names for this fit call. */
  readonly variables?: readonly string[];
  /** Per-row non-negative finite weights. */
  readonly rowWeights?: Float64Array;
  /** Cancellation signal. */
  readonly signal?: AbortSignalLike;
  /** Explicit checkpoint to resume from (overrides `warmStart` state for this call). */
  readonly resumeFrom?: SearchCheckpoint;
  /** Boolean feature selection mask overriding `options.selectionMask`. */
  readonly selectionMask?: readonly boolean[];
  /** Override evaluation budget for this call. */
  readonly maxEvaluations?: number;
  /** Override generation limit for this call. */
  readonly iterations?: number;
  /**
   * Units of the features (`X_units`), by name or in the order of the features, for
   * example `['m', 'm/s^2']`. `''` or a feature that is not named has no unit.
   */
  readonly xUnits?: readonly string[] | Readonly<Record<string, string>>;
  /** Unit of the target (`y_units`). {@link MultitargetSymbolicRegressor} takes a list too. */
  readonly yUnits?: string | readonly string[];
  /**
   * Points at which the denoised target is read (`Xresampled`); the search runs on them.
   * Needs `denoise`, and the features of `X`.
   */
  readonly resampled?: FeatureMatrixInput;
  /** Internal target index tag used by {@link MultitargetSymbolicRegressor}. */
  readonly targetIndex?: number;
}

/** Options for {@link SymbolicRegressor.equations}. */
export interface RegressorEquationsOptions {
  /** Significant digits for equation formatting (defaults to `printPrecision`). */
  readonly precision?: number;
  /** Include `jaxFormat` field (defaults to `options.outputJaxFormat`). */
  readonly outputJaxFormat?: boolean;
  /** Include `torchFormat` field (defaults to `options.outputTorchFormat`). */
  readonly outputTorchFormat?: boolean;
  /** Include `jsFormat` field. Default `false`. */
  readonly outputJsFormat?: boolean;
  /** Include `sympyFormat` field. Default `false`. */
  readonly outputSympyFormat?: boolean;
}

/** One Pareto-front equation row returned by {@link SymbolicRegressor.equations} and {@link SymbolicRegressor.getBest}. */
export interface RegressorEquationRow {
  readonly index: number;
  readonly complexity: number;
  readonly loss: number;
  readonly score: number | null;
  readonly node: ScalarNode;
  readonly key: string;
  readonly equation: string;
  readonly tex: string;
  readonly parameterNames: readonly string[];
  readonly parameters: Float64Array;
  /** The parts of the equation when `fit()` ran with an `expressionSpec`. */
  readonly expression?: ScalarExpressionView;
  readonly jsFormat?: string;
  readonly jaxFormat?: string;
  readonly torchFormat?: string;
  readonly sympyFormat?: string;
}

/** Serialized Pareto-front row inside {@link SerializedSymbolicRegressor}. */
export interface SerializedRegressorRow {
  readonly complexity: number;
  readonly loss: SerializedSearchNumber;
  readonly score: SerializedSearchNumber | null;
  readonly node: ScalarNode;
  readonly key: string;
  readonly equation: string;
  readonly tex: string;
  readonly parameters: readonly number[];
}

/** Plain JSON-serializable persistence envelope for {@link SymbolicRegressor}. */
export interface SerializedSymbolicRegressor {
  readonly schemaVersion: 1;
  readonly kind: 'SymbolicRegressor';
  readonly runId: string;
  readonly outputDirectory: string | null;
  readonly seed: number | string;
  readonly warmStart: boolean;
  readonly printPrecision?: number;
  /** Bits of the numbers in the search and in `predict` when not 64. */
  readonly precision?: ScalarPrecision;
  readonly useTracing: boolean;
  readonly tracingFile: string | null;
  readonly outputJaxFormat: boolean;
  readonly outputTorchFormat: boolean;
  readonly modelSelection: 'accuracy' | 'score' | 'best';
  readonly bestLossFactor?: number;
  readonly extraSympyMappings?: Readonly<Record<string, string>>;
  readonly extraJaxMappings?: Readonly<Record<string, string>>;
  readonly extraTorchMappings?: Readonly<Record<string, string>>;
  readonly extraJsMappings?: Readonly<Record<string, string>>;
  readonly nout: number;
  readonly variables: readonly string[];
  readonly inputVariables: readonly string[];
  readonly selectionMask: readonly boolean[] | null;
  readonly expressionSpec: ExpressionSpec | null;
  readonly parameterNames: readonly string[];
  readonly selectedIndex: number;
  readonly evaluations: number;
  readonly stopReason: ScalarSearchStopReason | null;
  readonly front: readonly SerializedRegressorRow[];
  readonly equationFileContents: string | null;
  readonly checkpoint: SearchCheckpoint | null;
  readonly trace: readonly TracingRecord[];
}

/** Options for {@link SymbolicRegressor.fromJSON} and {@link SymbolicRegressor.fromFile}. */
export interface RegressorDeserializeOptions {
  /** Optional logger to attach to the restored regressor. */
  readonly loggerSpec?: AbstractLoggerSpec;
  /** Optional storage adapter for reading path-based files or saving future fits. */
  readonly storageAdapter?: RegressorStorageAdapter;
}

/** Plain JSON-serializable persistence envelope for {@link MultitargetSymbolicRegressor}. */
export interface SerializedMultitargetSymbolicRegressor {
  readonly schemaVersion: 1;
  readonly kind: 'MultitargetSymbolicRegressor';
  readonly runId: string;
  readonly outputDirectory: string | null;
  readonly nout: number;
  readonly estimators: readonly SerializedSymbolicRegressor[];
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function encodeJsonNumber(value: number): SerializedSearchNumber {
  if (Number.isFinite(value)) return value;
  if (value === Number.POSITIVE_INFINITY) return 'Infinity';
  if (value === Number.NEGATIVE_INFINITY) return '-Infinity';
  return 'NaN';
}

function decodeJsonNumber(raw: unknown, label: string): number {
  if (typeof raw === 'number') return raw;
  if (raw === 'Infinity') return Number.POSITIVE_INFINITY;
  if (raw === '-Infinity') return Number.NEGATIVE_INFINITY;
  if (raw === 'NaN') return Number.NaN;
  throw new TypeError(`SymbolicRegressor.fromJSON: ${label} must be a number or non-finite tag`);
}

function isColumnarInput(value: Record<string, unknown>): value is {
  columns: readonly Float64Array[];
  variables?: readonly string[];
} {
  return (
    Array.isArray(value.columns) &&
    value.columns.every((col) => col instanceof Float64Array) &&
    (value.variables === undefined || Array.isArray(value.variables))
  );
}

interface NormalizedFeatures {
  readonly nRows: number;
  readonly columns: Float64Array[];
  readonly names: string[];
  readonly namedRecord: boolean;
}

function normalizeFeatures(
  X: FeatureMatrixInput,
  fnName: string,
  expectedNames?: readonly string[]
): NormalizedFeatures {
  if (X instanceof Float64Array) {
    return {
      nRows: X.length,
      columns: [X],
      names: [expectedNames?.[0] ?? 'x0'],
      namedRecord: false,
    };
  }
  if (Array.isArray(X)) {
    const nRows = X.length;
    if (nRows === 0) {
      return { nRows: 0, columns: [], names: [], namedRecord: false };
    }
    const firstRow: unknown = X[0];
    if (!Array.isArray(firstRow) && !(firstRow instanceof Float64Array)) {
      throw new TypeError(
        `${fnName}: X must be a 2D array of numbers, Float64Array, or column map`
      );
    }
    const nCols = firstRow.length;
    const columns = Array.from({ length: nCols }, () => new Float64Array(nRows));
    for (let r = 0; r < nRows; r += 1) {
      const row: unknown = X[r];
      if (!Array.isArray(row) && !(row instanceof Float64Array)) {
        throw new TypeError(`${fnName}: X[${r}] must be an array or Float64Array`);
      }
      if (row.length !== nCols) {
        throw new RangeError(`${fnName}: X[${r}] has length ${row.length}, expected ${nCols}`);
      }
      for (let c = 0; c < nCols; c += 1) {
        const val: unknown = row[c];
        if (typeof val !== 'number') {
          throw new TypeError(`${fnName}: X[${r}][${c}] must be a number, got ${typeof val}`);
        }
        columns[c]![r] = val;
      }
    }
    const names = Array.from({ length: nCols }, (_, i) => expectedNames?.[i] ?? `x${i}`);
    return { nRows, columns, names, namedRecord: false };
  }
  if (isPlainRecord(X)) {
    if (isColumnarInput(X)) {
      const cols = X.columns.map((c) => c);
      const nRows = cols.length === 0 ? 0 : cols[0]!.length;
      for (let c = 1; c < cols.length; c += 1) {
        if (cols[c]!.length !== nRows) {
          throw new RangeError(
            `${fnName}: column ${c} length ${cols[c]!.length} does not match ${nRows}`
          );
        }
      }
      const names =
        X.variables !== undefined
          ? X.variables.slice()
          : Array.from({ length: cols.length }, (_, i) => expectedNames?.[i] ?? `x${i}`);
      if (names.length !== cols.length) {
        throw new RangeError(
          `${fnName}: variables length ${names.length} does not match columns length ${cols.length}`
        );
      }
      return { nRows, columns: cols, names, namedRecord: false };
    }
    const keys =
      expectedNames !== undefined &&
      expectedNames.every((k) => Object.prototype.hasOwnProperty.call(X, k))
        ? expectedNames.slice()
        : Object.keys(X);
    const columns: Float64Array[] = [];
    let nRows = -1;
    for (const key of keys) {
      const colRaw: unknown = X[key];
      let col: Float64Array;
      if (colRaw instanceof Float64Array) {
        col = colRaw;
      } else if (Array.isArray(colRaw)) {
        col = new Float64Array(colRaw.length);
        for (let r = 0; r < colRaw.length; r += 1) {
          const v: unknown = colRaw[r];
          if (typeof v !== 'number') {
            throw new TypeError(`${fnName}: column '${key}'[${r}] must be a number`);
          }
          col[r] = v;
        }
      } else {
        throw new TypeError(`${fnName}: column '${key}' must be a Float64Array or number array`);
      }
      if (nRows === -1) {
        nRows = col.length;
      } else if (col.length !== nRows) {
        throw new RangeError(
          `${fnName}: column '${key}' length ${col.length} does not match ${nRows}`
        );
      }
      columns.push(col);
    }
    return { nRows: Math.max(0, nRows), columns, names: keys, namedRecord: true };
  }
  throw new TypeError(`${fnName}: X must be a 2D number array, Float64Array, or column map`);
}

function normalizeTargetVector(y: TargetVectorInput, fnName: string): Float64Array {
  if (y instanceof Float64Array) {
    for (let i = 0; i < y.length; i += 1) {
      if (!Number.isFinite(y[i]!)) {
        throw new RangeError(`${fnName}: y[${i}] must be finite, got ${y[i]}`);
      }
    }
    return y;
  }
  if (!Array.isArray(y)) {
    throw new TypeError(`${fnName}: y must be a Float64Array or number array`);
  }
  const n = y.length;
  if (n === 0) {
    return new Float64Array(0);
  }
  const first: unknown = y[0];
  if (Array.isArray(first) || first instanceof Float64Array) {
    if (first.length !== 1) {
      throw new RangeError(
        `${fnName}: multi-target y with ${first.length} columns requires MultitargetSymbolicRegressor`
      );
    }
    const out = new Float64Array(n);
    for (let i = 0; i < n; i += 1) {
      const row: unknown = y[i];
      if ((!Array.isArray(row) && !(row instanceof Float64Array)) || row.length !== 1) {
        throw new RangeError(`${fnName}: y[${i}] must have length 1`);
      }
      const v: unknown = row[0];
      if (typeof v !== 'number') {
        throw new TypeError(`${fnName}: y[${i}][0] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fnName}: y[${i}][0] must be finite, got ${v}`);
      }
      out[i] = v;
    }
    return out;
  }
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    const v: unknown = y[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: y[${i}] must be a number, got ${typeof v}`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fnName}: y[${i}] must be finite, got ${v}`);
    }
    out[i] = v;
  }
  return out;
}

function normalizeMultiTargets(Y: MultiTargetMatrixInput, fnName: string): Float64Array[] {
  if (!Array.isArray(Y)) {
    throw new TypeError(`${fnName}: Y must be a 2D array of shape [nSamples][nout]`);
  }
  const nRows = Y.length;
  if (nRows === 0) {
    throw new RangeError(`${fnName}: Y must have at least one row`);
  }
  const first: unknown = Y[0];
  if (!Array.isArray(first) && !(first instanceof Float64Array)) {
    throw new TypeError(`${fnName}: Y rows must be arrays or Float64Arrays`);
  }
  const nout = first.length;
  if (nout === 0) {
    throw new RangeError(`${fnName}: Y must have at least one target column`);
  }
  const cols = Array.from({ length: nout }, () => new Float64Array(nRows));
  for (let r = 0; r < nRows; r += 1) {
    const row: unknown = Y[r];
    if (!Array.isArray(row) && !(row instanceof Float64Array)) {
      throw new TypeError(`${fnName}: Y[${r}] must be an array or Float64Array`);
    }
    if (row.length !== nout) {
      throw new RangeError(`${fnName}: Y[${r}] length ${row.length} does not match ${nout}`);
    }
    for (let t = 0; t < nout; t += 1) {
      const v: unknown = row[t];
      if (typeof v !== 'number') {
        throw new TypeError(`${fnName}: Y[${r}][${t}] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fnName}: Y[${r}][${t}] must be finite, got ${v}`);
      }
      cols[t]![r] = v;
    }
  }
  return cols;
}

function validateSelectionMask(
  mask: readonly boolean[] | undefined,
  nCols: number,
  fnName: string
): boolean[] {
  if (mask === undefined) {
    return Array.from({ length: nCols }, () => true);
  }
  if (!Array.isArray(mask)) {
    throw new TypeError(`${fnName}: selectionMask must be an array of booleans`);
  }
  if (mask.length !== nCols) {
    throw new RangeError(
      `${fnName}: selectionMask length (${mask.length}) must equal feature count (${nCols})`
    );
  }
  let selected = 0;
  const copy: boolean[] = [];
  for (let i = 0; i < nCols; i += 1) {
    const bit: unknown = mask[i];
    if (typeof bit !== 'boolean') {
      throw new TypeError(`${fnName}: selectionMask[${i}] must be a boolean`);
    }
    if (bit) selected += 1;
    copy.push(bit);
  }
  if (nCols > 0 && selected === 0) {
    throw new RangeError(`${fnName}: selectionMask must select at least one feature`);
  }
  return copy;
}

function validatePrintPrecision(precision: number | undefined, fnName: string): number | undefined {
  if (precision === undefined) return undefined;
  if (typeof precision !== 'number') {
    throw new TypeError(`${fnName}: printPrecision must be an integer in [1, 100]`);
  }
  if (!Number.isInteger(precision) || precision < 1 || precision > 100) {
    throw new RangeError(
      `${fnName}: printPrecision must be an integer in [1, 100], got ${precision}`
    );
  }
  return precision;
}

function joinLogicalPath(dir: string | null, runId: string, fileName: string): string {
  const base = dir === null || dir.length === 0 ? runId : `${dir.replace(/\/+$/, '')}/${runId}`;
  return `${base}/${fileName}`;
}

function computeR2(yTrue: Float64Array, yPred: Float64Array): number {
  const validY: number[] = [];
  const validPred: number[] = [];
  for (let i = 0; i < yTrue.length; i += 1) {
    const p = yPred[i]!;
    if (Number.isFinite(p)) {
      validY.push(yTrue[i]!);
      validPred.push(p);
    }
  }
  if (validY.length === 0) {
    return Number.NaN;
  }
  const meanY = pairwiseSum(validY) / validY.length;
  const sqRes = validY.map((yi, idx) => {
    const diff = yi - validPred[idx]!;
    return diff * diff;
  });
  const sqTot = validY.map((yi) => {
    const diff = yi - meanY;
    return diff * diff;
  });
  const ssRes = pairwiseSum(sqRes);
  const ssTot = pairwiseSum(sqTot);
  if (ssTot === 0) {
    return ssRes === 0 ? 1 : 0;
  }
  return 1 - ssRes / ssTot;
}

function readStringRecord(raw: unknown): Readonly<Record<string, string>> | undefined {
  if (!isPlainRecord(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v !== 'string') {
      throw new TypeError(`SymbolicRegressor.fromJSON: mapping value for '${k}' must be a string`);
    }
    out[k] = v;
  }
  return out;
}

const VALID_UNARY_SET: ReadonlySet<string> = new Set(Object.keys(SCALAR_FUNCTION_LOWERING));

function isScalarOp(op: unknown): op is ScalarOperator {
  return typeof op === 'string' && hasScalarBinaryOperator(op);
}

function isScalarFn(fn: unknown): fn is ScalarFunctionName {
  return typeof fn === 'string' && (VALID_UNARY_SET.has(fn) || hasScalarUnaryOperator(fn));
}

function parseExpressionSpec(raw: unknown): ExpressionSpec | null {
  if (!isPlainRecord(raw)) return null;
  const kind = raw.kind;
  if (typeof kind !== 'string' || kind === '') return null;
  const variables = Array.isArray(raw.variables)
    ? raw.variables.filter((v): v is string => typeof v === 'string')
    : [];
  const parameters = Array.isArray(raw.parameters)
    ? raw.parameters.filter((p): p is string => typeof p === 'string')
    : [];
  const binaryOperators = Array.isArray(raw.binaryOperators)
    ? raw.binaryOperators.filter(isScalarOp)
    : [];
  const unaryOperators = Array.isArray(raw.unaryOperators)
    ? raw.unaryOperators.filter(isScalarFn)
    : [];
  const naryOperators = Array.isArray(raw.naryOperators)
    ? raw.naryOperators.filter(
        (op): op is ScalarOperator => typeof op === 'string' && hasScalarNaryOperator(op)
      )
    : [];
  const maxSize =
    typeof raw.maxSize === 'number' && Number.isFinite(raw.maxSize) ? raw.maxSize : 10;
  return Object.freeze({
    kind,
    variables,
    parameters,
    binaryOperators,
    unaryOperators,
    ...(naryOperators.length === 0 ? {} : { naryOperators }),
    maxSize,
    ...(typeof raw.maxDepth === 'number' && Number.isFinite(raw.maxDepth)
      ? { maxDepth: raw.maxDepth }
      : {}),
    ...(typeof raw.template === 'string' ? { template: raw.template } : {}),
    ...(typeof raw.maxSharedNodes === 'number' && Number.isInteger(raw.maxSharedNodes)
      ? { maxSharedNodes: raw.maxSharedNodes }
      : {}),
  });
}

function parseStopReason(raw: unknown): ScalarSearchStopReason | null {
  if (
    raw === 'max-evaluations' ||
    raw === 'max-candidates' ||
    raw === 'max-iterations' ||
    raw === 'cancelled' ||
    raw === 'early-stop' ||
    raw === 'time-limit' ||
    raw === 'stalled'
  ) {
    return raw;
  }
  return null;
}

/** Options that {@link SymbolicRegressor} hands to the search as they are. */
const SEARCH_OPTION_KEYS = [
  'mutationWeights',
  'mutations',
  'defaultMutations',
  'mutateConstantNegateProbability',
  'mutationAttempts',
  'skipMutationFailures',
  'topn',
  'hofMigration',
  'fractionReplacedHof',
  'fractionReplacedGuesses',
  'annealingDecay',
  'evolution',
  'plugins',
  'defaultPlugins',
  'precision',
  'batching',
] as const satisfies readonly (keyof ScalarSearchOptions & keyof SymbolicRegressorOptions)[];

function pickDefined<T extends object, K extends keyof T>(
  from: T,
  keys: readonly K[]
): Partial<Pick<T, K>> {
  const out: Partial<Pick<T, K>> = {};
  for (const key of keys) if (from[key] !== undefined) out[key] = from[key];
  return out;
}

/** The dimension filter for the units of the features and of the target. */
function dimensionsFromUnits(
  xUnits: SymbolicRegressorFitOptions['xUnits'],
  yUnits: SymbolicRegressorFitOptions['yUnits'],
  penalty: number | undefined,
  inputVariables: readonly string[]
): ScalarDimensionFilter {
  if (typeof (yUnits ?? '') !== 'string') {
    throw new TypeError('SymbolicRegressor.fit: yUnits must be a string');
  }
  if (Array.isArray(xUnits) && xUnits.length !== inputVariables.length) {
    throw new RangeError(
      `SymbolicRegressor.fit: ${xUnits.length} xUnits for ${inputVariables.length} features`
    );
  }
  const named: Readonly<Record<string, string>> = Array.isArray(xUnits)
    ? Object.fromEntries(inputVariables.map((name, i) => [name, xUnits[i]]))
    : { ...(xUnits as Readonly<Record<string, string>> | undefined) };
  for (const [name, unit] of Object.entries(named)) {
    if (!inputVariables.includes(name)) {
      throw new RangeError(`SymbolicRegressor.fit: xUnits names no feature '${name}'`);
    }
    if (typeof unit !== 'string') {
      throw new TypeError(`SymbolicRegressor.fit: the unit of '${name}' must be a string`);
    }
  }
  return {
    symbols: Object.fromEntries(inputVariables.map((name) => [name, named[name] ?? ''])),
    target: (yUnits as string | undefined) ?? '',
    ...(penalty === undefined ? {} : { penalty }),
  };
}

/**
 * Scikit-learn / PySR style symbolic regression estimator wrapping {@link searchScalars}.
 *
 * Supports `fit`, `predict`, `predictGradient`, `score` ($R^2$), `getBest`,
 * `equations`, checkpointed `warmStart` resume, structured/TensorBoard logging,
 * genealogy tracing, code/graph exports (JavaScript, SymPy, JAX, PyTorch, TF.js, ONNX),
 * and safe JSON/CSV persistence with zero `eval` or `new Function`.
 *
 * @example
 * ```ts
 * import { SymbolicRegressor } from '@danielsimonjr/mathts-functions';
 *
 * const X = [[0], [1], [2], [3]];
 * const y = [0, 2, 6, 12]; // x^2 + x
 * const model = new SymbolicRegressor({
 *   variables: ['x'],
 *   binaryOperators: ['+', '*', '^'],
 *   unaryOperators: [],
 *   literals: [1],
 *   maxSize: 7,
 *   seed: 7,
 *   maxEvaluations: 120,
 * });
 * await model.fit(X, y);
 * const preds = model.predict(X);
 * const r2 = model.score(X, y);
 * ```
 */
export class SymbolicRegressor {
  private readonly options: SymbolicRegressorOptions;
  private front_: ScoredCandidate<ScalarNode>[] = [];
  private fittedParameters_: Float64Array[] = [];
  private parameterNames_: string[] = [];
  private expressions_: readonly ScalarExpressionView[] | null = null;
  private selectedIndex_ = -1;
  private checkpoint_: SearchCheckpoint | null = null;
  private evaluations_ = 0;
  private stopReason_: ScalarSearchStopReason | null = null;
  private compiledCache = new Map<number, CompiledScalar>();
  private gradCompiledCache = new Map<number, CompiledScalarVariableGradient>();

  /** Number of target outputs (`0` before `fit()`, `1` after fitting). */
  nout_ = 0;
  /** Active variable names after applying `selectionMask_`. */
  variables_: readonly string[] = [];
  /** Full input variable names before applying `selectionMask_`. */
  inputVariables_: readonly string[] = [];
  /** Boolean feature selection mask (`null` before `fit()`). */
  selectionMask_: readonly boolean[] | null = null;
  /** Expression specification metadata (`null` before `fit()`). */
  expressionSpec_: ExpressionSpec | null = null;
  /** PySR-compatible `Complexity,Loss,Equation` CSV snapshot (`null` before `fit()`). */
  equationFileContents_: string | null = null;
  /** JSON-serialized {@link SearchCheckpoint} stream (`julia_state_stream_`, `null` before `fit()`). */
  stateStream_: string | null = null;
  /** Per-generation genealogy trace records collected when `useTracing: true`. */
  trace_: readonly TracingRecord[] = [];
  /** Whether `fit()` or `fromJSON()` has populated this estimator. */
  isFitted_ = false;
  /** Run identifier for logging, tracing, and storage paths. */
  readonly runId_: string;
  /** Logical output directory label (`null` when omitted). */
  readonly outputDirectory_: string | null;
  /** Logical trace filename (`null` when `useTracing` is `false`). */
  readonly tracingFile_: string | null;

  constructor(options: SymbolicRegressorOptions = {}) {
    const rawOpts: unknown = options;
    if (!isPlainRecord(rawOpts)) {
      throw new TypeError('SymbolicRegressor: options must be a plain object');
    }
    validatePrintPrecision(options.printPrecision, 'SymbolicRegressor');
    if (options.runId !== undefined && typeof options.runId !== 'string') {
      throw new TypeError('SymbolicRegressor: runId must be a string');
    }
    if (options.outputDirectory !== undefined && typeof options.outputDirectory !== 'string') {
      throw new TypeError('SymbolicRegressor: outputDirectory must be a string');
    }
    if (options.tracingFile !== undefined && typeof options.tracingFile !== 'string') {
      throw new TypeError('SymbolicRegressor: tracingFile must be a string');
    }
    if (
      options.operators !== undefined &&
      (options.binaryOperators !== undefined || options.unaryOperators !== undefined)
    ) {
      throw new RangeError(
        'SymbolicRegressor: operators cannot be combined with binaryOperators or unaryOperators'
      );
    }
    const spec = options.expressionSpec;
    if (
      spec !== undefined &&
      !(spec instanceof AbstractExpressionSpec) &&
      (spec.kind ?? 'standard') !== 'standard'
    ) {
      throw new RangeError(
        `SymbolicRegressor: a plain expressionSpec cannot describe kind '${spec.kind}'; ` +
          'pass an AbstractExpressionSpec such as TemplateExpressionSpec'
      );
    }
    if (options.selectKFeatures !== undefined && options.selectionMask !== undefined) {
      throw new RangeError(
        'SymbolicRegressor: selectKFeatures cannot be combined with selectionMask'
      );
    }
    this.options = { ...options };
    const seedVal = options.seed ?? 0;
    this.runId_ = options.runId ?? `run-${String(seedVal)}`;
    this.outputDirectory_ = options.outputDirectory ?? null;
    this.tracingFile_ = options.useTracing ? (options.tracingFile ?? 'trace.jsonl') : null;
  }

  /** Convenience getter mirroring PySR `equations_`. */
  get equations_(): RegressorEquationRow[] {
    return this.equations();
  }

  /** Total evaluations performed in the most recent fit (cumulative when resumed). */
  get evaluations(): number {
    return this.evaluations_;
  }

  /** Stop reason from the most recent fit (`null` before fitting). */
  get stopReason(): ScalarSearchStopReason | null {
    return this.stopReason_;
  }

  /** Return the latest serializable {@link SearchCheckpoint}, or `null` if unavailable. */
  getCheckpoint(): SearchCheckpoint | null {
    return this.checkpoint_;
  }

  private assertFitted(method: string): void {
    if (!this.isFitted_ || this.front_.length === 0) {
      throw new Error(`SymbolicRegressor.${method}: estimator is not fitted; call fit() first`);
    }
  }

  private resolveRowIndex(rowIndex: number | undefined, method: string): number {
    this.assertFitted(method);
    if (rowIndex === undefined) {
      return this.selectedIndex_ >= 0 ? this.selectedIndex_ : this.front_.length - 1;
    }
    if (typeof rowIndex !== 'number') {
      throw new TypeError(`SymbolicRegressor.${method}: rowIndex must be an integer`);
    }
    if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= this.front_.length) {
      throw new RangeError(
        `SymbolicRegressor.${method}: rowIndex ${rowIndex} out of bounds [0, ${this.front_.length})`
      );
    }
    return rowIndex;
  }

  /** Source text of one equation; the text of the `expressionSpec` when there is one. */
  private sourceText(
    target: keyof ExpressionSpecExports,
    index: number,
    options?: ScalarCodeExportOptions
  ): string {
    const { extraJsMappings, extraJaxMappings, extraTorchMappings, extraSympyMappings } =
      this.options;
    const all: ScalarCodeExportOptions = {
      variables: this.variables_,
      parameterNames: this.parameterNames_,
      parameters: this.fittedParameters_[index],
      precision: this.options.printPrecision,
      extraMappings: {
        js: extraJsMappings,
        jax: extraJaxMappings,
        torch: extraTorchMappings,
        sympy: extraSympyMappings,
      }[target],
      ...options,
    };
    const node = this.front_[index]!.item;
    const spec = this.options.expressionSpec;
    if (spec instanceof AbstractExpressionSpec) return spec.createExports(node, all)[target];
    const write = { js: toJsSource, jax: toJaxSource, torch: toTorchSource, sympy: toSympySource };
    return write[target](node, all);
  }

  private buildEquationRow(index: number, opts?: RegressorEquationsOptions): RegressorEquationRow {
    const row = this.front_[index]!;
    const params = new Float64Array(this.fittedParameters_[index]!);
    const precision = opts?.precision ?? this.options.printPrecision;
    const includeJax = opts?.outputJaxFormat ?? this.options.outputJaxFormat ?? false;
    const includeTorch = opts?.outputTorchFormat ?? this.options.outputTorchFormat ?? false;
    const includeJs = opts?.outputJsFormat ?? false;
    const includeSympy = opts?.outputSympyFormat ?? false;
    const equation = scalarToEquationString(row.item, {
      parameterNames: this.parameterNames_,
      parameters: params,
      precision,
    });
    const tex = renderScalarTex(row.item);
    return {
      index,
      complexity: row.complexity,
      loss: row.loss,
      score: row.score,
      node: row.item,
      key: scalarCanonicalKey(row.item),
      equation,
      tex,
      parameterNames: this.parameterNames_.slice(),
      parameters: params,
      ...(this.expressions_ === null ? {} : { expression: this.expressions_[index]! }),
      ...(includeJs ? { jsFormat: this.sourceText('js', index, { precision }) } : {}),
      ...(includeJax ? { jaxFormat: this.sourceText('jax', index, { precision }) } : {}),
      ...(includeTorch ? { torchFormat: this.sourceText('torch', index, { precision }) } : {}),
      ...(includeSympy ? { sympyFormat: this.sourceText('sympy', index, { precision }) } : {}),
    };
  }

  private resolvePredictionColumns(
    X: FeatureMatrixInput,
    method: string
  ): { nRows: number; activeColumns: Float64Array[] } {
    const normalized = normalizeFeatures(X, `SymbolicRegressor.${method}`, this.inputVariables_);
    if (normalized.nRows === 0) {
      return {
        nRows: 0,
        activeColumns: this.variables_.map(() => new Float64Array(0)),
      };
    }
    const mask = this.selectionMask_;
    if (normalized.namedRecord) {
      const rec = X as Readonly<Record<string, Float64Array | readonly number[]>>;
      const hasAllActive = this.variables_.every((v) =>
        Object.prototype.hasOwnProperty.call(rec, v)
      );
      if (hasAllActive) {
        const activeCols = this.variables_.map((name) => {
          const idx = normalized.names.indexOf(name);
          if (idx >= 0) return normalized.columns[idx]!;
          const raw = rec[name]!;
          return raw instanceof Float64Array ? raw : Float64Array.from(raw);
        });
        return { nRows: normalized.nRows, activeColumns: activeCols };
      }
      throw new RangeError(
        `SymbolicRegressor.${method}: input record is missing required variable(s) [${this.variables_.join(', ')}]`
      );
    }
    if (mask !== null && normalized.columns.length === this.inputVariables_.length) {
      const activeColumns: Float64Array[] = [];
      for (let i = 0; i < mask.length; i += 1) {
        if (mask[i]) activeColumns.push(normalized.columns[i]!);
      }
      return { nRows: normalized.nRows, activeColumns };
    }
    if (normalized.columns.length === this.variables_.length) {
      return { nRows: normalized.nRows, activeColumns: normalized.columns };
    }
    throw new RangeError(
      `SymbolicRegressor.${method}: expected ${this.inputVariables_.length} features, got ${normalized.columns.length}`
    );
  }

  /** The data of the search: the active columns and `target`, denoised when asked for. */
  private prepareTarget(
    activeColumns: readonly Float64Array[],
    target: Float64Array,
    mask: readonly boolean[],
    names: readonly string[],
    fitOptions: SymbolicRegressorFitOptions | undefined
  ): { readonly columns: readonly Float64Array[]; readonly observed: Float64Array } {
    const { denoise = false, seed } = this.options;
    const { resampled } = fitOptions ?? {};
    if (denoise === false) {
      if (resampled !== undefined) {
        throw new RangeError('SymbolicRegressor.fit: resampled needs the option denoise');
      }
      return { columns: activeColumns, observed: target };
    }
    let points: Float64Array[] | undefined;
    if (resampled !== undefined) {
      if (fitOptions?.rowWeights !== undefined) {
        throw new RangeError('SymbolicRegressor.fit: rowWeights have no rows in resampled');
      }
      const { columns } = normalizeFeatures(resampled, 'SymbolicRegressor.fit', names);
      if (columns.length !== mask.length) {
        throw new RangeError(
          `SymbolicRegressor.fit: resampled has ${columns.length} features, X has ${mask.length}`
        );
      }
      points = columns.filter((_, i) => mask[i]);
    }
    return denoiseTarget(activeColumns, target, {
      seed: typeof seed === 'number' ? seed : 0,
      ...(denoise === true ? {} : denoise),
      ...(points === undefined ? {} : { resampled: points }),
    });
  }

  /**
   * Fit the symbolic regression model to feature matrix `X` and target vector `y`.
   *
   * When `warmStart: true` is configured and the estimator has an existing
   * checkpoint, evolution seamlessly resumes from that checkpoint (incrementing
   * `iterations` and/or `maxEvaluations` by this call's budget).
   *
   * @param X - Feature matrix (`[nSamples][nFeatures]`, 1D `Float64Array`, named columns, or columnar table).
   * @param y - Finite target values of length `nSamples`.
   * @param fitOptions - Optional per-fit overrides (`variables`, `rowWeights`, `signal`, `resumeFrom`, `selectionMask`).
   * @returns This fitted {@link SymbolicRegressor} instance.
   */
  async fit(
    X: FeatureMatrixInput,
    y: TargetVectorInput,
    fitOptions?: SymbolicRegressorFitOptions
  ): Promise<this> {
    const requestedVars =
      fitOptions?.variables ?? this.options.variables ?? this.options.grammar?.variables;
    const features = normalizeFeatures(X, 'SymbolicRegressor.fit', requestedVars);
    const target = normalizeTargetVector(y, 'SymbolicRegressor.fit');
    if (features.nRows === 0 || target.length === 0) {
      throw new RangeError('SymbolicRegressor.fit: X and y must have at least one row');
    }
    if (features.nRows !== target.length) {
      throw new RangeError(
        `SymbolicRegressor.fit: X has ${features.nRows} rows, y has ${target.length}`
      );
    }

    const k = this.options.selectKFeatures;
    const numericSeed = typeof this.options.seed === 'number' ? this.options.seed : 0;
    const important =
      k === undefined || fitOptions?.selectionMask !== undefined
        ? undefined
        : selectKFeatures(features.columns, target, k, { seed: numericSeed });
    const mask = validateSelectionMask(
      important === undefined
        ? (fitOptions?.selectionMask ?? this.options.selectionMask)
        : features.columns.map((_, i) => important.includes(i)),
      features.columns.length,
      'SymbolicRegressor.fit'
    );
    const activeVariables: string[] = [];
    const activeColumns: Float64Array[] = [];
    for (let i = 0; i < features.columns.length; i += 1) {
      if (mask[i]) {
        activeVariables.push(features.names[i]!);
        activeColumns.push(features.columns[i]!);
      }
    }
    const { columns: searchColumns, observed } = this.prepareTarget(
      activeColumns,
      target,
      mask,
      features.names,
      fitOptions
    );
    const { xUnits, yUnits } = fitOptions ?? {};
    const { dimensions: dimensionFilter, dimensionalConstraintPenalty } = this.options;
    const hasUnits = xUnits !== undefined || yUnits !== undefined;
    if (hasUnits && dimensionFilter !== undefined) {
      throw new RangeError(
        'SymbolicRegressor.fit: pass xUnits and yUnits, or dimensions, not both'
      );
    }
    if (!hasUnits && dimensionalConstraintPenalty !== undefined) {
      throw new RangeError(
        'SymbolicRegressor.fit: dimensionalConstraintPenalty needs xUnits or yUnits'
      );
    }
    const dimensions = hasUnits
      ? dimensionsFromUnits(xUnits, yUnits, dimensionalConstraintPenalty, features.names)
      : dimensionFilter;

    const operators = scalarOperatorSet(
      this.options.operators ?? {
        1: this.options.unaryOperators ?? DEFAULT_UNARY_OPERATORS,
        2: this.options.binaryOperators ?? DEFAULT_BINARY_OPERATORS,
      }
    );
    const grammar: ScalarGrammar =
      this.options.grammar !== undefined
        ? { ...this.options.grammar, variables: activeVariables }
        : {
            variables: activeVariables,
            binary: operators.binary,
            unary: operators.unary,
            ...(operators.nary.length === 0 ? {} : { nary: operators.nary }),
            literals: this.options.literals ?? DEFAULT_LITERALS,
            parameters: this.options.parameters ?? [],
            maxSize: this.options.maxSize ?? DEFAULT_MAX_SIZE,
            ...(this.options.maxDepth === undefined ? {} : { maxDepth: this.options.maxDepth }),
          };

    const explicitResume = fitOptions?.resumeFrom;
    const implicitWarmResume =
      explicitResume === undefined && this.options.warmStart === true
        ? (this.checkpoint_ ?? undefined)
        : undefined;
    const resumeFrom = explicitResume ?? implicitWarmResume;

    const baseIterations = fitOptions?.iterations ?? this.options.iterations;
    const baseMaxEvaluations =
      fitOptions?.maxEvaluations ??
      this.options.maxEvaluations ??
      (baseIterations === undefined ? DEFAULT_MAX_EVALUATIONS : undefined);

    const effectiveIterations =
      baseIterations !== undefined && implicitWarmResume !== undefined
        ? implicitWarmResume.generation + baseIterations
        : baseIterations;
    const effectiveMaxEvaluations =
      baseMaxEvaluations !== undefined && implicitWarmResume !== undefined
        ? implicitWarmResume.evaluations + baseMaxEvaluations
        : baseMaxEvaluations;

    const modelSelection = this.options.modelSelection ?? 'best';
    const rng = createSeededRng(this.options.seed ?? 0);

    const expressionSpec =
      this.options.expressionSpec instanceof AbstractExpressionSpec
        ? this.options.expressionSpec
        : undefined;

    const searchOpts: ScalarSearchOptions = {
      grammar,
      rng,
      ...(effectiveMaxEvaluations === undefined ? {} : { maxEvaluations: effectiveMaxEvaluations }),
      ...(effectiveIterations === undefined ? {} : { iterations: effectiveIterations }),
      ...(this.options.populationSize === undefined
        ? {}
        : { populationSize: this.options.populationSize }),
      ...(this.options.populations === undefined ? {} : { populations: this.options.populations }),
      ...(this.options.tournamentSize === undefined
        ? {}
        : { tournamentSize: this.options.tournamentSize }),
      ...(this.options.tournamentP === undefined ? {} : { tournamentP: this.options.tournamentP }),
      ...(this.options.cyclesPerGeneration === undefined
        ? {}
        : { cyclesPerGeneration: this.options.cyclesPerGeneration }),
      ...(this.options.optimizeProbability === undefined
        ? {}
        : { optimizeProbability: this.options.optimizeProbability }),
      ...(this.options.crossoverProbability === undefined
        ? {}
        : { crossoverProbability: this.options.crossoverProbability }),
      ...(this.options.perturbationFactor === undefined
        ? {}
        : { perturbationFactor: this.options.perturbationFactor }),
      ...(this.options.fractionReplaced === undefined
        ? {}
        : { fractionReplaced: this.options.fractionReplaced }),
      ...(this.options.annealing === undefined ? {} : { annealing: this.options.annealing }),
      ...(this.options.initialTemperature === undefined
        ? {}
        : { initialTemperature: this.options.initialTemperature }),
      ...(this.options.parsimony === undefined ? {} : { parsimony: this.options.parsimony }),
      ...(this.options.adaptiveParsimony === undefined
        ? {}
        : { adaptiveParsimony: this.options.adaptiveParsimony }),
      ...(this.options.adaptiveParsimonyScaling === undefined
        ? {}
        : { adaptiveParsimonyScaling: this.options.adaptiveParsimonyScaling }),
      ...(this.options.loss === undefined ? {} : { loss: this.options.loss }),
      ...(this.options.huberDelta === undefined ? {} : { huberDelta: this.options.huberDelta }),
      ...(this.options.invalidRows === undefined ? {} : { invalidRows: this.options.invalidRows }),
      ...(this.options.complexityWeights === undefined
        ? {}
        : { complexityWeights: this.options.complexityWeights }),
      ...(this.options.complexityOf === undefined
        ? {}
        : { complexityOf: this.options.complexityOf }),
      ...(this.options.fit === undefined ? {} : { fit: this.options.fit }),
      ...(this.options.simplify === undefined ? {} : { simplify: this.options.simplify }),
      ...(dimensions === undefined ? {} : { dimensions }),
      ...pickDefined(this.options, SEARCH_OPTION_KEYS),
      ...(expressionSpec === undefined ? {} : { expressionSpec }),
      modelSelection,
      ...(this.options.bestLossFactor === undefined
        ? {}
        : { bestLossFactor: this.options.bestLossFactor }),
      ...(this.options.earlyStop === undefined ? {} : { earlyStop: this.options.earlyStop }),
      ...(this.options.warmupMaxSize === undefined
        ? {}
        : { warmupMaxSize: this.options.warmupMaxSize }),
      ...(this.options.maxWallClockMs === undefined
        ? {}
        : { maxWallClockMs: this.options.maxWallClockMs }),
      ...(this.options.seeds === undefined ? {} : { seeds: this.options.seeds }),
      ...(this.options.parallel === undefined ? {} : { parallel: this.options.parallel }),
      ...(fitOptions?.rowWeights === undefined ? {} : { rowWeights: fitOptions.rowWeights }),
      ...(fitOptions?.signal === undefined ? {} : { signal: fitOptions.signal }),
      ...(resumeFrom === undefined ? {} : { resumeFrom }),
    };

    const logger = this.options.loggerSpec;
    const logInterval = logger?.logInterval ?? 1;
    const useTracing = this.options.useTracing === true;
    const traces: TracingRecord[] = implicitWarmResume !== undefined ? [...this.trace_] : [];
    let logStep = 0;

    logger?.onStart?.({
      runId: this.runId_,
      variables: activeVariables,
      ...(fitOptions?.targetIndex === undefined ? {} : { targetIndex: fitOptions.targetIndex }),
    });

    const gen = searchScalars(
      {
        variables: activeVariables,
        columns: searchColumns,
        observed,
        parameters: this.options.parameters ?? grammar.parameters,
      },
      searchOpts
    );

    let stepResult = await gen.next();
    while (!stepResult.done) {
      const progress = stepResult.value;
      const front = progress.front;
      const bestRow = front.length > 0 ? front[front.length - 1]! : undefined;
      const bestLoss = bestRow?.loss ?? Number.POSITIVE_INFINITY;
      const bestComplexity = bestRow?.complexity ?? 0;

      if (logger !== undefined && progress.generation % logInterval === 0) {
        const metrics: Record<string, number> = {};
        for (const r of front) {
          metrics[`pareto/complexity_${r.complexity}`] = r.loss;
        }
        logger.logScalar({
          step: logStep++,
          generation: progress.generation,
          evaluations: progress.evaluations,
          loss: bestLoss,
          bestComplexity,
          paretoFrontSize: front.length,
          temperature: progress.temperature,
          timestampMs: Date.now(),
          runId: this.runId_,
          ...(fitOptions?.targetIndex === undefined ? {} : { targetIndex: fitOptions.targetIndex }),
          metrics,
        });
      }

      if (useTracing) {
        const traceFront: TracingFrontEntry[] = front.map((row, idx) => ({
          complexity: row.complexity,
          loss: row.loss,
          score: row.score,
          key: scalarCanonicalKey(row.item),
          equation: scalarToEquationString(row.item, {
            parameterNames: progress.parameterNames,
            parameters: progress.fittedParameters[idx],
            precision: this.options.printPrecision,
          }),
        }));
        traces.push({
          schemaVersion: 1,
          runId: this.runId_,
          generation: progress.generation,
          evaluations: progress.evaluations,
          temperature: progress.temperature,
          paretoFrontSize: front.length,
          bestLoss,
          bestComplexity,
          bestKey: bestRow === undefined ? null : scalarCanonicalKey(bestRow.item),
          front: traceFront,
          timestampMs: Date.now(),
          ...(fitOptions?.targetIndex === undefined ? {} : { targetIndex: fitOptions.targetIndex }),
        });
      }

      stepResult = await gen.next();
    }

    const finalResult: ScalarSearchResult = stepResult.value;
    this.front_ = finalResult.front;
    this.fittedParameters_ = finalResult.fittedParameters.map((p) => new Float64Array(p));
    this.parameterNames_ = finalResult.parameterNames.slice();
    this.expressions_ = finalResult.expressions ?? null;
    this.evaluations_ = finalResult.evaluations;
    this.stopReason_ = finalResult.stopReason;
    this.checkpoint_ = finalResult.checkpoint;
    this.variables_ = activeVariables;
    this.inputVariables_ = features.names.slice();
    this.selectionMask_ = mask;
    this.nout_ = 1;
    this.isFitted_ = true;
    this.trace_ = traces;
    this.compiledCache.clear();
    this.gradCompiledCache.clear();

    if (finalResult.selected !== undefined) {
      this.selectedIndex_ = this.front_.indexOf(finalResult.selected);
    } else if (this.front_.length > 0) {
      const picked = selectFrontModel(this.front_, modelSelection, {
        bestLossFactor: this.options.bestLossFactor,
      });
      this.selectedIndex_ = this.front_.indexOf(picked);
    } else {
      this.selectedIndex_ = -1;
    }

    this.expressionSpec_ = Object.freeze({
      kind: this.options.expressionSpec?.kind ?? 'standard',
      variables: activeVariables.slice(),
      parameters: this.parameterNames_.slice(),
      binaryOperators: grammar.binary.slice(),
      unaryOperators: grammar.unary.slice(),
      ...(grammar.nary === undefined || grammar.nary.length === 0
        ? {}
        : { naryOperators: grammar.nary.slice() }),
      maxSize: grammar.maxSize,
      ...(grammar.maxDepth === undefined ? {} : { maxDepth: grammar.maxDepth }),
      ...(this.options.expressionSpec instanceof AbstractExpressionSpec
        ? {}
        : pickDefined(this.options.expressionSpec ?? {}, ['template', 'maxSharedNodes'])),
    });

    this.equationFileContents_ = frontToCsv(this.front_, {
      parameterNames: this.parameterNames_,
      fittedParameters: this.fittedParameters_,
      precision: this.options.printPrecision,
    });
    this.stateStream_ = JSON.stringify(this.checkpoint_);

    const finalBestLoss =
      this.front_.length > 0 ? this.front_[this.front_.length - 1]!.loss : Number.POSITIVE_INFINITY;
    logger?.onEnd?.({
      runId: this.runId_,
      evaluations: this.evaluations_,
      stopReason: finalResult.stopReason,
      bestLoss: finalBestLoss,
      ...(fitOptions?.targetIndex === undefined ? {} : { targetIndex: fitOptions.targetIndex }),
    });

    if (this.options.storageAdapter !== undefined) {
      const adapter = this.options.storageAdapter;
      adapter.writeText(
        joinLogicalPath(this.outputDirectory_, this.runId_, 'hall_of_fame.csv'),
        this.equationFileContents_
      );
      adapter.writeText(
        joinLogicalPath(this.outputDirectory_, this.runId_, 'checkpoint.json'),
        this.serialize()
      );
      if (useTracing && this.tracingFile_ !== null) {
        adapter.writeText(
          joinLogicalPath(this.outputDirectory_, this.runId_, this.tracingFile_),
          this.getTraceJsonl()
        );
      }
    }

    return this;
  }

  /**
   * Predict target values for `X` using the selected (or specified `rowIndex`)
   * Pareto-front equation and its fitted parameters.
   *
   * @param X - Feature matrix with the same schema used during `fit()`.
   * @param rowIndex - Optional 0-based Pareto-front row index. Defaults to `getBest()`.
   * @returns `Float64Array` of predictions (invalid rows yield `NaN`).
   * @throws Error when called before `fit()`.
   * @throws TypeError when `X` or `rowIndex` has an invalid type.
   * @throws RangeError when `X` has mismatched feature count or `rowIndex` is out of bounds.
   */
  predict(X: FeatureMatrixInput, rowIndex?: number): Float64Array {
    const idx = this.resolveRowIndex(rowIndex, 'predict');
    const { nRows, activeColumns } = this.resolvePredictionColumns(X, 'predict');
    if (nRows === 0) {
      return new Float64Array(0);
    }
    let compiled = this.compiledCache.get(idx);
    if (compiled === undefined) {
      compiled = compileScalar(this.front_[idx]!.item, {
        variables: this.variables_,
        parameters: this.parameterNames_,
        precision: this.options.precision,
        shareSubexpressions: true,
      });
      this.compiledCache.set(idx, compiled);
    }
    const params = this.fittedParameters_[idx]!;
    if (this.variables_.length === 0) {
      const single = compiled.evaluate([], params).values[0]!;
      return new Float64Array(nRows).fill(single);
    }
    return compiled.evaluate(activeColumns, params).values;
  }

  /**
   * Compute exact analytical partial derivatives $\partial \hat{y} / \partial x_j$
   * for every row in `X` with respect to the input feature columns.
   *
   * Masked-out features (`selectionMask_[j] === false`) receive gradient `0` on
   * valid rows (`NaN` on invalid primal rows).
   *
   * @param X - Feature matrix.
   * @param rowIndex - Optional Pareto-front row index. Defaults to `getBest()`.
   * @returns Row-major `Float64Array` of length `nSamples * nInputFeatures`.
   */
  predictGradient(X: FeatureMatrixInput, rowIndex?: number): Float64Array {
    const idx = this.resolveRowIndex(rowIndex, 'predictGradient');
    const { nRows, activeColumns } = this.resolvePredictionColumns(X, 'predictGradient');
    const nInputCols = this.inputVariables_.length;
    if (nRows === 0) {
      return new Float64Array(0);
    }
    let compiled = this.gradCompiledCache.get(idx);
    if (compiled === undefined) {
      compiled = compileScalarVariableGradient(this.front_[idx]!.item, {
        variables: this.variables_,
        parameters: this.parameterNames_,
      });
      this.gradCompiledCache.set(idx, compiled);
    }
    const params = this.fittedParameters_[idx]!;
    const activeGrad = compiled.evaluate(activeColumns, params);
    const mask = this.selectionMask_;
    if (mask === null || this.variables_.length === nInputCols) {
      return activeGrad.grad;
    }
    const out = new Float64Array(nRows * nInputCols);
    const activeIndices: number[] = [];
    for (let j = 0; j < mask.length; j += 1) {
      if (mask[j]) activeIndices.push(j);
    }
    const nActive = activeIndices.length;
    for (let r = 0; r < nRows; r += 1) {
      const rowValid = activeGrad.valid[r] === 1;
      const outBase = r * nInputCols;
      if (!rowValid) {
        for (let j = 0; j < nInputCols; j += 1) {
          out[outBase + j] = Number.NaN;
        }
        continue;
      }
      const inBase = r * nActive;
      for (let a = 0; a < nActive; a += 1) {
        out[outBase + activeIndices[a]!] = activeGrad.grad[inBase + a]!;
      }
    }
    return out;
  }

  /**
   * Compute the coefficient of determination $R^2 = 1 - SS_{\text{res}} / SS_{\text{tot}}$
   * over valid predicted rows.
   *
   * On constant targets ($SS_{\text{tot}} = 0$), returns `1` when $SS_{\text{res}} = 0$
   * and `0` otherwise. Returns `NaN` when every predicted row is non-finite.
   *
   * @param X - Feature matrix.
   * @param y - Ground-truth target values.
   * @param rowIndex - Optional Pareto-front row index. Defaults to `getBest()`.
   * @returns $R^2$ score.
   */
  score(X: FeatureMatrixInput, y: TargetVectorInput, rowIndex?: number): number {
    this.assertFitted('score');
    const observed = normalizeTargetVector(y, 'SymbolicRegressor.score');
    if (observed.length === 0) {
      throw new RangeError('SymbolicRegressor.score: y must have at least one row');
    }
    const predicted = this.predict(X, rowIndex);
    if (predicted.length !== observed.length) {
      throw new RangeError(
        `SymbolicRegressor.score: X has ${predicted.length} rows, y has ${observed.length}`
      );
    }
    return computeR2(observed, predicted);
  }

  /**
   * Return the selected best equation row from the Pareto front (`get_best()`).
   *
   * @param options - Optional formatting / export column toggles.
   * @returns Selected {@link RegressorEquationRow}.
   */
  getBest(options?: RegressorEquationsOptions): RegressorEquationRow {
    const idx = this.resolveRowIndex(undefined, 'getBest');
    return this.buildEquationRow(idx, options);
  }

  /**
   * Return all Pareto-front equation rows with fitted parameters, equations,
   * TeX, and optional JAX/PyTorch/JS/SymPy formats.
   *
   * @param options - Optional precision and export column flags.
   * @returns Array of {@link RegressorEquationRow} ordered by ascending complexity.
   */
  equations(options?: RegressorEquationsOptions): RegressorEquationRow[] {
    this.assertFitted('equations');
    return this.front_.map((_, idx) => this.buildEquationRow(idx, options));
  }

  /**
   * Return the PySR-compatible `Complexity,Loss,Equation` CSV string
   * (`get_equation_file()`).
   *
   * @param options - Optional CSV formatting overrides (`precision`).
   * @returns CSV string.
   */
  getEquationFile(options?: Pick<FrontCsvOptions, 'precision'>): string {
    this.assertFitted('getEquationFile');
    return frontToCsv(this.front_, {
      parameterNames: this.parameterNames_,
      fittedParameters: this.fittedParameters_,
      precision: options?.precision ?? this.options.printPrecision,
    });
  }

  /** Return recorded genealogy trace records formatted as JSONL (`tracing_file`). */
  getTraceJsonl(): string {
    return this.trace_.map((rec) => JSON.stringify(rec)).join('\n');
  }

  /** Render the fitted Pareto front as a LaTeX `tabular` honoring `printPrecision`. */
  toLatexTable(options?: { readonly precision?: number }): string {
    this.assertFitted('toLatexTable');
    return renderFrontLatexTable(
      this.front_,
      renderScalarTex,
      options?.precision ?? this.options.printPrecision ?? 6
    );
  }

  /** Export the selected (or indexed) equation as pure JavaScript source using `Math.*`. */
  toJsSource(rowIndex?: number, options?: ScalarCodeExportOptions): string {
    const idx = this.resolveRowIndex(rowIndex, 'toJsSource');
    return this.sourceText('js', idx, options);
  }

  /** Export the selected (or indexed) equation as a SymPy expression string. */
  toSympySource(rowIndex?: number, options?: ScalarCodeExportOptions): string {
    const idx = this.resolveRowIndex(rowIndex, 'toSympySource');
    return this.sourceText('sympy', idx, options);
  }

  /** Export the selected (or indexed) equation as a JAX bundle (`jax()`). */
  jax(rowIndex?: number, options?: ScalarCodeExportOptions): JaxExport {
    const idx = this.resolveRowIndex(rowIndex, 'jax');
    return sympy2jax(this.front_[idx]!.item, {
      variables: this.variables_,
      parameterNames: this.parameterNames_,
      parameters: this.fittedParameters_[idx],
      precision: this.options.printPrecision,
      extraMappings: this.options.extraJaxMappings,
      ...options,
    });
  }

  /** Export the selected (or indexed) equation as a PyTorch `nn.Module` bundle (`pytorch()`). */
  pytorch(rowIndex?: number, options?: ScalarCodeExportOptions): TorchExport {
    const idx = this.resolveRowIndex(rowIndex, 'pytorch');
    return sympy2torch(this.front_[idx]!.item, {
      variables: this.variables_,
      parameterNames: this.parameterNames_,
      parameters: this.fittedParameters_[idx],
      precision: this.options.printPrecision,
      extraMappings: this.options.extraTorchMappings,
      ...options,
    });
  }

  /** Export the selected (or indexed) equation as a TF.js graph-model JSON IR descriptor. */
  toTfjsGraph(rowIndex?: number): TensorFlowGraphDescriptor {
    const idx = this.resolveRowIndex(rowIndex, 'toTfjsGraph');
    return toTensorFlowGraph(this.front_[idx]!.item, {
      variables: this.variables_,
      parameterNames: this.parameterNames_,
      parameters: this.fittedParameters_[idx],
    });
  }

  /** Export the selected (or indexed) equation as an ONNX JSON IR descriptor. */
  toOnnxGraph(rowIndex?: number): OnnxGraphDescriptor {
    const idx = this.resolveRowIndex(rowIndex, 'toOnnxGraph');
    return toOnnxGraph(this.front_[idx]!.item, {
      variables: this.variables_,
      parameterNames: this.parameterNames_,
      parameters: this.fittedParameters_[idx],
    });
  }

  /**
   * Serialize this regressor (fitted Pareto front, validated trees, fitted parameters,
   * metadata, and search checkpoint) to a plain JSON-safe object (`schemaVersion: 1`).
   */
  toJSON(): SerializedSymbolicRegressor {
    const rows: SerializedRegressorRow[] = this.front_.map((row, idx) => ({
      complexity: row.complexity,
      loss: encodeJsonNumber(row.loss),
      score: row.score === null ? null : encodeJsonNumber(row.score),
      node: regressorBuilder.from(row.item),
      key: scalarCanonicalKey(row.item),
      equation: scalarToEquationString(row.item, {
        parameterNames: this.parameterNames_,
        parameters: this.fittedParameters_[idx],
        precision: this.options.printPrecision,
      }),
      tex: renderScalarTex(row.item),
      parameters: Array.from(this.fittedParameters_[idx]!),
    }));
    return {
      schemaVersion: 1,
      kind: 'SymbolicRegressor',
      runId: this.runId_,
      outputDirectory: this.outputDirectory_,
      seed: this.options.seed ?? 0,
      warmStart: this.options.warmStart === true,
      ...(this.options.printPrecision === undefined
        ? {}
        : { printPrecision: this.options.printPrecision }),
      ...((this.options.precision ?? 64) === 64 ? {} : { precision: this.options.precision }),
      useTracing: this.options.useTracing === true,
      tracingFile: this.tracingFile_,
      outputJaxFormat: this.options.outputJaxFormat === true,
      outputTorchFormat: this.options.outputTorchFormat === true,
      modelSelection: this.options.modelSelection ?? 'best',
      ...(this.options.bestLossFactor === undefined
        ? {}
        : { bestLossFactor: this.options.bestLossFactor }),
      ...(this.options.extraSympyMappings === undefined
        ? {}
        : { extraSympyMappings: { ...this.options.extraSympyMappings } }),
      ...(this.options.extraJaxMappings === undefined
        ? {}
        : { extraJaxMappings: { ...this.options.extraJaxMappings } }),
      ...(this.options.extraTorchMappings === undefined
        ? {}
        : { extraTorchMappings: { ...this.options.extraTorchMappings } }),
      ...(this.options.extraJsMappings === undefined
        ? {}
        : { extraJsMappings: { ...this.options.extraJsMappings } }),
      nout: this.nout_,
      variables: this.variables_.slice(),
      inputVariables: this.inputVariables_.slice(),
      selectionMask: this.selectionMask_ === null ? null : this.selectionMask_.slice(),
      expressionSpec: this.expressionSpec_,
      parameterNames: this.parameterNames_.slice(),
      selectedIndex: this.selectedIndex_,
      evaluations: this.evaluations_,
      stopReason: this.stopReason_,
      front: rows,
      equationFileContents: this.equationFileContents_,
      checkpoint: this.checkpoint_,
      trace: this.trace_.slice(),
    };
  }

  /** Serialize this regressor to a JSON string. */
  serialize(): string {
    return JSON.stringify(this.toJSON());
  }

  /**
   * Deserialize a {@link SymbolicRegressor} from a JSON string or
   * {@link SerializedSymbolicRegressor} object.
   *
   * Every `ScalarNode` in `front` and `checkpoint` is strictly validated through
   * `createScalarBuilder().from(node)`. Formula strings and hostile trees (for
   * example `{ kind: 'call', fn: 'constructor', arg: ... }`) throw
   * {@link ScalarBuildError}. Zero `eval` or `new Function` is ever used.
   *
   * @param data - Serialized JSON string or plain object from {@link toJSON}.
   * @param options - Optional runtime logger / storage adapter to attach.
   * @returns Restored {@link SymbolicRegressor}.
   */
  static fromJSON(
    data: string | SerializedSymbolicRegressor,
    options?: RegressorDeserializeOptions
  ): SymbolicRegressor {
    let parsed: unknown;
    if (typeof data === 'string') {
      parsed = JSON.parse(data) as unknown;
    } else if (isPlainRecord(data)) {
      parsed = data;
    } else {
      throw new TypeError('SymbolicRegressor.fromJSON: expected a JSON string or plain object');
    }
    if (!isPlainRecord(parsed)) {
      throw new TypeError('SymbolicRegressor.fromJSON: serialized payload must be a plain object');
    }
    if (parsed.schemaVersion !== 1) {
      throw new RangeError(
        `SymbolicRegressor.fromJSON: unsupported schemaVersion ${String(parsed.schemaVersion)}`
      );
    }
    if (parsed.kind !== undefined && parsed.kind !== 'SymbolicRegressor') {
      throw new RangeError(`SymbolicRegressor.fromJSON: unexpected kind '${String(parsed.kind)}'`);
    }
    if (!Array.isArray(parsed.front)) {
      throw new TypeError('SymbolicRegressor.fromJSON: front must be an array');
    }
    if (!Array.isArray(parsed.variables) || !parsed.variables.every((v) => typeof v === 'string')) {
      throw new TypeError('SymbolicRegressor.fromJSON: variables must be a string array');
    }
    const inputVariables = Array.isArray(parsed.inputVariables)
      ? parsed.inputVariables
      : parsed.variables;
    if (!inputVariables.every((v): v is string => typeof v === 'string')) {
      throw new TypeError('SymbolicRegressor.fromJSON: inputVariables must be a string array');
    }
    const parameterNames = Array.isArray(parsed.parameterNames) ? parsed.parameterNames : [];
    if (!parameterNames.every((p): p is string => typeof p === 'string')) {
      throw new TypeError('SymbolicRegressor.fromJSON: parameterNames must be a string array');
    }

    const front: ScoredCandidate<ScalarNode>[] = [];
    const fittedParameters: Float64Array[] = [];
    for (let i = 0; i < parsed.front.length; i += 1) {
      const entry: unknown = parsed.front[i];
      if (!isPlainRecord(entry)) {
        throw new TypeError(`SymbolicRegressor.fromJSON: front[${i}] must be a plain object`);
      }
      // Strictly validate EVERY node via createScalarBuilder().from() — rejects strings & hostile ASTs.
      const node = regressorBuilder.from(entry.node);
      if (typeof entry.complexity !== 'number' || !Number.isFinite(entry.complexity)) {
        throw new RangeError(`SymbolicRegressor.fromJSON: front[${i}].complexity must be finite`);
      }
      const loss = decodeJsonNumber(entry.loss, `front[${i}].loss`);
      const score =
        entry.score === null ? null : decodeJsonNumber(entry.score, `front[${i}].score`);
      const rawParams = entry.parameters;
      if (!Array.isArray(rawParams)) {
        throw new TypeError(`SymbolicRegressor.fromJSON: front[${i}].parameters must be an array`);
      }
      if (rawParams.length !== parameterNames.length) {
        throw new RangeError(
          `SymbolicRegressor.fromJSON: front[${i}].parameters length ${rawParams.length} does not match parameterNames length ${parameterNames.length}`
        );
      }
      const paramArr = new Float64Array(parameterNames.length);
      for (let p = 0; p < parameterNames.length; p += 1) {
        const val: unknown = rawParams[p];
        if (typeof val !== 'number' || !Number.isFinite(val)) {
          throw new RangeError(
            `SymbolicRegressor.fromJSON: front[${i}].parameters[${p}] must be finite`
          );
        }
        paramArr[p] = val;
      }
      front.push({
        complexity: entry.complexity,
        loss,
        score,
        item: node,
      });
      fittedParameters.push(paramArr);
    }

    const checkpoint =
      parsed.checkpoint === null || parsed.checkpoint === undefined
        ? null
        : validateSearchCheckpoint(parsed.checkpoint);

    const seed =
      typeof parsed.seed === 'number' || typeof parsed.seed === 'string' ? parsed.seed : 0;
    const modelSelection =
      parsed.modelSelection === 'accuracy' ||
      parsed.modelSelection === 'score' ||
      parsed.modelSelection === 'best'
        ? parsed.modelSelection
        : 'best';

    const reg = new SymbolicRegressor({
      variables: parsed.variables,
      parameters: parameterNames,
      seed,
      runId: typeof parsed.runId === 'string' ? parsed.runId : undefined,
      outputDirectory:
        typeof parsed.outputDirectory === 'string' ? parsed.outputDirectory : undefined,
      warmStart: parsed.warmStart === true,
      printPrecision: typeof parsed.printPrecision === 'number' ? parsed.printPrecision : undefined,
      precision: parsed.precision === 16 || parsed.precision === 32 ? parsed.precision : undefined,
      useTracing: parsed.useTracing === true,
      tracingFile: typeof parsed.tracingFile === 'string' ? parsed.tracingFile : undefined,
      outputJaxFormat: parsed.outputJaxFormat === true,
      outputTorchFormat: parsed.outputTorchFormat === true,
      modelSelection,
      bestLossFactor: typeof parsed.bestLossFactor === 'number' ? parsed.bestLossFactor : undefined,
      extraSympyMappings: readStringRecord(parsed.extraSympyMappings),
      extraJaxMappings: readStringRecord(parsed.extraJaxMappings),
      extraTorchMappings: readStringRecord(parsed.extraTorchMappings),
      extraJsMappings: readStringRecord(parsed.extraJsMappings),
      loggerSpec: options?.loggerSpec,
      storageAdapter: options?.storageAdapter,
    });

    reg.front_ = front;
    reg.fittedParameters_ = fittedParameters;
    reg.parameterNames_ = parameterNames.slice();
    reg.variables_ = parsed.variables.slice();
    reg.inputVariables_ = inputVariables.slice();
    reg.selectionMask_ = Array.isArray(parsed.selectionMask)
      ? validateSelectionMask(
          parsed.selectionMask,
          inputVariables.length,
          'SymbolicRegressor.fromJSON'
        )
      : null;
    reg.expressionSpec_ = parseExpressionSpec(parsed.expressionSpec);
    reg.evaluations_ = typeof parsed.evaluations === 'number' ? parsed.evaluations : 0;
    reg.stopReason_ = parseStopReason(parsed.stopReason);
    reg.checkpoint_ = checkpoint;
    reg.stateStream_ = checkpoint === null ? null : JSON.stringify(checkpoint);
    reg.equationFileContents_ =
      typeof parsed.equationFileContents === 'string'
        ? parsed.equationFileContents
        : front.length > 0
          ? frontToCsv(front, {
              parameterNames,
              fittedParameters,
              precision: reg.options.printPrecision,
            })
          : null;
    reg.trace_ = Array.isArray(parsed.trace) ? (parsed.trace as TracingRecord[]).slice() : [];
    reg.nout_ = typeof parsed.nout === 'number' ? parsed.nout : front.length > 0 ? 1 : 0;
    reg.isFitted_ = front.length > 0;
    if (
      typeof parsed.selectedIndex === 'number' &&
      Number.isInteger(parsed.selectedIndex) &&
      parsed.selectedIndex >= 0 &&
      parsed.selectedIndex < front.length
    ) {
      reg.selectedIndex_ = parsed.selectedIndex;
    } else if (front.length > 0) {
      reg.selectedIndex_ = front.indexOf(
        selectFrontModel(front, modelSelection, { bestLossFactor: reg.options.bestLossFactor })
      );
    }
    return reg;
  }

  /**
   * Reload a saved {@link SymbolicRegressor} from serialized JSON contents, a
   * parsed object, or a logical path resolved through `options.storageAdapter.readText`
   * (PySR `PySRRegressor.from_file()` analogue, 100% browser-safe).
   *
   * @param contentsOrPath - JSON string, serialized object, or logical path when `storageAdapter.readText` is supplied.
   * @param options - Optional storage adapter and logger.
   * @returns Restored {@link SymbolicRegressor}.
   */
  static fromFile(
    contentsOrPath: string | SerializedSymbolicRegressor,
    options?: RegressorDeserializeOptions
  ): SymbolicRegressor {
    if (typeof contentsOrPath === 'string') {
      const trimmed = contentsOrPath.trimStart();
      if (!trimmed.startsWith('{') && options?.storageAdapter?.readText !== undefined) {
        const text = options.storageAdapter.readText(contentsOrPath);
        return SymbolicRegressor.fromJSON(text, options);
      }
      return SymbolicRegressor.fromJSON(contentsOrPath, options);
    }
    return SymbolicRegressor.fromJSON(contentsOrPath, options);
  }
}

/**
 * Multi-target symbolic regression estimator wrapping one {@link SymbolicRegressor}
 * per output column (SymbolicRegression.jl / MLJ `MultitargetSRRegressor` analogue).
 */
export class MultitargetSymbolicRegressor {
  private readonly options: SymbolicRegressorOptions;
  private estimators: SymbolicRegressor[] = [];

  /** Number of target outputs (`0` before `fit()`, `k >= 1` after fitting). */
  nout_ = 0;
  /** Active input variables. */
  variables_: readonly string[] = [];
  /** Full input variable names before applying `selectionMask_`. */
  inputVariables_: readonly string[] = [];
  /** Boolean feature selection mask. */
  selectionMask_: readonly boolean[] | null = null;
  /** Whether the multi-target estimator has been fitted. */
  isFitted_ = false;
  /** Run identifier. */
  readonly runId_: string;
  /** Logical output directory label. */
  readonly outputDirectory_: string | null;

  constructor(options: SymbolicRegressorOptions = {}) {
    const rawOpts: unknown = options;
    if (!isPlainRecord(rawOpts)) {
      throw new TypeError('MultitargetSymbolicRegressor: options must be a plain object');
    }
    this.options = { ...options };
    this.runId_ = options.runId ?? `run-${String(options.seed ?? 0)}`;
    this.outputDirectory_ = options.outputDirectory ?? null;
  }

  /** Per-target fitted {@link SymbolicRegressor} instances. */
  get estimators_(): readonly SymbolicRegressor[] {
    return this.estimators.slice();
  }

  /** Per-target CSV equation file contents (`null` before fitting). */
  get equationFileContents_(): readonly string[] | null {
    if (!this.isFitted_) return null;
    return this.estimators.map((est) => est.equationFileContents_ ?? '');
  }

  /** Serialized multi-target checkpoint stream (`null` before fitting). */
  get stateStream_(): string | null {
    if (!this.isFitted_) return null;
    return JSON.stringify(this.estimators.map((est) => est.getCheckpoint()));
  }

  private assertFitted(method: string): void {
    if (!this.isFitted_ || this.estimators.length === 0) {
      throw new Error(
        `MultitargetSymbolicRegressor.${method}: estimator is not fitted; call fit() first`
      );
    }
  }

  private checkTargetIndex(targetIndex: number, method: string): SymbolicRegressor {
    this.assertFitted(method);
    if (typeof targetIndex !== 'number') {
      throw new TypeError(`MultitargetSymbolicRegressor.${method}: targetIndex must be an integer`);
    }
    if (
      !Number.isInteger(targetIndex) ||
      targetIndex < 0 ||
      targetIndex >= this.estimators.length
    ) {
      throw new RangeError(
        `MultitargetSymbolicRegressor.${method}: targetIndex ${targetIndex} out of bounds [0, ${this.estimators.length})`
      );
    }
    return this.estimators[targetIndex]!;
  }

  /**
   * Fit one {@link SymbolicRegressor} per column of target matrix `Y` (`[nSamples][nout]`).
   *
   * @param X - Feature matrix.
   * @param Y - Multi-target matrix of shape `[nSamples][nout]`.
   * @param fitOptions - Optional per-fit overrides forwarded to each target estimator.
   * @returns This fitted {@link MultitargetSymbolicRegressor}.
   */
  async fit(
    X: FeatureMatrixInput,
    Y: MultiTargetMatrixInput,
    fitOptions?: Omit<SymbolicRegressorFitOptions, 'targetIndex'>
  ): Promise<this> {
    const targetCols = normalizeMultiTargets(Y, 'MultitargetSymbolicRegressor.fit');
    const nout = targetCols.length;
    const reuseWarm = this.options.warmStart === true && this.estimators.length === nout;
    const fitted: SymbolicRegressor[] = [];
    const baseSeed = this.options.seed ?? 0;
    const { yUnits } = fitOptions ?? {};
    if (Array.isArray(yUnits) && yUnits.length !== nout) {
      throw new RangeError(
        `MultitargetSymbolicRegressor.fit: ${yUnits.length} yUnits for ${nout} targets`
      );
    }

    for (let t = 0; t < nout; t += 1) {
      const est = reuseWarm
        ? this.estimators[t]!
        : new SymbolicRegressor({
            ...this.options,
            seed: typeof baseSeed === 'number' ? baseSeed + t : `${baseSeed}:target:${t}`,
            runId: `${this.runId_}_target_${t}`,
          });
      await est.fit(X, targetCols[t]!, {
        ...fitOptions,
        ...(Array.isArray(yUnits) ? { yUnits: yUnits[t] } : {}),
        targetIndex: t,
      });
      fitted.push(est);
    }

    this.estimators = fitted;
    this.nout_ = nout;
    this.variables_ = fitted[0]!.variables_;
    this.inputVariables_ = fitted[0]!.inputVariables_;
    this.selectionMask_ = fitted[0]!.selectionMask_;
    this.isFitted_ = true;
    return this;
  }

  /**
   * Predict all targets for `X`, returning a row-major `[nSamples][nout]` matrix.
   *
   * @param X - Feature matrix.
   * @param rowIndices - Optional per-target Pareto-front row indices.
   * @returns Predicted matrix of shape `[nSamples][nout]`.
   */
  predict(X: FeatureMatrixInput, rowIndices?: readonly (number | undefined)[]): number[][] {
    this.assertFitted('predict');
    if (rowIndices !== undefined && rowIndices.length !== this.nout_) {
      throw new RangeError(
        `MultitargetSymbolicRegressor.predict: rowIndices length (${rowIndices.length}) must equal nout (${this.nout_})`
      );
    }
    const cols = this.estimators.map((est, t) => est.predict(X, rowIndices?.[t]));
    const nRows = cols[0]!.length;
    const out: number[][] = new Array(nRows);
    for (let r = 0; r < nRows; r += 1) {
      const row = new Array<number>(this.nout_);
      for (let t = 0; t < this.nout_; t += 1) {
        row[t] = cols[t]![r]!;
      }
      out[r] = row;
    }
    return out;
  }

  /** Predict a single target column `targetIndex` as a `Float64Array`. */
  predictTarget(targetIndex: number, X: FeatureMatrixInput, rowIndex?: number): Float64Array {
    return this.checkTargetIndex(targetIndex, 'predictTarget').predict(X, rowIndex);
  }

  /** Compute input-feature gradients for target column `targetIndex`. */
  predictGradient(targetIndex: number, X: FeatureMatrixInput, rowIndex?: number): Float64Array {
    return this.checkTargetIndex(targetIndex, 'predictGradient').predictGradient(X, rowIndex);
  }

  /** Compute per-target $R^2$ scores as a `Float64Array` of length `nout_`. */
  scores(
    X: FeatureMatrixInput,
    Y: MultiTargetMatrixInput,
    rowIndices?: readonly (number | undefined)[]
  ): Float64Array {
    this.assertFitted('scores');
    const targetCols = normalizeMultiTargets(Y, 'MultitargetSymbolicRegressor.scores');
    if (targetCols.length !== this.nout_) {
      throw new RangeError(
        `MultitargetSymbolicRegressor.scores: Y has ${targetCols.length} targets, expected ${this.nout_}`
      );
    }
    if (rowIndices !== undefined && rowIndices.length !== this.nout_) {
      throw new RangeError(
        `MultitargetSymbolicRegressor.scores: rowIndices length (${rowIndices.length}) must equal nout (${this.nout_})`
      );
    }
    const out = new Float64Array(this.nout_);
    for (let t = 0; t < this.nout_; t += 1) {
      out[t] = this.estimators[t]!.score(X, targetCols[t]!, rowIndices?.[t]);
    }
    return out;
  }

  /** Compute mean $R^2$ across all targets (scikit-learn uniform-average multioutput $R^2$). */
  score(
    X: FeatureMatrixInput,
    Y: MultiTargetMatrixInput,
    rowIndices?: readonly (number | undefined)[]
  ): number {
    const perTarget = this.scores(X, Y, rowIndices);
    return pairwiseSum(perTarget) / perTarget.length;
  }

  /** Return the selected best equation row for each target. */
  getBest(options?: RegressorEquationsOptions): RegressorEquationRow[] {
    this.assertFitted('getBest');
    return this.estimators.map((est) => est.getBest(options));
  }

  /** Return Pareto-front equations for every target. */
  equations(options?: RegressorEquationsOptions): RegressorEquationRow[][] {
    this.assertFitted('equations');
    return this.estimators.map((est) => est.equations(options));
  }

  /** Return `Complexity,Loss,Equation` CSV strings for every target. */
  getEquationFiles(options?: Pick<FrontCsvOptions, 'precision'>): string[] {
    this.assertFitted('getEquationFiles');
    return this.estimators.map((est) => est.getEquationFile(options));
  }

  /** Serialize the multi-target regressor to a plain JSON-safe object (`schemaVersion: 1`). */
  toJSON(): SerializedMultitargetSymbolicRegressor {
    return {
      schemaVersion: 1,
      kind: 'MultitargetSymbolicRegressor',
      runId: this.runId_,
      outputDirectory: this.outputDirectory_,
      nout: this.nout_,
      estimators: this.estimators.map((est) => est.toJSON()),
    };
  }

  /** Serialize the multi-target regressor to a JSON string. */
  serialize(): string {
    return JSON.stringify(this.toJSON());
  }

  /** Restore a {@link MultitargetSymbolicRegressor} from JSON string or plain object. */
  static fromJSON(
    data: string | SerializedMultitargetSymbolicRegressor,
    options?: RegressorDeserializeOptions
  ): MultitargetSymbolicRegressor {
    let parsed: unknown;
    if (typeof data === 'string') {
      parsed = JSON.parse(data) as unknown;
    } else if (isPlainRecord(data)) {
      parsed = data;
    } else {
      throw new TypeError(
        'MultitargetSymbolicRegressor.fromJSON: expected a JSON string or plain object'
      );
    }
    if (!isPlainRecord(parsed)) {
      throw new TypeError('MultitargetSymbolicRegressor.fromJSON: payload must be a plain object');
    }
    if (parsed.schemaVersion !== 1 || parsed.kind !== 'MultitargetSymbolicRegressor') {
      throw new RangeError(`MultitargetSymbolicRegressor.fromJSON: invalid schemaVersion or kind`);
    }
    if (!Array.isArray(parsed.estimators)) {
      throw new TypeError('MultitargetSymbolicRegressor.fromJSON: estimators must be an array');
    }
    const restoredEstimators = parsed.estimators.map((entry) =>
      SymbolicRegressor.fromJSON(entry as SerializedSymbolicRegressor, options)
    );
    const multi = new MultitargetSymbolicRegressor({
      runId: typeof parsed.runId === 'string' ? parsed.runId : undefined,
      outputDirectory:
        typeof parsed.outputDirectory === 'string' ? parsed.outputDirectory : undefined,
      loggerSpec: options?.loggerSpec,
      storageAdapter: options?.storageAdapter,
    });
    multi.estimators = restoredEstimators;
    multi.nout_ = restoredEstimators.length;
    multi.isFitted_ = restoredEstimators.length > 0 && restoredEstimators.every((e) => e.isFitted_);
    if (restoredEstimators.length > 0) {
      multi.variables_ = restoredEstimators[0]!.variables_;
      multi.inputVariables_ = restoredEstimators[0]!.inputVariables_;
      multi.selectionMask_ = restoredEstimators[0]!.selectionMask_;
    }
    return multi;
  }

  /** Restore a {@link MultitargetSymbolicRegressor} from serialized content or adapter path. */
  static fromFile(
    contentsOrPath: string | SerializedMultitargetSymbolicRegressor,
    options?: RegressorDeserializeOptions
  ): MultitargetSymbolicRegressor {
    if (typeof contentsOrPath === 'string') {
      const trimmed = contentsOrPath.trimStart();
      if (!trimmed.startsWith('{') && options?.storageAdapter?.readText !== undefined) {
        const text = options.storageAdapter.readText(contentsOrPath);
        return MultitargetSymbolicRegressor.fromJSON(text, options);
      }
      return MultitargetSymbolicRegressor.fromJSON(contentsOrPath, options);
    }
    return MultitargetSymbolicRegressor.fromJSON(contentsOrPath, options);
  }
}
