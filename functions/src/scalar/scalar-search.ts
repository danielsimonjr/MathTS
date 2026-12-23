/**
 * Evolutionary search over {@link ScalarNode} trees.
 *
 * `populations` islands each evolve by tournament selection and
 * weighted mutation ({@link ScalarSearchOptions.mutationWeights}). Each generation breeds `populationSize` offspring per
 * island from tournament winners, evaluates every island's batch at the same time
 * (the score calls overlap in this process when worker scoring is in use; each
 * island keeps its own rng; without `parallel`, or below the row threshold, scoring
 * stays on the caller thread and overlap buys no throughput), and
 * keeps the best `populationSize` distinct trees of parents and offspring per
 * island (elitist truncation, not age-based replacement), applied in island-index
 * order after every island's batch has finished. After every generation the islands
 * exchange their best trees (migration). A hall of fame shared by every island keeps the best loss
 * per complexity among stored trees and one evaluated tree per {@link scalarCanonicalKey}
 * (loss first, then complexity, then first recorded); its Pareto front is reported
 * through {@link paretoFront} and {@link scoreFront}. Subtree crossover
 * (`crossoverSubtrees`) is opt-in:
 * {@link ScalarSearchOptions.crossoverProbability} defaults to 0, so the
 * offspring loop stays mutation-only and the default random stream is unchanged.
 *
 * @packageDocumentation
 */

import { isPlainObject } from '../shared/is.js';
import { _onlyKeys } from '../shared/only-keys.js';
import {
  createSeededRng,
  createSeededRngFromState,
  pairwiseSum,
  type SeededRng,
  type SeededRngState,
} from '@danielsimonjr/mathts-core';
import type { AbortSignalLike } from '@danielsimonjr/mathts-core/internal';
import type { WorkerPool } from '@danielsimonjr/mathts-parallel';
import {
  createScalarBuilder,
  getScalarBinaryOperator,
  getScalarOperator,
  isCustomScalarOperator,
  mapScalar,
  scalarCanonicalKey,
  scalarComplexity,
  scalarSymbols,
  scalarTupleParts,
  ScalarBuildError,
  type ScalarComplexityWeights,
  type ScalarGrammar,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import {
  fitScalarObjective,
  rankResolvedBatchLoss,
  INVALID_ROW_PENALTY,
  type FitScalarResult,
} from './fit-scalar.js';
import {
  assertMarginTargets,
  describeResolvedLoss,
  evalResolvedLossUnweighted,
  HUBER_DELTA,
  resolveBuiltInLoss,
  type ElementwiseScalarLossFn,
  type ResolvedBuiltInLoss,
  type ScalarLossOption,
  type ScalarLossReduction,
} from './scalar-losses.js';
import { simplifyScalarAlgebraic } from './scalar-simplifier.js';
import { paretoFront, scoreFront, selectFrontModel, type ScoredCandidate } from './pareto-front.js';
import {
  assertParallelOptions,
  createScalarBatchPool,
  evaluateScalarPopulation,
  resolveParallelTimeout,
  SCALAR_PARALLEL_MIN_ROWS,
  scalarParallelWorkerCount,
  type ScalarPopulationParallelOptions,
} from './scalar-batch-parallel.js';
import type { ScalarAutodiffMode } from './tape-engine/reverse-sweep.js';
import { refitMessage, runRefitTask, type ScalarRefitTask } from './worker-tasks/refit-task.js';
import {
  compileScalar,
  compileScalarGradient,
  type CompileScalarOptions,
  type ScalarBatchResult,
} from './scalar-compile.js';
import {
  assertScalarPrecision,
  roundToPrecision,
  type ScalarPrecision,
} from './tape-engine/scalar-precision.js';
import {
  drawBatchRows,
  resolveBatchSize,
  takeRows,
  type ScalarBatchingOptions,
} from './data-scale/row-batches.js';
import {
  AbstractExpressionSpec,
  type ScalarExpressionView,
  type ScalarGenotype,
} from './expression-specs/abstract-expression-spec.js';
import { PLAIN_GENOTYPE } from './expression-specs/standard-expression.js';
import { derivativeBarriers } from './scalar-differentiability.js';
import {
  simplifyConstants,
  weightedMutation,
  type MutationSearchAccess,
  type ScalarMutationContext,
} from './scalar-mutate.js';
import { resolveEvolution, type ScalarEvolutionOptions } from './evolution/evolution-options.js';
import type {
  PluginHooks,
  PluginMember,
  PluginSearchEvent,
} from './evolution/evolution-plugins.js';
import type { EvaluatedIndividual } from './evolution/evaluated-individual.js';
import { migrateInto } from './evolution/island-migration.js';
import {
  evolveRegularized,
  type EvolvedMember,
  type Proposal,
  type RegularizedOutcome,
} from './evolution/regularized-evolution.js';
import {
  applyMutation,
  combineConstants,
  drawWeighted,
  OperatorMutation,
  type AbstractMutation,
} from './evolution/scalar-mutations.js';
import {
  inferScalarDimension,
  rationalDimensionsEqual,
  unitToRationalDimension,
  solveParameterDimensions,
  validateDimensionVector,
  type RationalDimension,
} from './scalar-dimension.js';

export type { EvaluatedIndividual } from './evolution/evaluated-individual.js';

/** Columnar regression target for {@link searchScalars}. */
export interface ScalarSearchProblem {
  /** Names of the input columns, in the order of `columns`. */
  readonly variables: readonly string[];
  /** One column per variable; every column has `observed.length` rows. */
  readonly columns: readonly Float64Array[];
  /** Target values. Must be finite. */
  readonly observed: Float64Array;
  /** Fitted constants. Defaults to `grammar.parameters`. */
  readonly parameters?: readonly string[];
}

/**
 * Dataset view passed to full-objective hooks ({@link ScalarSearchOptions.lossFunction}
 * and {@link ScalarSearchOptions.lossFunctionExpression}).
 */
export interface ScalarObjectiveDataset {
  /** Names of the input variables, in the order of `columns`. */
  readonly variables: readonly string[];
  /** Input feature columns; each has length `observed.length`. */
  readonly columns: readonly Float64Array[];
  /** Observed target values. */
  readonly observed: Float64Array;
  /** Optional per-row weights (`rowWeights`), when provided to `searchScalars`. */
  readonly weights: Float64Array | undefined;
  /** Names of the fitted parameters (`problem.parameters ?? grammar.parameters ?? []`). */
  readonly parameterNames: readonly string[];
  /** Current parameter values for the tree being scored (aligned with `parameterNames`). */
  readonly parameters: Float64Array;
  /** Compiles and evaluates `node` (defaults to the candidate tree) on `columns` and `params` (defaults to `parameters`). */
  evaluate(node?: ScalarNode, params?: ArrayLike<number>): ScalarBatchResult;
}

/**
 * Full-objective loss function (`loss_function` in PySR): receives the candidate
 * {@link ScalarNode} and {@link ScalarObjectiveDataset} and returns a scalar loss
 * (non-finite values are treated as `+Infinity`).
 */
export type ScalarLossFunction = (node: ScalarNode, dataset: ScalarObjectiveDataset) => number;

/**
 * Expression wrapper passed to {@link ScalarSearchOptions.lossFunctionExpression}
 * (`loss_function_expression` in PySR). Bundles the candidate tree with its
 * parameter bindings, complexity, canonical key, and evaluation helper.
 */
export interface ScalarObjectiveExpression {
  /** Underlying scalar expression tree. */
  readonly node: ScalarNode;
  /** Names of the input variables. */
  readonly variables: readonly string[];
  /** Names of the fitted parameters. */
  readonly parameterNames: readonly string[];
  /** Current parameter values for this expression. */
  readonly parameters: Float64Array;
  /** Complexity of `node` under the search's complexity rule (`complexityWeights` / `complexityOf`). */
  readonly complexity: number;
  /** Canonical structural key (`scalarCanonicalKey(node)`). */
  readonly canonicalKey: string;
  /** Evaluates this expression on `columns` (defaults to dataset columns) and `params` (defaults to `this.parameters`). */
  evaluate(columns?: readonly Float64Array[], params?: ArrayLike<number>): ScalarBatchResult;
}

/**
 * Expression-level full-objective loss function (`loss_function_expression` in PySR):
 * receives the {@link ScalarObjectiveExpression} and {@link ScalarObjectiveDataset}
 * and returns a scalar loss (non-finite values are treated as `+Infinity`).
 */
export type ScalarLossFunctionExpression = (
  expression: ScalarObjectiveExpression,
  dataset: ScalarObjectiveDataset
) => number;

/**
 * Opt-in SI dimension filter for the scalar search
 * ({@link ScalarSearchOptions.dimensions}).
 *
 * `symbols` binds variable and parameter names to dimensions. A name omitted
 * from `symbols` is a solver unknown when it is a parameter and
 * `unknown-symbol` when it is a variable. `target` is the dimension the scored
 * tree's root must have. `onUnderdetermined` decides a solve whose parameter
 * dimensions are not fixed by the equations implied by the tree: `'keep'` (the
 * default) scores the tree normally — for example `x^p` with a free exponent
 * parameter stays scorable under any `target` because the solver does not assign
 * a unique dimension to `p`. `'reject'` treats it as a violation. Listed grammar
 * parameters that do not appear in the tree are ignored for underdetermined
 * detection. When `penalty` is omitted (default), a violation scores `+Infinity`
 * (hard filter); when `penalty` is set (finite `>= 0`), violating trees remain
 * scorable with `loss + penalty` (PySR `dimensional_constraint_penalty`).
 * Before the first yield the filter is copied into a frozen snapshot
 * (plain-data `symbols` only, same rules as `complexityWeights`).
 */
export interface ScalarDimensionFilter {
  /**
   * Dimension of each variable: an SI vector, or a unit such as `'km/h'` or `'m/s^2'`
   * (`X_units` in PySR). `''` and `'1'` are dimensionless. Only the dimension of a unit
   * is used: the data is not converted, so `'km'` and `'m'` are the same here.
   */
  readonly symbols: Readonly<Record<string, RationalDimension | string>>;
  /** Dimension of the observations, in the same two forms (`y_units` in PySR). */
  readonly target: RationalDimension | string;
  readonly onUnderdetermined?: 'keep' | 'reject';
  /** Caller equality for the inferred root dimension and `target` (infer mode only). A `false` result or a throw counts as a violation. Omitted: exact per-axis equality. */
  readonly equal?: (left: RationalDimension, right: RationalDimension) => boolean;
  /**
   * Soft dimensional constraint penalty (`dimensional_constraint_penalty` in PySR).
   * Finite number `>= 0`. Omitted: hard rejection (`+Infinity`). Set: violating trees
   * are kept with `loss + penalty`.
   */
  readonly penalty?: number;
}

/**
 * When adaptive parsimony records offspring complexities within one generation.
 * @internal Test hook only; not on the package barrel.
 */
export type FrequencyRecordTiming = 'island-boundary' | 'after-merge' | 'per-offspring';

/** Budget and evolution knobs for {@link searchScalars}. */
export interface ScalarSearchOptions extends ScalarEvolutionOptions {
  readonly grammar: ScalarGrammar;
  /** Not advanced by the search: every stream is a `fork` of it. */
  readonly rng: SeededRng;
  /** Trees per population. Default 27. */
  readonly populationSize?: number;
  /** Contestants per tournament. Default 15. */
  readonly tournamentSize?: number;
  /** Chance that the best contestant wins; rank `r` wins with `p (1 - p)^r`. Default 0.982. */
  readonly tournamentP?: number;
  /** Chance that an evaluated tree has its parameters refitted. Default 0.14. */
  readonly optimizeProbability?: number;
  /**
   * Elementwise loss for ranking and for every refit. Default `'l2'`: today's sum of
   * squares, including `+Infinity` when any row is invalid. Accepts all LossFunctions.jl
   * distance and classification margin losses (string name, parameterized spec object,
   * or descriptor returned by {@link huberLoss}, {@link quantileLoss}, {@link dwdMarginLoss},
   * etc.) as well as a custom elementwise function `(pred, obs, weight) => number`
   * (incompatible with `parallel`). Mutually exclusive with `lossFunction` and
   * `lossFunctionExpression`. Omitted is the default branch, so the seed-7 pin is unchanged.
   */
  readonly loss?: ScalarLossOption;
  /**
   * Full-objective loss function (`loss_function` in PySR) receiving `(node, dataset)`
   * and replacing elementwise batch loss scoring entirely. Mutually exclusive with
   * `loss` and `lossFunctionExpression`; incompatible with `parallel`.
   */
  readonly lossFunction?: ScalarLossFunction;
  /**
   * Expression-level full-objective loss function (`loss_function_expression` in PySR)
   * receiving `(expression, dataset)` and replacing elementwise batch loss scoring
   * entirely. Mutually exclusive with `loss` and `lossFunction`; incompatible with
   * `parallel`.
   */
  readonly lossFunctionExpression?: ScalarLossFunctionExpression;
  /**
   * How elementwise row losses are aggregated across positively weighted valid rows:
   * `'sum'` (default, preserves seed-7 pin) or `'mean'` (divides by total active weight).
   */
  readonly lossReduction?: ScalarLossReduction;
  /**
   * Pareto front scoring scale forwarded to {@link scoreFront}: `'log'` (default,
   * `-Math.log(loss / prevLoss) / dComplexity`) or `'linear'` (PySR's
   * `-dLoss / dComplexity`, supporting negative and zero losses directly).
   */
  readonly lossScale?: 'log' | 'linear';
  /**
   * Per-row weights for that loss. Length must equal `observed.length`; every
   * weight is finite and `>= 0`. A zero weight drops that row. Omitted: every
   * row weighs 1.
   */
  readonly rowWeights?: Float64Array;
  /**
   * How a tree that is invalid on at least one row is ranked. Default `'reject'`:
   * today's `+Infinity` — such a tree never enters the hall. `'penalize'` scores
   * {@link INVALID_ROW_PENALTY} (the fitter's existing invalid-row penalty) times
   * the number of invalid rows a positive `rowWeights` entry covers, plus the
   * chosen `loss` on the valid rows; a zero-weight row is dropped on both sides.
   * A tree with no valid row reports the penalty times the number of positively
   * weighted rows (each invalid among them adds one penalty). The penalty is
   * absolute, not scaled to the target magnitude. The ranker adds that sum on top
   * of the valid-row loss; the fitter's reported loss counts only valid rows and
   * freezes invalid rows with a squared penalty inside LM — different objectives.
   * Refit acceptance compares both sides with {@link scoreOnProblem} / the ranker.
   * Omitted is the default branch, so the seed-7 pin is unchanged.
   */
  readonly invalidRows?: 'reject' | 'penalize';
  /**
   * Per-node weights for the complexity the hall, the truncation tie-break, and
   * adaptive parsimony rank by. `ScalarComplexityWeights` from
   * `@danielsimonjr/mathts-expression`; omitted fields weigh 1, so `{}` (and an
   * omitted option) is today's node count. Weights are normalized once before the
   * first yield into a frozen snapshot; only plain data objects are accepted at
   * the top level and on `op`, `call`, and per-name `symbol` records (prototype
   * `Object.prototype` or `null`). Own keys are read exactly once via
   * `Reflect.ownKeys`; non-enumerable keys and accessor properties throw
   * `RangeError`. Every weight must be a finite number; weights that would make
   * `grammar.maxSize` nodes sum to a non-finite complexity also throw before the
   * first yield. Zero and negative weights are accepted: they are summed and
   * `Math.round`ed by `scalarComplexity` like any other weight. Nested record
   * keys must use lowered call names (`ln` is stored as `log`); unknown keys are
   * kept in the snapshot but ignored at scoring time.
   */
  readonly complexityWeights?: ScalarComplexityWeights;
  /**
   * Custom per-tree complexity function (`complexity_mapping`). Mutually exclusive
   * with `complexityWeights` (passing both throws `RangeError` before the first
   * yield). Every place that reads complexity — the hall of fame, the elitist
   * truncation tie-break, constant `parsimony`, adaptive parsimony, and
   * `earlyStop.when` — routes through this hook. Must return a finite number
   * `>= 0` (`TypeError` for non-numbers, `RangeError` for non-finite or negative
   * values; `-0` is normalized to `0`). `grammar.maxSize` and `warmupMaxSize`
   * continue to bound raw node count (`scalarSize`), not custom complexity. Must
   * be a pure function of the node for deterministic reproducibility.
   */
  readonly complexityOf?: (node: ScalarNode) => number;
  /**
   * Refit knobs forwarded to {@link fitScalarParameters}. An omitted field is
   * today's call: `restarts` 2, `maxIterations` 8, unbounded `maxEvaluations`,
   * `constants` `'named'`, no bounds, the fitter's default algorithm, and
   * `initial` set to the inherited vector (ones for the initial population).
   * The values are forwarded, not reimplemented; a bad option throws before
   * the first yield (`TypeError` for an invalid `constants` or non-number
   * `maxEvaluations`, `RangeError` for out-of-range numeric/bound values).
   */
  readonly fit?: ScalarFitOptions;
  /**
   * Chance that an offspring is a subtree crossover of two tournament parents
   * instead of a mutation of the first. Default 0: the coin is not drawn, so the
   * random stream matches a search that never had this option. In (0, 1] the
   * island stream draws the coin; on success a second parent is drawn with the
   * same tournament, {@link crossoverSubtrees} runs, and the child is kept when
   * it is non-null and the grammar (including `admit`) accepts it. Otherwise the search falls
   * through to the existing mutation attempts. The inherited parameter vector
   * is always the first parent's.
   */
  readonly crossoverProbability?: number;
  /**
   * Simplify each seed and each bred offspring once, before the grammar check and
   * the score, so the scored tree is the tree whose parameters are fitted. Default
   * `'off'`: neither simplifier runs and the seed-7 pin is unchanged. `'constants'`
   * folds numeric-only subtrees ({@link simplifyConstants}). `'algebraic'` runs the
   * expression simplifier ({@link simplifyScalar}); when it throws
   * `ScalarBuildError`, or its result fails the grammar (including `admit`), the
   * tree keeps its unsimplified shape. Trees that come out of `enumerateScalars`
   * are not simplified. Simplification draws no random numbers, but different
   * accepted trees can change how many mutation attempts succeed, so a run with
   * `simplify` on may diverge from an otherwise identical run with `'off'`; two
   * runs that share the same `simplify` mode and seed still match. Progress event
   * count stays budget-driven (`maxEvaluations`). When the simplified tree fails
   * the grammar, changes the valid/invalid pattern on a positively weighted row,
   * or disagrees in value within tolerance on such a row, the unsimplified tree
   * is kept. `admit` runs on the simplified tree when its canonical key differs;
   * a no-op fold (same key) is checked once. Algebraic simplification costs
   * milliseconds per tree; the option stays off by default and no speed claim is
   * made here.
   */
  readonly simplify?: 'off' | 'constants' | 'algebraic';
  /**
   * Opt-in SI dimension filter. Omitted: no dimension walk and the seed-7 pin is
   * unchanged. Set: after the grammar check (and any simplification) and before
   * the score, the tree that will be scored is checked. With parameters the
   * check is {@link solveParameterDimensions} when the fitted parameter list is
   * non-empty; an empty `problem.parameters` array forces infer mode even when
   * the grammar lists parameters. Without fitted parameters the check is
   * {@link inferScalarDimension}. In both modes the inferred or solved root
   * dimension must equal `target`.
   * An `add-mismatch`, `transcendental-arg-not-dimensionless`,
   * `non-literal-exponent-on-dimensional-base`, or `unknown-symbol` violation,
   * or an `inconsistent` solve, scores `Infinity` and never enters the hall —
   * the same bucket as a numerical failure — but still counts as an evaluation.
   * An underdetermined solve is scored normally (`'keep'`, the default) or
   * scored `Infinity` (`'reject'`). The check draws no random numbers.
   */
  readonly dimensions?: ScalarDimensionFilter;
  /**
   * Cap on tree evaluations, the initial population included. Required unless
   * `iterations` is set; at least one of `maxEvaluations` or `iterations` must be
   * provided.
   */
  readonly maxEvaluations?: number;
  /** Second cap on tree evaluations, reported as `'max-candidates'`. */
  readonly maxCandidates?: number;
  /**
   * Cap on outer evolution generations after the initial population (finite
   * integer `>= 1`). Each generation runs `cyclesPerGeneration` offspring batches
   * per island before migration and progress reporting, so an uncapped run with
   * enough initial trees performs
   * `(1 + iterations * cyclesPerGeneration) * populations * populationSize`
   * evaluations and yields `1 + iterations` progress events. Reported as
   * `stopReason: 'max-iterations'` when this cap binds before `maxEvaluations` or
   * `maxCandidates`.
   */
  readonly iterations?: number;
  /**
   * Trees injected into the initial population (`seeds`). The grammar's structural
   * rules filter them, and so does `grammar.admit` when it is set.
   */
  readonly seeds?: readonly ScalarNode[];
  /** Constant-perturbation scale handed to the mutations. Default 0.25. */
  readonly perturbationFactor?: number;
  /** How `selected` is chosen from the front. Omitted: no selection. */
  readonly modelSelection?: 'accuracy' | 'score' | 'best';
  /**
   * Independent islands, each with `populationSize` trees and its own random stream
   * (`rng.fork('island:' + index)`). Default 1, which draws from `rng.fork('population')`.
   * Evaluations are counted across all islands. The islands' score calls overlap
   * within one generation when worker scoring is active; without `parallel`, or below
   * the row threshold, evaluation stays on the caller thread and overlap does not
   * increase throughput. The merge after the scores runs in island-index order.
   */
  readonly populations?: number;
  /**
   * Number of offspring batches each island breeds, evaluates, and merges before
   * migration, annealing decay, early-stop checking, and progress reporting
   * (`ncycles_per_iteration`). Finite integer `>= 1`. Default `1`, and `tournamentSize`
   * with `evolution: 'regularized'`, which makes about `populationSize` trees.
   */
  readonly cyclesPerGeneration?: number;
  /**
   * @internal Test hook only: when offspring complexities reach the adaptive-parsimony
   * window within a generation. Default `island-boundary` matches the sequential schedule.
   */
  readonly frequencyRecordTiming?: FrequencyRecordTiming;
  /**
   * Expected share of each island replaced by another island's best trees after every
   * generation, in [0, 1]. The count is the expectation rounded at random. Default 0.00036
   * (`fractionReplaced`).
   */
  readonly fractionReplaced?: number;
  /**
   * Shrink the constant perturbation scale over the run: the mutation temperature starts
   * at `initialTemperature` and is multiplied by `annealingDecay` (0.995) after every
   * generation. Default: on when `populations > 1`, so a single population stays the M13a
   * search. With `evolution: 'regularized'` it is on by default and anneals the
   * acceptance of a worse tree instead ({@link SimulatedAnnealingPlugin}).
   */
  readonly annealing?: boolean;
  /**
   * Starting temperature when `annealing` is on. Default 3.17. With
   * `evolution: 'regularized'` it is the `alpha` of PySR: the cost difference that is
   * accepted with probability 1/e at the start of a generation.
   */
  readonly initialTemperature?: number;
  /**
   * Constant parsimony coefficient (`>= 0`, finite; default `0`). Adds
   * `parsimony * complexity` to the loss used for **ranking** — tournament
   * selection (including as the base cost under `adaptiveParsimony`), elitist
   * population/migration truncation, and same-key hall survival — without
   * changing the raw `ScoredCandidate.loss` reported on the front. Default `0`
   * leaves the seed-7 pin bit-identical.
   */
  readonly parsimony?: number;
  /**
   * Rank tournament contestants by `loss * exp(adaptiveParsimonyScaling * f)`, where `f`
   * is the share of recent evaluations that had the contestant's complexity. Crowded
   * sizes lose, so the population explores every size. Default: on when `populations > 1`.
   */
  readonly adaptiveParsimony?: boolean;
  /** Strength of the adaptive-parsimony penalty. Default 1040. */
  readonly adaptiveParsimonyScaling?: number;
  /**
   * Evaluate every generation's trees on workers (M14) once `observed` has at least
   * {@link SCALAR_PARALLEL_MIN_ROWS} (10,000) rows; below that, and when omitted,
   * evaluation stays on the caller thread. `refits: true` also sends the parameter refits,
   * `procs` sets the number of workers, and `parallelism: 'multiprocessing'` starts
   * processes instead of threads. The workers return the values the caller thread would
   * compute, bit for bit, and every random draw stays on the caller thread, so a parallel
   * run equals the serial run for the same seed. Overlapped islands only overlap worker score calls; the
   * caller-thread path does not gain throughput from SR-13. `timeoutMs` (default 30000,
   * must be positive) bounds each worker task, including time queued behind other islands'
   * submissions in the same generation — scale it with `populations` when several islands
   * score together. A `pool` you pass is yours to terminate; without one the search starts
   * a pool when it first needs it and terminates it when the generator finishes or is closed.
   */
  readonly parallel?: ScalarPopulationParallelOptions;
  /**
   * Cancellation signal (SR-15). The search checks it before the initial population
   * and between generations, never in the middle of a random draw or a scored batch.
   * Already aborted before the first yield: the result has an empty front,
   * `evaluations: 0`, and `stopReason: 'cancelled'`. Aborted after a yield: the
   * generator returns the last progress as the result with `stopReason: 'cancelled'`
   * and does not start another generation (a generation that was already breeding
   * and scoring runs to completion first). A pool the search owns is still
   * terminated. Omitted: no cancellation and the seed-7 pin is unchanged.
   */
  readonly signal?: AbortSignalLike;
  /**
   * Optional early stop (SR-15, extended in #1650). Omitted: the search runs to
   * its evaluation/iteration cap. Set: requires at least one of `loss` (finite)
   * or `when` (`(loss, complexity) => boolean`). After each generation (the
   * initial population included), the Pareto front rows of the hall of fame are
   * checked: a row satisfies the rule when `(loss === undefined || row.loss <= loss)`
   * and `(when === undefined || when(row.loss, row.complexity) === true)`. Once
   * satisfied for `generations` (integer `>= 1`, default `1`) consecutive
   * generations, the search yields that generation's progress and returns
   * `stopReason: 'early-stop'`. Validated and frozen before the first yield.
   */
  readonly earlyStop?: ScalarEarlyStopOptions;
  /**
   * Gradual `maxSize` warm-up (`warmup_maxsize_by`). Omitted: `grammar.maxSize`
   * applies from generation 0 and the seed-7 pin is unchanged. Set: the effective
   * raw-node limit (`scalarSize`) starts at `startSize` (default
   * `Math.min(3, Math.floor(grammar.maxSize))`) for the initial population
   * (generation 0) and ramps linearly over `generations` evolution generations to
   * `grammar.maxSize`. Enforced through `scalarGrammarAccepts(grammar, node, effectiveMaxSize)`.
   */
  readonly warmupMaxSize?: ScalarWarmupMaxSizeOptions;
  /**
   * Factor forwarded to {@link selectFrontModel}'s `bestLossFactor` when
   * `modelSelection` is set (SR-16). Omitted: the factor `selectFrontModel`
   * already defaults to (1.5), so today's call is unchanged. A non-finite value
   * throws `RangeError` before the search starts, even when `modelSelection` is
   * omitted. Only read when `modelSelection` is set. Values in `(0, 1)` can make
   * the `'best'` filter keep no row once selection runs, which throws
   * {@link ParetoFrontError} mid-run; `1` is the safe lower boundary (only
   * minimum-loss rows qualify).
   */
  readonly bestLossFactor?: number;
  /**
   * Wall-clock budget in milliseconds (finite number > 0; `RangeError` otherwise).
   * Omitted: no time limit, and the run is bit-identical to one without the option. Set:
   * once the elapsed time since the generator started reaches the budget, the search
   * returns the last progress with `stopReason: 'time-limit'`. It is checked between
   * generations (and before the first one), so a generation that is already running
   * finishes first. A pool the search owns is still terminated. The clock makes the
   * stopping point machine-dependent, so the option is opt-in.
   */
  readonly maxWallClockMs?: number;
  /**
   * Huber threshold `d` for `loss: 'huber'` (finite number > 0, default 1): the loss of a
   * residual `a` is `a²/2` for `|a| <= d` and `d·(|a| − d/2)` above (LossFunctions.jl
   * `HuberLoss(d)`). Used by both the ranker and the parameter refits.
   */
  readonly huberDelta?: number;
  /**
   * Optional checkpoint previously returned on {@link ScalarSearchResult.checkpoint}
   * to resume evolution seamlessly (`warmStart`). Every `ScalarNode` inside the
   * checkpoint is validated through `createScalarBuilder().from(...)` before use.
   * Omitted: fresh search from generation 0 (seed-7 pin unchanged).
   */
  readonly resumeFrom?: SearchCheckpoint;
  /**
   * What the search evolves (`expression_spec` in PySR): a {@link TemplateExpressionSpec}
   * fixes the structure of the equation, a {@link GraphExpressionSpec} shares
   * subexpressions. Omitted, or a {@link StandardExpressionSpec}: one tree over the
   * columns. `front` holds the whole trees in every case; `expressions` holds their
   * parts. The parameters of the specification are added to the fitted parameters.
   */
  readonly expressionSpec?: AbstractExpressionSpec;
  /**
   * Bits of the floating-point numbers that trees are evaluated in: 64 (default), 32 or
   * 16. Columns, observations, constants and every intermediate result are rounded to
   * that format. Constants are refitted in double precision and rounded afterwards, and
   * a refit is kept only when it lowers the loss in the reduced precision.
   */
  readonly precision?: ScalarPrecision;
  /**
   * Breeds each generation on a random batch of rows (`batching` in PySR). Every
   * generation draws its own batch from the seed and scores parents, offspring and
   * refits on it; its survivors and its best tree per complexity are then scored on all
   * rows, and only those losses reach `front`. `evaluations` counts the offspring, not
   * the two scorings of the population. A custom `lossFunction` gets the batch as its data.
   */
  readonly batching?: ScalarBatchingOptions;
}

/**
 * JSON-safe numeric value in a {@link SearchCheckpoint}: finite numbers stay
 * numbers, while `Infinity`, `-Infinity`, and `NaN` are stored as strings so
 * `JSON.parse(JSON.stringify(checkpoint))` is lossless.
 */
export type SerializedSearchNumber = number | 'Infinity' | '-Infinity' | 'NaN';

/** Serialized evaluated tree in a {@link SearchCheckpoint}. */
export interface SerializedIndividual {
  readonly node: ScalarNode;
  readonly key: string;
  readonly loss: SerializedSearchNumber;
  readonly complexity: number;
  readonly parameters: readonly number[];
}

/** Serialized island state in a {@link SearchCheckpoint}. */
export interface SerializedIsland {
  readonly rng: SeededRngState;
  readonly population: readonly SerializedIndividual[];
  /** State of the plugins by plugin name. */
  readonly plugins?: Readonly<Record<string, unknown>>;
}

/** Serialized hall-of-fame state in a {@link SearchCheckpoint}. */
export interface SerializedHallOfFame {
  readonly byKey: readonly SerializedIndividual[];
  readonly byComplexityKeys: readonly (readonly [number, string])[];
}

/** Serialized complexity frequency sliding window in a {@link SearchCheckpoint}. */
export interface SerializedComplexityFrequency {
  readonly ring: readonly number[];
  readonly next: number;
}

/**
 * Plain JSON-serializable snapshot of a {@link searchScalars} run (`stateStream_`),
 * containing islands, hall of fame, RNG states, annealing temperature, generation,
 * evaluations, and adaptive-parsimony window. Resuming from a checkpoint via
 * {@link ScalarSearchOptions.resumeFrom} reproduces an uninterrupted run bit-for-bit.
 */
export interface SearchCheckpoint {
  readonly schemaVersion: 1;
  readonly seed: number;
  readonly generation: number;
  readonly evaluations: number;
  readonly temperature: number;
  readonly simplifyFallbacks: number;
  readonly earlyStreak: number;
  readonly pendingMigration: boolean;
  readonly parameterNames: readonly string[];
  readonly migrationRng: SeededRngState;
  readonly islands: readonly SerializedIsland[];
  readonly hallOfFame: SerializedHallOfFame;
  readonly frequency?: SerializedComplexityFrequency;
}

/**
 * Optional early-stopping rule for {@link searchScalars}.
 *
 * At least one of `loss` or `when` must be provided. After each generation
 * (including the initial population), the Pareto front rows of the hall of fame
 * are inspected in ascending complexity order. Once a front row satisfies both
 * `loss` (when set) and `when` (when set) for `generations` (default `1`)
 * consecutive generations, the search returns `stopReason: 'early-stop'`.
 */
export interface ScalarEarlyStopOptions {
  /** Finite loss threshold; a row satisfies it when `row.loss <= loss`. */
  readonly loss?: number;
  /** Consecutive generations the rule must hold before stopping. Integer `>= 1`. Default `1`. */
  readonly generations?: number;
  /**
   * Custom predicate evaluated on each Pareto-front hall row `(loss, complexity)`
   * after each generation. Must return `true` to satisfy the rule for that row.
   */
  readonly when?: (loss: number, complexity: number) => boolean;
}

/**
 * Gradual `maxSize` warm-up schedule for {@link searchScalars}.
 *
 * The effective maximum raw node count (`scalarSize`) starts at `startSize`
 * (default `Math.min(3, Math.floor(grammar.maxSize))`) at the initial population
 * (generation 0) and grows linearly over `generations` evolution generations to
 * `grammar.maxSize`:
 * `Math.floor(startSize + (targetSize - startSize) * Math.min(1, generation / generations))`.
 */
export interface ScalarWarmupMaxSizeOptions {
  /** Number of evolution generations to reach `grammar.maxSize`. Integer `>= 1`. */
  readonly generations: number;
  /**
   * Starting effective `maxSize` at generation 0 (the initial population).
   * Defaults to `Math.min(3, Math.floor(grammar.maxSize))`. Must be an integer
   * in `[1, grammar.maxSize]`.
   */
  readonly startSize?: number;
}

/** Budget, bounds, and start-vector knobs for the search's parameter refits. */
export interface ScalarFitOptions {
  /** Restarted fits per refit. Default 2. Must be an integer >= 0. */
  readonly restarts?: number;
  /** Optimizer iterations per fit. Default 8. Must be an integer >= 0. */
  readonly maxIterations?: number;
  /**
   * Maximum number of objective/residual evaluations per refit across all
   * attempts and restarts (finite integer >= 1). Default: unbounded.
   */
  readonly maxEvaluations?: number;
  /**
   * Which constants a refit optimizes.
   *
   * - `'named'` (default): optimize only the named parameters in
   *   `problem.parameters ?? grammar.parameters`; numeric literal leaves stay
   *   fixed unless perturbed by mutation (leaves the seed-7 pin unchanged).
   * - `'all'`: also lift every numeric literal leaf in the candidate tree to
   *   an independent temporary parameter initialized to its current value,
   *   refit jointly with any named parameters, and write the fitted finite
   *   values back as numeric literal leaves in the tree.
   */
  readonly constants?: 'named' | 'all';
  /**
   * One `[lo, hi]` pair per parameter. Endpoints are finite or `±Infinity`;
   * `lo` must not exceed `hi`, and the length must equal the parameter count.
   * Default: unbounded.
   */
  readonly bounds?: readonly (readonly [number, number])[];
  /** Optimizer. Default: the fitter's choice (`'lm'` for `'l2'`, `'bfgs'` otherwise). */
  readonly algorithm?: 'lm' | 'bfgs' | 'nelder-mead';
  /**
   * How a refit differentiates a tree (`autodiff_backend` in PySR). `'reverse'` is the
   * faster one for trees with about four or more constants; its rounding differs, so the
   * search can take another path than with `'forward'` (default).
   */
  readonly autodiff?: ScalarAutodiffMode;
  /**
   * Start vector of every refit. Length must equal the parameter count and every
   * value must be finite. Default: the tree's inherited vector (ones at the
   * initial population).
   */
  readonly initial?: ArrayLike<number>;
}

/** One progress event; `status` is always `'fitted'`. */
export interface SearchProgress {
  readonly status: 'fitted';
  readonly evaluations: number;
  /** Generation number (`0` for the initial population, `1..N` for evolution generations). */
  readonly generation: number;
  /** Annealing temperature used during this generation. */
  readonly temperature: number;
  /** Pareto front of the hall of fame, ascending complexity. */
  readonly front: ScoredCandidate<ScalarNode>[];
  /** Names that `fittedParameters` rows are ordered by. */
  readonly parameterNames: readonly string[];
  /** Parameter values behind each `front` row's loss; same order as `front`. */
  readonly fittedParameters: Float64Array[];
  readonly selected?: ScoredCandidate<ScalarNode>;
  /** With `expressionSpec`: the parts of each `front` row; same order as `front`. */
  readonly expressions?: ScalarExpressionView[];
}

/**
 * Names the reasons a scalar search stops: limits, cancellation, early stop, or `'stalled'`
 * when no mutation gave a tree to score for many generations.
 */
export type ScalarSearchStopReason =
  | 'max-evaluations'
  | 'max-candidates'
  | 'max-iterations'
  | 'cancelled'
  | 'early-stop'
  | 'time-limit'
  | 'stalled';

/** Final value of the async generator returned by {@link searchScalars}. */
export interface ScalarSearchResult {
  readonly front: ScoredCandidate<ScalarNode>[];
  readonly parameterNames: readonly string[];
  readonly fittedParameters: Float64Array[];
  readonly stopReason: ScalarSearchStopReason;
  readonly evaluations: number;
  readonly seed: number;
  readonly selected?: ScoredCandidate<ScalarNode>;
  /**
   * How often a seed or offspring kept its unsimplified shape because simplification
   * threw (other than `ScalarBuildError`), failed the grammar or row-wise evaluation
   * check, or hit a `RangeError` from a deep simplify. Zero when `simplify` is
   * `'off'` or omitted.
   */
  readonly simplifyFallbacks: number;
  /** Serializable checkpoint snapshot for exact warm-start resumption. */
  readonly checkpoint: SearchCheckpoint;
  /** With `expressionSpec`: the parts of each `front` row; same order as `front`. */
  readonly expressions?: ScalarExpressionView[];
}

/**
 * Gives tests access to the private `simplifyCandidate` routine.
 * @internal Exported for unit tests; not part of the package barrel.
 */
export function simplifyCandidateForTest(
  node: ScalarNode,
  mode: ScalarSearchOptions['simplify'],
  recordFallback?: () => void
): ScalarNode {
  return simplifyCandidate(node, mode, recordFallback);
}

/**
 * Adds individuals to a new hall of fame.
 * Returns its Pareto front and the fitted parameters of each front member.
 * @internal Exported for unit tests; not part of the package barrel.
 */
export function hallFrontForTest(
  individuals: readonly EvaluatedIndividual[],
  constantParsimony = 0,
  lossScale: 'log' | 'linear' = 'log'
): {
  front: ScoredCandidate<ScalarNode>[];
  fittedParameters: Float64Array[];
} {
  const hall = new HallOfFame(constantParsimony, lossScale);
  for (const ind of individuals) {
    hall.add(ind);
  }
  return hall.front();
}

const DEFAULT_POPULATION_SIZE = 27;
const DEFAULT_TOURNAMENT_SIZE = 15;
const DEFAULT_TOURNAMENT_P = 0.982;
const DEFAULT_OPTIMIZE_PROBABILITY = 0.14;
const DEFAULT_CROSSOVER_PROBABILITY = 0;
const DEFAULT_PERTURBATION_FACTOR = 0.25;
const DEFAULT_FRACTION_REPLACED = 0.00036;
const DEFAULT_INITIAL_TEMPERATURE = 3.17;
const DEFAULT_PARSIMONY = 0;
const DEFAULT_PARSIMONY_SCALING = 1040;
const DEFAULT_CYCLES_PER_GENERATION = 1;
const DEFAULT_WARMUP_START_SIZE = 3;

/** A search ends after this many generations in a row without an evaluation. */
const STALL_GENERATIONS = 1000;

/** Migrants are drawn from the best this-many trees of the donor island. */
const MIGRANT_POOL = 12;

/** Evaluations that the complexity frequencies remember (running window). */
const FREQUENCY_WINDOW = 100_000;

/** Row-wise agreement when accepting a simplified tree (positively weighted rows only). */
const SIMPLIFY_EVAL_REL_TOL = 1e-12;
const SIMPLIFY_EVAL_ABS_TOL = 1e-14;

function paramNames(problem: ScalarSearchProblem, grammar: ScalarGrammar): readonly string[] {
  return problem.parameters ?? grammar.parameters ?? [];
}

/** Work between macrotask yields in the generation loop. */
const MACROTASK_YIELD_MS = 10;

/** Resolves on the macrotask queue (setImmediate where it exists, else setTimeout 0). */
function yieldToMacrotask(): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof setImmediate === 'function') {
      setImmediate(resolve);
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function positiveInteger(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`searchScalars: ${name} must be an integer >= 1, got ${value}`);
  }
}

function probability(name: string, value: number): void {
  if (!(value >= 0 && value <= 1)) {
    throw new RangeError(`searchScalars: ${name} must be in [0, 1], got ${value}`);
  }
}

function nonNegativeFinite(name: string, value: number): void {
  if (!(Number.isFinite(value) && value >= 0)) {
    throw new RangeError(`searchScalars: ${name} must be a finite number >= 0, got ${value}`);
  }
}

/** Plain data object only — rejects `Map`, typed arrays, `Date`, and class instances. */
function isDataPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function complexityWeightDescriptorError(path: string, reason: string): never {
  throw new RangeError(`searchScalars: complexityWeights ${path} ${reason}`);
}

function readComplexityWeightValue(path: string, value: unknown): number {
  if (value === undefined) {
    complexityWeightDescriptorError(path, 'must not be undefined when read');
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    complexityWeightDescriptorError(path, `must be a finite number, got ${String(value)}`);
  }
  if (value < 0) {
    complexityWeightDescriptorError(path, `must be >= 0, got ${value}`);
  }
  return value;
}

function readOwnComplexityWeightRecord(
  path: string,
  record: Record<string, unknown>
): Record<string, number> {
  if (!isDataPlainObject(record)) {
    complexityWeightDescriptorError(path, `must be a plain object, got ${String(record)}`);
  }
  const out: Record<string, number> = {};
  for (const key of Reflect.ownKeys(record)) {
    if (typeof key !== 'string') {
      complexityWeightDescriptorError(path, 'own keys must be strings');
    }
    const desc = Object.getOwnPropertyDescriptor(record, key);
    if (desc === undefined) {
      continue;
    }
    if (!desc.enumerable) {
      complexityWeightDescriptorError(
        `${path}.${key}`,
        'must be an enumerable own property (non-enumerable keys are rejected)'
      );
    }
    if (desc.get !== undefined || desc.set !== undefined) {
      complexityWeightDescriptorError(`${path}.${key}`, 'must be a data property, not an accessor');
    }
    if (desc.value === undefined) {
      continue;
    }
    out[key] = readComplexityWeightValue(`${path}.${key}`, desc.value);
  }
  return out;
}

function readOptionalTopComplexityField(
  weights: Record<string, unknown>,
  key: 'number' | 'op' | 'call' | 'symbol'
): unknown {
  if (!Object.prototype.hasOwnProperty.call(weights, key)) {
    return undefined;
  }
  const desc = Object.getOwnPropertyDescriptor(weights, key);
  if (desc === undefined) {
    return undefined;
  }
  if (!desc.enumerable) {
    complexityWeightDescriptorError(
      key,
      'must be an enumerable own property (non-enumerable keys are rejected)'
    );
  }
  if (desc.get !== undefined || desc.set !== undefined) {
    complexityWeightDescriptorError(key, 'must be a data property, not an accessor');
  }
  return desc.value;
}

/**
 * Validates `complexityWeights` once, copies every own enumerable data property into a
 * fresh snapshot, and freezes it so later caller mutation or accessor tricks cannot
 * change the run. Unknown keys on nested records are stored but ignored by
 * {@link scalarComplexity}; keys must use lowered call names (`ln` is stored as `log`).
 */
function normalizeComplexityWeights(
  weights: ScalarComplexityWeights,
  maxSize: number
): Readonly<ScalarComplexityWeights> {
  if (!isDataPlainObject(weights)) {
    throw new RangeError(
      `searchScalars: complexityWeights must be a plain object, got ${String(weights)}`
    );
  }
  const snapshot: {
    number?: number;
    op?: Record<string, number>;
    call?: Record<string, number>;
    symbol?: number | Record<string, number>;
  } = {};
  let maxNodeWeight = 1;
  const noteWeight = (w: number): void => {
    maxNodeWeight = Math.max(maxNodeWeight, Math.abs(w));
  };

  const numberVal = readOptionalTopComplexityField(weights, 'number');
  if (numberVal !== undefined) {
    snapshot.number = readComplexityWeightValue('number', numberVal);
    noteWeight(snapshot.number);
  }

  const opVal = readOptionalTopComplexityField(weights, 'op');
  if (opVal !== undefined) {
    snapshot.op = readOwnComplexityWeightRecord('op', opVal as Record<string, unknown>);
    for (const w of Object.values(snapshot.op)) {
      noteWeight(w);
    }
  }

  const callVal = readOptionalTopComplexityField(weights, 'call');
  if (callVal !== undefined) {
    snapshot.call = readOwnComplexityWeightRecord('call', callVal as Record<string, unknown>);
    for (const w of Object.values(snapshot.call)) {
      noteWeight(w);
    }
  }

  const symbolVal = readOptionalTopComplexityField(weights, 'symbol');
  if (symbolVal !== undefined) {
    if (typeof symbolVal === 'number') {
      snapshot.symbol = readComplexityWeightValue('symbol', symbolVal);
      noteWeight(snapshot.symbol);
    } else {
      snapshot.symbol = readOwnComplexityWeightRecord(
        'symbol',
        symbolVal as Record<string, unknown>
      );
      for (const w of Object.values(snapshot.symbol)) {
        noteWeight(w);
      }
    }
  }

  maxNodeWeight = Math.max(maxNodeWeight, 1);
  const worstSum = maxSize * maxNodeWeight;
  if (!Number.isFinite(worstSum)) {
    throw new RangeError(
      `searchScalars: complexityWeights would produce non-finite complexity at grammar.maxSize ${maxSize}`
    );
  }

  return Object.freeze(snapshot) as Readonly<ScalarComplexityWeights>;
}

/** Dimension of a unit; the empty unit and `1` have none. */
function unitDimension(unit: string): RationalDimension {
  const name = unit.trim();
  // An angle has no SI dimension.
  return unitToRationalDimension(name === '' || name === '1' ? 'rad' : name);
}

function cloneDimensionVector(
  vector: RationalDimension | string,
  label: string
): RationalDimension {
  if (typeof vector === 'string') return unitDimension(vector);
  validateDimensionVector(vector, label);
  return [
    vector[0].clone(),
    vector[1].clone(),
    vector[2].clone(),
    vector[3].clone(),
    vector[4].clone(),
    vector[5].clone(),
    vector[6].clone(),
  ];
}

function dimensionSymbolsDescriptorError(path: string, reason: string): never {
  throw new RangeError(`searchScalars: dimensions.symbols ${path} ${reason}`);
}

function readDimensionSymbolsRecord(
  symbolsVal: unknown
): Readonly<Record<string, RationalDimension>> {
  if (!isDataPlainObject(symbolsVal)) {
    throw new RangeError(
      `searchScalars: dimensions.symbols must be a plain object, got ${String(symbolsVal)}`
    );
  }
  const out: Record<string, RationalDimension> = {};
  for (const key of Reflect.ownKeys(symbolsVal)) {
    if (typeof key !== 'string') {
      dimensionSymbolsDescriptorError('', 'own keys must be strings');
    }
    const desc = Object.getOwnPropertyDescriptor(symbolsVal, key);
    if (desc === undefined) {
      continue;
    }
    if (!desc.enumerable) {
      dimensionSymbolsDescriptorError(
        key,
        'must be an enumerable own property (non-enumerable keys are rejected)'
      );
    }
    if (desc.get !== undefined || desc.set !== undefined) {
      dimensionSymbolsDescriptorError(key, 'must be a data property, not an accessor');
    }
    if (desc.value === undefined) {
      continue;
    }
    out[key] = cloneDimensionVector(
      desc.value as RationalDimension,
      `searchScalars: dimensions.symbols['${key}']`
    );
  }
  return Object.freeze(out);
}

/** {@link ScalarDimensionFilter} with every unit read. */
interface NormalizedDimensionFilter extends ScalarDimensionFilter {
  readonly symbols: Readonly<Record<string, RationalDimension>>;
  readonly target: RationalDimension;
}

/**
 * Copy caller `dimensions` into a frozen snapshot before the first yield, mirroring
 * {@link normalizeComplexityWeights}.
 */
function normalizeDimensionFilter(raw: ScalarDimensionFilter): NormalizedDimensionFilter {
  if (!isDataPlainObject(raw)) {
    throw new RangeError(`searchScalars: dimensions must be a plain object, got ${String(raw)}`);
  }
  const record = raw as Record<string, unknown>;
  if (!('symbols' in record)) {
    throw new RangeError('searchScalars: dimensions.symbols is required');
  }
  if (!('target' in record)) {
    throw new RangeError('searchScalars: dimensions.target is required');
  }
  const symbols = readDimensionSymbolsRecord(record.symbols);
  const target = cloneDimensionVector(
    record.target as RationalDimension,
    'searchScalars: dimensions.target'
  );
  const onUnderdetermined = record.onUnderdetermined;
  if (
    onUnderdetermined !== undefined &&
    onUnderdetermined !== 'keep' &&
    onUnderdetermined !== 'reject'
  ) {
    throw new RangeError(
      `searchScalars: dimensions.onUnderdetermined must be 'keep' or 'reject', got ${String(onUnderdetermined)}`
    );
  }
  const equal = record.equal;
  if (equal !== undefined && typeof equal !== 'function') {
    throw new RangeError(
      `searchScalars: dimensions.equal must be a function, got ${String(equal)}`
    );
  }
  const penalty = record.penalty;
  if (penalty !== undefined) {
    if (typeof penalty !== 'number') {
      throw new TypeError(
        `searchScalars: dimensions.penalty must be a finite number >= 0, got ${typeof penalty}`
      );
    }
    if (!Number.isFinite(penalty) || penalty < 0) {
      throw new RangeError(
        `searchScalars: dimensions.penalty must be a finite number >= 0, got ${penalty}`
      );
    }
  }
  return Object.freeze({
    symbols,
    target,
    onUnderdetermined: onUnderdetermined === 'reject' ? 'reject' : 'keep',
    ...(equal === undefined ? {} : { equal: equal as ScalarDimensionFilter['equal'] }),
    ...(penalty === undefined ? {} : { penalty }),
  });
}

/** Keeps reported parameter vectors inside `fit.bounds` when bounds are set. */
function clampParametersToBounds(
  parameters: Float64Array,
  bounds: readonly (readonly [number, number])[]
): Float64Array {
  const out = Float64Array.from(parameters);
  for (let i = 0; i < out.length; i += 1) {
    const [lo, hi] = bounds[i]!;
    if (Number.isFinite(lo) && Number.isFinite(hi) && lo === hi) {
      out[i] = lo;
      continue;
    }
    let x = out[i]!;
    if (Number.isFinite(lo)) {
      x = Math.max(lo, x);
    }
    if (Number.isFinite(hi)) {
      x = Math.min(hi, x);
    }
    out[i] = x;
  }
  return out;
}

function assertFitOptions(
  fit: ScalarFitOptions,
  parameterCount: number,
  lossInfo: { readonly isL2: boolean; readonly isZeroOne: boolean; readonly label: string }
): void {
  if (fit.algorithm === 'lm' && !lossInfo.isL2) {
    throw new RangeError(
      `searchScalars: fit.algorithm 'lm' is only valid for loss 'l2', got loss '${lossInfo.label}'`
    );
  }
  if (fit.algorithm === 'bfgs' && lossInfo.isZeroOne) {
    throw new RangeError(
      "searchScalars: fit.algorithm 'bfgs' is not valid for non-differentiable loss 'zero-one'; use 'nelder-mead'"
    );
  }
  if (fit.restarts !== undefined && (!Number.isInteger(fit.restarts) || fit.restarts < 0)) {
    throw new RangeError(
      `searchScalars: fit.restarts must be an integer >= 0, got ${fit.restarts}`
    );
  }
  if (
    fit.maxIterations !== undefined &&
    (!Number.isInteger(fit.maxIterations) || fit.maxIterations < 0)
  ) {
    throw new RangeError(
      `searchScalars: fit.maxIterations must be an integer >= 0, got ${fit.maxIterations}`
    );
  }
  if (fit.constants !== undefined && fit.constants !== 'named' && fit.constants !== 'all') {
    throw new TypeError(
      `searchScalars: fit.constants must be 'named' or 'all', got ${String(fit.constants)}`
    );
  }
  if (fit.autodiff !== undefined && fit.autodiff !== 'forward' && fit.autodiff !== 'reverse') {
    throw new RangeError(
      `searchScalars: fit.autodiff must be 'forward' or 'reverse', got ${String(fit.autodiff)}`
    );
  }
  if (fit.maxEvaluations !== undefined) {
    if (typeof fit.maxEvaluations !== 'number') {
      throw new TypeError(
        `searchScalars: fit.maxEvaluations must be a positive integer, got ${String(fit.maxEvaluations)}`
      );
    }
    if (!Number.isInteger(fit.maxEvaluations) || fit.maxEvaluations < 1) {
      throw new RangeError(
        `searchScalars: fit.maxEvaluations must be a positive integer, got ${fit.maxEvaluations}`
      );
    }
  }
  if (
    fit.algorithm !== undefined &&
    fit.algorithm !== 'lm' &&
    fit.algorithm !== 'bfgs' &&
    fit.algorithm !== 'nelder-mead'
  ) {
    throw new RangeError(
      `searchScalars: fit.algorithm must be 'lm', 'bfgs', or 'nelder-mead', got ${String(fit.algorithm)}`
    );
  }
  if (fit.initial !== undefined) {
    if (fit.initial.length !== parameterCount) {
      throw new RangeError(
        `searchScalars: fit.initial length must equal the parameter count (${parameterCount}), got ${fit.initial.length}`
      );
    }
    for (let i = 0; i < parameterCount; i += 1) {
      if (!Number.isFinite(Number(fit.initial[i]))) {
        throw new RangeError(`searchScalars: fit.initial[${i}] must be finite`);
      }
    }
  }
  if (fit.bounds !== undefined) {
    if (fit.bounds.length !== parameterCount) {
      throw new RangeError(
        `searchScalars: fit.bounds length must equal the parameter count (${parameterCount}), got ${fit.bounds.length}`
      );
    }
    for (let i = 0; i < parameterCount; i += 1) {
      const entry = fit.bounds[i];
      if (!Array.isArray(entry) || entry.length !== 2) {
        throw new RangeError(
          `searchScalars: fit.bounds[${i}] must be a [lo, hi] pair, got ${String(entry)}`
        );
      }
      const lo = entry[0] as number;
      const hi = entry[1] as number;
      const loOk = Number.isFinite(lo) || lo === Number.NEGATIVE_INFINITY;
      const hiOk = Number.isFinite(hi) || hi === Number.POSITIVE_INFINITY;
      if (!loOk || !hiOk) {
        throw new RangeError(
          `searchScalars: fit.bounds[${i}] endpoints must be finite or ±Infinity`
        );
      }
      if (lo > hi) {
        throw new RangeError(
          `searchScalars: fit.bounds[${i}] lower bound must not exceed the upper`
        );
      }
    }
  }
}

function assertDataPlainObject(value: unknown, message: string): void {
  if (!isDataPlainObject(value)) {
    throw new RangeError(message);
  }
}

interface NormalizedEarlyStop {
  readonly loss: number | undefined;
  readonly generations: number;
  readonly when: ((loss: number, complexity: number) => boolean) | undefined;
}

const EARLY_STOP_KEYS: readonly string[] = ['loss', 'generations', 'when'];

function normalizeEarlyStop(raw: ScalarEarlyStopOptions): NormalizedEarlyStop {
  assertDataPlainObject(raw, `searchScalars: earlyStop must be a plain object, got ${String(raw)}`);
  _onlyKeys('searchScalars: earlyStop', raw, EARLY_STOP_KEYS, RangeError);
  const { loss, generations, when } = raw;
  if (loss !== undefined) {
    if (typeof loss !== 'number') {
      throw new TypeError(
        `searchScalars: earlyStop.loss must be a finite number, got ${typeof loss}`
      );
    }
    if (!Number.isFinite(loss)) {
      throw new RangeError(
        `searchScalars: earlyStop.loss must be a finite number, got ${String(loss)}`
      );
    }
  }
  if (when !== undefined && typeof when !== 'function') {
    throw new TypeError(`searchScalars: earlyStop.when must be a function, got ${typeof when}`);
  }
  if (loss === undefined && when === undefined) {
    throw new RangeError('searchScalars: earlyStop requires at least one of loss or when');
  }
  if (generations !== undefined) {
    if (typeof generations !== 'number') {
      throw new TypeError(
        `searchScalars: earlyStop.generations must be an integer >= 1, got ${typeof generations}`
      );
    }
    positiveInteger('earlyStop.generations', generations);
  }
  return Object.freeze({
    loss,
    generations: generations ?? 1,
    when,
  });
}

interface NormalizedWarmupMaxSize {
  readonly generations: number;
  readonly startSize: number;
  readonly targetMaxSize: number;
}

const WARMUP_MAX_SIZE_KEYS: readonly string[] = ['generations', 'startSize'];

function normalizeWarmupMaxSize(
  raw: ScalarWarmupMaxSizeOptions,
  grammarMaxSize: number
): NormalizedWarmupMaxSize {
  assertDataPlainObject(
    raw,
    `searchScalars: warmupMaxSize must be a plain object, got ${String(raw)}`
  );
  _onlyKeys('searchScalars: warmupMaxSize', raw, WARMUP_MAX_SIZE_KEYS, RangeError);
  const { generations, startSize } = raw;
  if (typeof generations !== 'number') {
    throw new TypeError(
      `searchScalars: warmupMaxSize.generations must be an integer >= 1, got ${typeof generations}`
    );
  }
  positiveInteger('warmupMaxSize.generations', generations);
  if (!Number.isFinite(grammarMaxSize) || grammarMaxSize < 1) {
    throw new RangeError(
      `searchScalars: warmupMaxSize requires a finite grammar.maxSize >= 1, got ${grammarMaxSize}`
    );
  }
  const targetMaxSize = Math.floor(grammarMaxSize);
  if (startSize !== undefined) {
    if (typeof startSize !== 'number') {
      throw new TypeError(
        `searchScalars: warmupMaxSize.startSize must be an integer in [1, ${targetMaxSize}], got ${typeof startSize}`
      );
    }
    if (!Number.isInteger(startSize) || startSize < 1 || startSize > targetMaxSize) {
      throw new RangeError(
        `searchScalars: warmupMaxSize.startSize must be an integer in [1, ${targetMaxSize}], got ${startSize}`
      );
    }
  }
  return Object.freeze({
    generations,
    startSize: startSize ?? Math.min(DEFAULT_WARMUP_START_SIZE, targetMaxSize),
    targetMaxSize,
  });
}

function effectiveMaxSizeForGeneration(
  generation: number,
  warmup: NormalizedWarmupMaxSize | undefined
): number | undefined {
  if (warmup === undefined) {
    return undefined;
  }
  if (generation >= warmup.generations || warmup.startSize >= warmup.targetMaxSize) {
    return warmup.targetMaxSize;
  }
  const fraction = Math.max(0, generation) / warmup.generations;
  return Math.floor(warmup.startSize + (warmup.targetMaxSize - warmup.startSize) * fraction);
}

type ComputeComplexity = (node: ScalarNode) => number;

function makeComplexityComputer(
  weights: ScalarComplexityWeights,
  complexityOf: ((node: ScalarNode) => number) | undefined
): ComputeComplexity {
  if (complexityOf === undefined) {
    return (node) => scalarComplexity(node, weights);
  }
  return (node) => {
    const value = complexityOf(node);
    if (typeof value !== 'number') {
      throw new TypeError(`searchScalars: complexityOf must return a number, got ${typeof value}`);
    }
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(
        `searchScalars: complexityOf must return a finite number >= 0, got ${value}`
      );
    }
    return Object.is(value, -0) ? 0 : value;
  };
}

/** Each operator must exist with the arity of its grammar field. */
function assertGrammarOperators(grammar: ScalarGrammar, parallel: boolean): void {
  const fields: readonly [string, readonly string[], (arity: number) => boolean][] = [
    ['unary', grammar.unary, (arity) => arity === 1],
    ['binary', grammar.binary, (arity) => arity === 2],
    ['nary', grammar.nary ?? [], (arity) => arity >= 3],
  ];
  for (const [field, names, fits] of fields) {
    for (const name of names) {
      const arity = getScalarOperator(name)?.arity;
      if (arity === undefined) {
        throw new RangeError(`searchScalars: grammar.${field} has unknown operator '${name}'`);
      }
      if (!fits(arity)) {
        throw new RangeError(
          `searchScalars: grammar.${field} has '${name}', an operator with ${arity} argument${arity === 1 ? '' : 's'}`
        );
      }
      if (parallel && isCustomScalarOperator(name)) {
        throw new RangeError(
          `searchScalars: custom operator '${name}' runs on the caller thread only; omit 'parallel'`
        );
      }
    }
  }
}

function assertSearchInputs(
  problem: ScalarSearchProblem,
  options: ScalarSearchOptions,
  populationSize: number,
  tournamentSize: number,
  tournamentP: number,
  optimizeProbability: number,
  crossoverProbability: number
): void {
  const rows = problem.observed.length;
  if (rows === 0) {
    throw new RangeError('searchScalars: observed must have at least one row');
  }
  if (problem.columns.length !== problem.variables.length) {
    throw new RangeError(
      `searchScalars: ${problem.variables.length} variables but ${problem.columns.length} columns`
    );
  }
  for (const column of problem.columns) {
    if (column.length !== rows) {
      throw new RangeError(
        `searchScalars: a column has ${column.length} rows, observed has ${rows}`
      );
    }
  }
  for (let i = 0; i < rows; i += 1) {
    if (!Number.isFinite(problem.observed[i])) {
      throw new RangeError(`searchScalars: observed[${i}] is not finite`);
    }
  }
  positiveInteger('populationSize', populationSize);
  positiveInteger('tournamentSize', tournamentSize);
  if (!(tournamentP > 0 && tournamentP <= 1)) {
    throw new RangeError(`searchScalars: tournamentP must be in (0, 1], got ${tournamentP}`);
  }
  probability('optimizeProbability', optimizeProbability);
  probability('crossoverProbability', crossoverProbability);
  positiveInteger('populations', options.populations ?? 1);
  if (options.cyclesPerGeneration !== undefined) {
    if (typeof options.cyclesPerGeneration !== 'number') {
      throw new TypeError(
        `searchScalars: cyclesPerGeneration must be an integer >= 1, got ${typeof options.cyclesPerGeneration}`
      );
    }
    positiveInteger('cyclesPerGeneration', options.cyclesPerGeneration);
  }
  probability('fractionReplaced', options.fractionReplaced ?? DEFAULT_FRACTION_REPLACED);
  nonNegativeFinite(
    'initialTemperature',
    options.initialTemperature ?? DEFAULT_INITIAL_TEMPERATURE
  );
  if (options.parsimony !== undefined) {
    if (typeof options.parsimony !== 'number') {
      throw new TypeError(
        `searchScalars: parsimony must be a finite number >= 0, got ${typeof options.parsimony}`
      );
    }
    nonNegativeFinite('parsimony', options.parsimony);
  }
  nonNegativeFinite(
    'adaptiveParsimonyScaling',
    options.adaptiveParsimonyScaling ?? DEFAULT_PARSIMONY_SCALING
  );
  assertGrammarOperators(options.grammar, options.parallel !== undefined);
  if (options.complexityOf !== undefined) {
    if (typeof options.complexityOf !== 'function') {
      throw new TypeError(
        `searchScalars: complexityOf must be a function, got ${typeof options.complexityOf}`
      );
    }
    if (options.complexityWeights !== undefined) {
      throw new RangeError(
        'searchScalars: complexityOf and complexityWeights are mutually exclusive'
      );
    }
  }
  if (options.maxEvaluations === undefined && options.iterations === undefined) {
    throw new RangeError('searchScalars: one of maxEvaluations or iterations is required');
  }
  if (options.maxEvaluations !== undefined) {
    if (typeof options.maxEvaluations !== 'number') {
      throw new TypeError(
        `searchScalars: maxEvaluations must be a number >= 0, got ${typeof options.maxEvaluations}`
      );
    }
    if (Number.isNaN(options.maxEvaluations) || options.maxEvaluations < 0) {
      throw new RangeError(
        `searchScalars: maxEvaluations must be a number >= 0, got ${options.maxEvaluations}`
      );
    }
  }
  if (options.iterations !== undefined) {
    if (typeof options.iterations !== 'number') {
      throw new TypeError(
        `searchScalars: iterations must be an integer >= 1, got ${typeof options.iterations}`
      );
    }
    positiveInteger('iterations', options.iterations);
  }
  if (
    options.maxCandidates !== undefined &&
    (Number.isNaN(options.maxCandidates) || options.maxCandidates < 0)
  ) {
    throw new RangeError(
      `searchScalars: maxCandidates must be a number >= 0, got ${options.maxCandidates}`
    );
  }
  if (
    options.huberDelta !== undefined &&
    !(Number.isFinite(options.huberDelta) && options.huberDelta > 0)
  ) {
    throw new RangeError(
      `searchScalars: huberDelta must be a finite number > 0, got ${String(options.huberDelta)}`
    );
  }
  if (
    options.lossReduction !== undefined &&
    options.lossReduction !== 'sum' &&
    options.lossReduction !== 'mean'
  ) {
    throw new RangeError(
      `searchScalars: lossReduction must be 'sum' or 'mean', got ${String(options.lossReduction)}`
    );
  }
  if (
    options.lossScale !== undefined &&
    options.lossScale !== 'log' &&
    options.lossScale !== 'linear'
  ) {
    throw new RangeError(
      `searchScalars: lossScale must be 'log' or 'linear', got ${String(options.lossScale)}`
    );
  }
  if (options.lossFunction !== undefined && typeof options.lossFunction !== 'function') {
    throw new TypeError(
      `searchScalars: lossFunction must be a function, got ${typeof options.lossFunction}`
    );
  }
  if (
    options.lossFunctionExpression !== undefined &&
    typeof options.lossFunctionExpression !== 'function'
  ) {
    throw new TypeError(
      `searchScalars: lossFunctionExpression must be a function, got ${typeof options.lossFunctionExpression}`
    );
  }
  if (options.lossFunction !== undefined && options.lossFunctionExpression !== undefined) {
    throw new RangeError(
      'searchScalars: lossFunction and lossFunctionExpression are mutually exclusive'
    );
  }
  const hasFullObjective =
    options.lossFunction !== undefined || options.lossFunctionExpression !== undefined;
  if (hasFullObjective && options.loss !== undefined) {
    throw new RangeError(
      'searchScalars: loss cannot be combined with lossFunction or lossFunctionExpression'
    );
  }
  if (!hasFullObjective) {
    const lossOpt = options.loss ?? 'l2';
    if (typeof lossOpt !== 'function') {
      const resolved = resolveBuiltInLoss(
        lossOpt,
        options.huberDelta ?? HUBER_DELTA,
        'searchScalars'
      );
      if (resolved.kind === 'margin') {
        assertMarginTargets(problem.observed, resolved.name, 'searchScalars');
      }
    }
  }
  if (options.parallel !== undefined) assertParallelOptions(options.parallel);
  if (options.parallel !== undefined && (typeof options.loss === 'function' || hasFullObjective)) {
    throw new RangeError(
      'searchScalars: parallel is not supported with custom function losses, lossFunction, or lossFunctionExpression (JS closures cannot cross worker threads)'
    );
  }
  if (options.rowWeights !== undefined) {
    if (!(options.rowWeights instanceof Float64Array)) {
      throw new RangeError('searchScalars: rowWeights must be a Float64Array');
    }
    if (options.rowWeights.length !== rows) {
      throw new RangeError(
        `searchScalars: rowWeights length must equal observed.length (${rows}), got ${options.rowWeights.length}`
      );
    }
    for (let i = 0; i < rows; i += 1) {
      const w = options.rowWeights[i]!;
      if (!Number.isFinite(w) || w < 0) {
        throw new RangeError(`searchScalars: rowWeights[${i}] must be finite and >= 0, got ${w}`);
      }
    }
  }
  if (
    options.invalidRows !== undefined &&
    options.invalidRows !== 'reject' &&
    options.invalidRows !== 'penalize'
  ) {
    throw new RangeError(
      `searchScalars: invalidRows must be 'reject' or 'penalize', got ${String(options.invalidRows)}`
    );
  }
  if (
    options.simplify !== undefined &&
    options.simplify !== 'off' &&
    options.simplify !== 'constants' &&
    options.simplify !== 'algebraic'
  ) {
    throw new RangeError(
      `searchScalars: simplify must be 'off', 'constants', or 'algebraic', got ${String(options.simplify)}`
    );
  }
  if (options.dimensions !== undefined && !isDataPlainObject(options.dimensions)) {
    throw new RangeError(
      `searchScalars: dimensions must be a plain object, got ${String(options.dimensions)}`
    );
  }
  if (
    options.maxWallClockMs !== undefined &&
    !(Number.isFinite(options.maxWallClockMs) && options.maxWallClockMs > 0)
  ) {
    throw new RangeError(
      `searchScalars: maxWallClockMs must be a finite number > 0, got ${String(options.maxWallClockMs)}`
    );
  }
  if (options.bestLossFactor !== undefined && !Number.isFinite(options.bestLossFactor)) {
    throw new RangeError(
      `searchScalars: bestLossFactor must be a finite number, got ${String(options.bestLossFactor)}`
    );
  }
}

function defaultParameters(n: number): Float64Array {
  return new Float64Array(n).fill(1);
}

/** Order for losses: smaller first, `Infinity` last. Losses are never `NaN` here. */
function compareLoss(a: number, b: number): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

interface RankLoss {
  readonly rawLoss: ScalarLossOption;
  readonly resolved: ResolvedBuiltInLoss | null;
  readonly customElementwise: ElementwiseScalarLossFn | null;
  readonly lossFunction: ScalarLossFunction | null;
  readonly lossFunctionExpression: ScalarLossFunctionExpression | null;
  readonly huberDelta: number;
  readonly reduction: ScalarLossReduction;
  readonly weights: Float64Array | undefined;
  readonly invalidRows: 'reject' | 'penalize';
  readonly computeComplexity: ComputeComplexity;
  /** How trees are compiled for scoring. */
  readonly compile: Pick<CompileScalarOptions, 'precision' | 'shareSubexpressions'>;
}

interface Scored {
  readonly loss: number;
  readonly validRows: number;
}

/**
 * The `'penalize'` ranker: {@link INVALID_ROW_PENALTY} times each invalid row with
 * positive weight, plus the chosen loss on the valid rows. Zero-weight rows are
 * omitted entirely. With no valid row the total is the penalty times that invalid
 * count (not `observed.length` when some weights are zero). The penalty is absolute.
 * A non-finite total is `+Infinity`, like any other unusable rank.
 */
function penalizedBatchLoss(
  batch: ScalarBatchResult,
  observed: Float64Array,
  rank: RankLoss
): number {
  let invalid = 0;
  const terms: number[] = [];
  const activeWeights: number[] = [];
  for (let i = 0; i < observed.length; i += 1) {
    const w = rank.weights === undefined ? 1 : rank.weights[i]!;
    if (w === 0) {
      continue;
    }
    if (batch.valid[i] === 0) {
      invalid += 1;
      continue;
    }
    if (rank.customElementwise !== null) {
      const t = rank.customElementwise(batch.values[i]!, observed[i]!, w);
      if (typeof t !== 'number') {
        throw new TypeError(`searchScalars: custom loss must return a number, got ${typeof t}`);
      }
      if (!Number.isFinite(t)) {
        return Number.POSITIVE_INFINITY;
      }
      terms.push(t);
    } else if (rank.resolved !== null) {
      terms.push(w * evalResolvedLossUnweighted(rank.resolved, batch.values[i]!, observed[i]!));
    }
    if (rank.reduction === 'mean') {
      activeWeights.push(w);
    }
  }
  if (terms.length === 0 && invalid === 0) {
    return Number.POSITIVE_INFINITY;
  }
  const validLoss =
    terms.length === 0
      ? 0
      : rank.reduction === 'mean'
        ? pairwiseSum(terms) / pairwiseSum(activeWeights)
        : pairwiseSum(terms);
  const total = INVALID_ROW_PENALTY * invalid + validLoss;
  return Number.isFinite(total) ? total : Number.POSITIVE_INFINITY;
}

function scoreBatch(batch: ScalarBatchResult, observed: Float64Array, rank: RankLoss): Scored {
  let validRows = 0;
  for (let i = 0; i < batch.valid.length; i += 1) {
    const w = rank.weights === undefined ? 1 : rank.weights[i]!;
    if (w > 0 && batch.valid[i] !== 0) {
      validRows += 1;
    }
  }
  return {
    loss:
      rank.invalidRows === 'penalize'
        ? penalizedBatchLoss(batch, observed, rank)
        : rankResolvedBatchLoss(
            rank.resolved,
            rank.customElementwise,
            batch.values,
            batch.valid,
            observed,
            rank.weights,
            rank.reduction
          ),
    validRows,
  };
}

function scoreFullObjective(
  node: ScalarNode,
  problem: ScalarSearchProblem,
  names: readonly string[],
  parameters: Float64Array,
  rank: RankLoss
): Scored {
  const paramCopy = Float64Array.from(parameters);
  let compiledSelf: ReturnType<typeof compileScalar> | null = null;
  const evalSelf = (
    cols: readonly Float64Array[] = problem.columns,
    params: ArrayLike<number> = paramCopy
  ): ScalarBatchResult => {
    compiledSelf ??= compileScalar(node, {
      variables: problem.variables,
      parameters: names,
      ...rank.compile,
    });
    return compiledSelf.evaluate(cols, params);
  };
  const dataset: ScalarObjectiveDataset = {
    variables: problem.variables,
    columns: problem.columns,
    observed: problem.observed,
    weights: rank.weights,
    parameterNames: names,
    parameters: paramCopy,
    evaluate(evalNode?: ScalarNode, evalParams?: ArrayLike<number>): ScalarBatchResult {
      if (evalNode === undefined || evalNode === node) {
        return evalSelf(problem.columns, evalParams ?? paramCopy);
      }
      return compileScalar(evalNode, {
        variables: problem.variables,
        parameters: names,
        ...rank.compile,
      }).evaluate(problem.columns, evalParams ?? paramCopy);
    },
  };
  let raw: number;
  if (rank.lossFunction !== null) {
    raw = rank.lossFunction(node, dataset);
    if (typeof raw !== 'number') {
      throw new TypeError(`searchScalars: lossFunction must return a number, got ${typeof raw}`);
    }
  } else {
    const expr: ScalarObjectiveExpression = {
      node,
      variables: problem.variables,
      parameterNames: names,
      parameters: paramCopy,
      complexity: rank.computeComplexity(node),
      canonicalKey: scalarCanonicalKey(node),
      evaluate: evalSelf,
    };
    raw = rank.lossFunctionExpression!(expr, dataset);
    if (typeof raw !== 'number') {
      throw new TypeError(
        `searchScalars: lossFunctionExpression must return a number, got ${typeof raw}`
      );
    }
  }
  const finite = Number.isFinite(raw);
  return {
    loss: finite ? raw : Number.POSITIVE_INFINITY,
    validRows: finite ? problem.observed.length : 0,
  };
}

function scoreOnProblem(
  node: ScalarNode,
  problem: ScalarSearchProblem,
  names: readonly string[],
  parameters: Float64Array,
  rank: RankLoss
): Scored {
  if (rank.lossFunction !== null || rank.lossFunctionExpression !== null) {
    return scoreFullObjective(node, problem, names, parameters, rank);
  }
  const compiled = compileScalar(node, {
    variables: problem.variables,
    parameters: names,
    ...rank.compile,
  });
  return scoreBatch(compiled.evaluate(problem.columns, parameters), problem.observed, rank);
}

/** Loss of the mean of the observations, at least 0.01: the scale of a selection cost. */
function baselineLoss(
  problem: ScalarSearchProblem,
  names: readonly string[],
  rank: RankLoss
): number {
  const { observed } = problem;
  const weights = rank.weights ?? new Float64Array(observed.length).fill(1);
  const mean =
    pairwiseSum(observed.map((y, i) => y * weights[i]!)) / pairwiseSum(Array.from(weights));
  const constant: ScalarNode = { kind: 'number', value: Number.isFinite(mean) ? mean : 0 };
  const { loss } = scoreOnProblem(constant, problem, names, defaultParameters(names.length), rank);
  return Number.isFinite(loss) ? Math.max(loss, 0.01) : 0.01;
}

/** Scores trees, each with the parameters it inherited; the i-th result is for the i-th tree. */
type ScoreTrees = (
  nodes: readonly ScalarNode[],
  inherited: readonly Float64Array[]
) => Promise<Scored[]>;

/**
 * The opt-in dimension filter for one tree: `true` lets the numeric score stand,
 * `false` scores the tree `Infinity` before any numeric result is read.
 */
function dimensionAccepts(
  node: ScalarNode,
  filter: NormalizedDimensionFilter,
  parameters: readonly string[]
): boolean {
  if (parameters.length > 0) {
    const result = solveParameterDimensions(node, filter.symbols, filter.target, parameters);
    if ('solved' in result) {
      return true;
    }
    if ('underdetermined' in result) {
      return filter.onUnderdetermined !== 'reject';
    }
    return false;
  }
  const inferred = inferScalarDimension(node, filter.symbols);
  if (!inferred.ok) {
    return false;
  }
  if (filter.equal !== undefined) {
    try {
      return filter.equal(inferred.dimension, filter.target) === true;
    } catch {
      return false;
    }
  }
  return rationalDimensionsEqual(inferred.dimension, filter.target);
}

function scoreOnCallerThread(
  problem: ScalarSearchProblem,
  names: readonly string[],
  rank: RankLoss
): ScoreTrees {
  return async (nodes, inherited) =>
    nodes.map((node, i) => scoreOnProblem(node, problem, names, inherited[i]!, rank));
}

function scoreOnWorkers(
  problem: ScalarSearchProblem,
  names: readonly string[],
  parallel: ScalarPopulationParallelOptions,
  rank: RankLoss
): ScoreTrees {
  return async (nodes, inherited) => {
    const results = await evaluateScalarPopulation({
      variables: problem.variables,
      parameters: names,
      columns: problem.columns,
      ...rank.compile,
      items: nodes.map((node, index) => ({ index, node, params: inherited[index]! })),
      parallel,
    });
    return results.map((result) => scoreBatch(result.batch, problem.observed, rank));
  };
}

function individual(
  node: ScalarNode,
  loss: number,
  parameters: Float64Array,
  computeComplexity: ComputeComplexity
): EvaluatedIndividual {
  return {
    node,
    key: scalarCanonicalKey(node),
    loss,
    complexity: computeComplexity(node),
    parameters,
  };
}

/**
 * The scorer for a search: the caller thread without `parallel`, workers with it. The
 * default pool is made through `startPool` the first time workers are needed, so a search
 * over fewer rows than the dispatch threshold never starts a thread.
 */
function scoreTrees(
  problem: ScalarSearchProblem,
  names: readonly string[],
  parallel: ScalarPopulationParallelOptions | undefined,
  startPool: () => WorkerPool,
  rank: RankLoss
): ScoreTrees {
  if (parallel === undefined) {
    return scoreOnCallerThread(problem, names, rank);
  }
  return scoreOnWorkers(
    problem,
    names,
    {
      timeoutMs: resolveParallelTimeout(parallel.timeoutMs),
      procs: parallel.procs,
      pool: parallel.pool ?? {
        execute: <T, R>(data: T, transferables?: Transferable[], timeoutMs?: number) =>
          startPool().execute<T, R>(data, transferables, timeoutMs),
      },
    },
    rank
  );
}

/**
 * Runs fits on workers, or `undefined` when `parallel.refits` is off or the data have
 * fewer rows than the dispatch threshold. No more fits are sent than there are workers,
 * so the timeout of a fit does not count time in the queue.
 */
function fitsOnWorkers(
  parallel: ScalarPopulationParallelOptions | undefined,
  rows: number,
  startPool: () => WorkerPool
): FitOnWorker | undefined {
  if (parallel?.refits !== true || rows < SCALAR_PARALLEL_MIN_ROWS) return undefined;
  const timeoutMs = resolveParallelTimeout(parallel.timeoutMs);
  let free = parallel.procs ?? scalarParallelWorkerCount();
  const waiting: (() => void)[] = [];
  return async (task) => {
    if (free > 0) free -= 1;
    else await new Promise<void>((resolve) => waiting.push(resolve));
    try {
      const pool = parallel.pool ?? startPool();
      return await pool.execute<ScalarRefitTask, FitScalarResult | undefined>(
        refitMessage(task),
        undefined,
        timeoutMs
      );
    } finally {
      const next = waiting.shift();
      if (next === undefined) free += 1;
      else next();
    }
  };
}

function hasNumericLeaf(node: ScalarNode): boolean {
  if (node.kind === 'number') {
    return true;
  }
  if (node.kind === 'symbol') {
    return false;
  }
  if (node.kind === 'call') {
    return hasNumericLeaf(node.arg);
  }
  for (const child of node.args) {
    if (hasNumericLeaf(child)) {
      return true;
    }
  }
  return false;
}

interface LiftedLeafConstants {
  readonly liftedNode: ScalarNode;
  readonly liftedNames: readonly string[];
  readonly liftedInitial: readonly number[];
  /** Indices into `liftedNames` that appear inside the exponent subtree of a `^` node. */
  readonly exponentIndices: readonly number[];
}

/**
 * Lifts every numeric literal leaf (`number` node) of `node` into an independent
 * temporary symbol (`__c0`, `__c1`, ...) disjoint from `reserved`, recording
 * each leaf's initial numeric value and whether it sits in a power exponent.
 */
function liftNumericLeaves(node: ScalarNode, reserved: ReadonlySet<string>): LiftedLeafConstants {
  const liftedNames: string[] = [];
  const liftedInitial: number[] = [];
  const exponentIndices: number[] = [];
  let nextIdx = 0;

  function freshName(): string {
    let candidate = `__c${nextIdx}`;
    nextIdx += 1;
    while (reserved.has(candidate)) {
      candidate = `__c${nextIdx}`;
      nextIdx += 1;
    }
    return candidate;
  }

  function walk(n: ScalarNode, inExponent: boolean): ScalarNode {
    if (n.kind === 'number') {
      if (!Number.isFinite(n.value)) {
        return n;
      }
      const name = freshName();
      const idx = liftedNames.length;
      liftedNames.push(name);
      liftedInitial.push(n.value);
      if (inExponent) {
        exponentIndices.push(idx);
      }
      return { kind: 'symbol', name };
    }
    if (n.kind === 'symbol') {
      return n;
    }
    if (n.kind === 'call') {
      const arg = walk(n.arg, inExponent);
      return arg === n.arg ? n : { kind: 'call', fn: n.fn, arg };
    }
    const isPow = getScalarBinaryOperator(n.op)?.dimension.kind === 'power';
    const newArgs = n.args.map((child, i) => walk(child, inExponent || (isPow && i === 1)));
    const same = newArgs.every((child, i) => child === n.args[i]);
    return same ? n : { kind: 'op', op: n.op, args: newArgs };
  }

  const liftedNode = walk(node, false);
  return { liftedNode, liftedNames, liftedInitial, exponentIndices };
}

/**
 * Replaces temporary lifted-constant symbols in `node` with numeric literal
 * leaves holding their fitted values. Named parameters and variables are left
 * untouched.
 */
function substituteLiftedLeaves(
  node: ScalarNode,
  valuesByName: ReadonlyMap<string, number>
): ScalarNode {
  return mapScalar(node, (n) => {
    if (n.kind !== 'symbol') {
      return n;
    }
    const value = valuesByName.get(n.name);
    if (value === undefined) {
      return n;
    }
    return { kind: 'number', value: Object.is(value, -0) ? 0 : value };
  });
}

/**
 * Identifies lifted exponent leaves whose partial derivative is non-finite on
 * at least one primal-valid row at `start` (for example `x^2` when some rows
 * have `x <= 0`). Holding those leaves fixed lets the remaining constants in
 * the same tree optimize instead of poisoning the Jacobian with `NaN`.
 */
function findNonDifferentiableExponentIndices(
  liftedNode: ScalarNode,
  problem: ScalarSearchProblem,
  allParamNames: readonly string[],
  start: Float64Array,
  namedCount: number,
  exponentIndices: readonly number[],
  weights: Float64Array | undefined
): number[] {
  if (derivativeBarriers(liftedNode, allParamNames).gradientless !== undefined) {
    // The refit of this tree is derivative-free, so a missing partial is no obstacle.
    return [];
  }
  const compiled = compileScalarGradient(liftedNode, {
    variables: problem.variables,
    parameters: allParamNames,
  });
  const batch = compiled.evaluate(problem.columns, start);
  const p = allParamNames.length;
  const n = problem.observed.length;
  const bad: number[] = [];
  for (const liftedIdx of exponentIndices) {
    const pi = namedCount + liftedIdx;
    for (let row = 0; row < n; row += 1) {
      if (batch.valid[row] !== 1 || !Number.isFinite(batch.values[row]!)) {
        continue;
      }
      if (!Number.isFinite(problem.observed[row]!)) {
        continue;
      }
      if (weights !== undefined && weights[row]! === 0) {
        continue;
      }
      if (!Number.isFinite(batch.grad[row * p + pi]!)) {
        bad.push(pi);
        break;
      }
    }
  }
  return bad;
}

function buildCombinedBounds(
  namedBounds: readonly (readonly [number, number])[] | undefined,
  namedCount: number,
  allStart: Float64Array,
  fixedIndices: readonly number[]
): (readonly [number, number])[] | undefined {
  if (namedBounds === undefined && fixedIndices.length === 0) {
    return undefined;
  }
  const total = allStart.length;
  const out: (readonly [number, number])[] = new Array(total);
  for (let i = 0; i < total; i += 1) {
    out[i] =
      i < namedCount && namedBounds !== undefined
        ? namedBounds[i]!
        : [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
  }
  for (const idx of fixedIndices) {
    const v = allStart[idx]!;
    out[idx] = [v, v];
  }
  return out;
}

/** Everything one evaluation needs besides the trees and the random stream. */
interface EvaluationEnv {
  readonly score: ScoreTrees;
  readonly problem: ScalarSearchProblem;
  readonly names: readonly string[];
  readonly optimizeProbability: number;
  readonly rank: RankLoss;
  readonly fit: ScalarFitOptions;
  readonly computeComplexity: ComputeComplexity;
  readonly dimensions: NormalizedDimensionFilter | undefined;
  readonly admit: ((node: ScalarNode) => boolean) | undefined;
  /** How an evolved node becomes the tree that is scored. */
  readonly genotype: ScalarGenotype;
  /** Runs one fit on a worker; absent when refits stay on the caller thread. */
  readonly fitOnWorker?: FitOnWorker;
}

type FitOnWorker = (task: ScalarRefitTask) => Promise<FitScalarResult | undefined>;

/** A tree with its parameters and loss before or after a refit. */
interface TreeFit {
  readonly node: ScalarNode;
  readonly parameters: Float64Array;
  /** Includes `dimPenalty`. */
  readonly loss: number;
  readonly dimPenalty: number;
}

/** What the search reads from a fit. */
type FitOutcome = Pick<FitScalarResult, 'parameters' | 'loss' | 'evaluations'>;

/** Yields a fit that can run anywhere, gets its result, and returns the better tree. */
type RefitSteps = Generator<ScalarRefitTask, TreeFit, FitScalarResult | undefined>;

/**
 * Refits the constants of one tree, starting from its own values, and returns the
 * better of the two versions. Draws from a fork of `rng` only.
 */
function* refitSteps(start: TreeFit, rng: SeededRng, env: EvaluationEnv): RefitSteps {
  const { problem, names, rank, fit, dimensions, admit, genotype } = env;
  const fitAllConstants = fit.constants === 'all';
  const softPenalty = dimensions?.penalty;
  let { node, parameters, loss, dimPenalty } = start;

  const runFitSafe = function* (
    fittedGenotype: ScalarNode,
    paramList: readonly string[],
    startVec: Float64Array,
    fitRng: SeededRng,
    bounds: readonly (readonly [number, number])[] | undefined,
    maxEvaluations: number | undefined
  ): Generator<ScalarRefitTask, FitOutcome | undefined, FitScalarResult | undefined> {
    const targetNode = genotype.expand(fittedGenotype);
    const barriers = derivativeBarriers(targetNode, paramList);
    if (rank.lossFunction !== null || rank.lossFunctionExpression !== null) {
      // BFGS differentiates this objective numerically: it needs no operator
      // gradient, but it cannot move a parameter under a step.
      const objAlgo = fit.algorithm ?? (barriers.step === undefined ? 'bfgs' : 'nelder-mead');
      return fitScalarObjective(
        (params) => scoreOnProblem(targetNode, problem, paramList, params, rank).loss,
        {
          initial: startVec,
          bounds,
          algorithm: objAlgo === 'nelder-mead' ? 'nelder-mead' : 'bfgs',
          restarts: fit.restarts ?? 2,
          maxIterations: fit.maxIterations ?? 8,
          maxEvaluations,
          rng: fitRng,
        }
      );
    }
    return yield {
      node: targetNode,
      columns: problem.columns,
      observed: problem.observed,
      variables: problem.variables,
      options: {
        parameters: paramList,
        initial: startVec,
        restarts: fit.restarts ?? 2,
        maxIterations: fit.maxIterations ?? 8,
        maxEvaluations,
        loss: rank.rawLoss,
        huberDelta: rank.huberDelta,
        lossReduction: rank.reduction,
        weights: rank.weights,
        bounds,
        autodiff: fit.autodiff,
        // One tree with an operator that has no gradient must not end the run.
        algorithm: barriers.gradientless === undefined ? fit.algorithm : 'nelder-mead',
      },
      rng: fitRng.getState(),
    };
  };

  const rawStart =
    fit.initial !== undefined ? Float64Array.from(fit.initial) : new Float64Array(parameters);
  const fitStart =
    fit.bounds !== undefined ? clampParametersToBounds(rawStart, fit.bounds) : rawStart;

  if (!fitAllConstants || !hasNumericLeaf(node)) {
    const fitResult = yield* runFitSafe(
      node,
      names,
      fitStart,
      rng.fork('fit'),
      fit.bounds,
      fit.maxEvaluations
    );
    if (fitResult !== undefined) {
      const fitted = scoreOnProblem(
        genotype.expand(node),
        problem,
        names,
        fitResult.parameters,
        rank
      );
      const fittedLoss =
        dimPenalty > 0 && Number.isFinite(fitted.loss) ? fitted.loss + dimPenalty : fitted.loss;
      if (fittedLoss < loss) {
        loss = fittedLoss;
        parameters = fitResult.parameters;
      }
    }
  } else {
    const reserved = new Set<string>([...problem.variables, ...names, ...scalarSymbols(node)]);
    const { liftedNode, liftedNames, liftedInitial, exponentIndices } = liftNumericLeaves(
      node,
      reserved
    );
    if (liftedNames.length === 0) {
      if (names.length > 0) {
        const fitResult = yield* runFitSafe(
          node,
          names,
          fitStart,
          rng.fork('fit'),
          fit.bounds,
          fit.maxEvaluations
        );
        if (fitResult !== undefined) {
          const fitted = scoreOnProblem(
            genotype.expand(node),
            problem,
            names,
            fitResult.parameters,
            rank
          );
          const fittedLoss =
            dimPenalty > 0 && Number.isFinite(fitted.loss) ? fitted.loss + dimPenalty : fitted.loss;
          if (fittedLoss < loss) {
            loss = fittedLoss;
            parameters = fitResult.parameters;
          }
        }
      }
    } else {
      const allParamNames = names.length === 0 ? liftedNames : [...names, ...liftedNames];
      const allStart = new Float64Array(allParamNames.length);
      allStart.set(fitStart, 0);
      for (let k = 0; k < liftedInitial.length; k += 1) {
        allStart[names.length + k] = liftedInitial[k]!;
      }
      const badExpIndices =
        exponentIndices.length > 0
          ? findNonDifferentiableExponentIndices(
              genotype.expand(liftedNode),
              problem,
              allParamNames,
              allStart,
              names.length,
              exponentIndices,
              rank.weights
            )
          : [];
      const fitRng = rng.fork('fit');
      const evalLiftedResult = (res: FitOutcome | undefined) => {
        if (res === undefined) {
          return null;
        }
        const valuesByName = new Map<string, number>();
        for (let k = 0; k < liftedNames.length; k += 1) {
          const v = res.parameters[names.length + k]!;
          if (!Number.isFinite(v)) {
            return null;
          }
          valuesByName.set(liftedNames[k]!, v);
        }
        const candidateNode = substituteLiftedLeaves(liftedNode, valuesByName);
        const candidateTree = genotype.expand(candidateNode);
        if (admit !== undefined && !admit(candidateTree)) {
          return null;
        }
        const candDimOk =
          dimensions === undefined || dimensionAccepts(candidateTree, dimensions, names);
        if (!candDimOk && softPenalty === undefined) {
          return 'dimension-rejected' as const;
        }
        const candDimPenalty = !candDimOk && softPenalty !== undefined ? softPenalty : 0;
        const candidateNamed = res.parameters.slice(0, names.length);
        const fitted = scoreOnProblem(candidateTree, problem, names, candidateNamed, rank);
        const candLoss =
          candDimPenalty > 0 && Number.isFinite(fitted.loss)
            ? fitted.loss + candDimPenalty
            : fitted.loss;
        return { candidateNode, candidateNamed, loss: candLoss, dimPenalty: candDimPenalty };
      };

      const initialBounds = buildCombinedBounds(fit.bounds, names.length, allStart, badExpIndices);
      const firstFit = yield* runFitSafe(
        liftedNode,
        allParamNames,
        allStart,
        fitRng,
        initialBounds,
        fit.maxEvaluations
      );
      let outcome = evalLiftedResult(firstFit);
      if (
        outcome === 'dimension-rejected' &&
        firstFit !== undefined &&
        exponentIndices.length > badExpIndices.length
      ) {
        const remainingEvals =
          fit.maxEvaluations === undefined ? undefined : fit.maxEvaluations - firstFit.evaluations;
        if (remainingEvals === undefined || remainingEvals >= 1) {
          const allExpIndices = exponentIndices.map((idx) => names.length + idx);
          const retryBounds = buildCombinedBounds(
            fit.bounds,
            names.length,
            allStart,
            allExpIndices
          );
          const retryFit = yield* runFitSafe(
            liftedNode,
            allParamNames,
            allStart,
            fitRng.fork('dim-retry'),
            retryBounds,
            remainingEvals
          );
          outcome = evalLiftedResult(retryFit);
        }
      }
      if (outcome !== null && outcome !== 'dimension-rejected' && outcome.loss < loss) {
        loss = outcome.loss;
        node = outcome.candidateNode;
        parameters = outcome.candidateNamed;
        dimPenalty = outcome.dimPenalty;
      }
    }
  }
  return { node, parameters, loss, dimPenalty };
}

/** {@link refitSteps} on the caller thread. */
function refitTree(start: TreeFit, rng: SeededRng, env: EvaluationEnv): TreeFit {
  const steps = refitSteps(start, rng, env);
  let step = steps.next();
  while (step.done !== true) step = steps.next(runRefitTask(step.value));
  return step.value;
}

/** {@link refitSteps} with every fit on a worker. */
async function refitTreeOnWorkers(
  start: TreeFit,
  rng: SeededRng,
  env: EvaluationEnv,
  fitOnWorker: FitOnWorker
): Promise<TreeFit> {
  const steps = refitSteps(start, rng, env);
  let step = steps.next();
  while (step.done !== true) step = steps.next(await fitOnWorker(step.value));
  return step.value;
}

/** Refits an evolved tree on its own; `null` when the search fits nothing in it. */
function refitProposal(
  node: ScalarNode,
  parameters: Float64Array,
  rng: SeededRng,
  env: EvaluationEnv
): Proposal | null {
  const { names, fit, dimensions, genotype } = env;
  if (names.length === 0 && !(fit.constants === 'all' && hasNumericLeaf(node))) return null;
  const tree = genotype.expand(node);
  const dimensionOk = dimensions === undefined || dimensionAccepts(tree, dimensions, names);
  if (!dimensionOk && dimensions.penalty === undefined) return null;
  const dimPenalty = dimensionOk ? 0 : dimensions.penalty!;
  const loss = scoreOnProblem(tree, env.problem, names, parameters, env.rank).loss + dimPenalty;
  return refitTree({ node, parameters, loss, dimPenalty }, rng, env);
}

/**
 * Evaluates `nodes` (each with the parameters it inherited), then, with
 * probability `optimizeProbability`, refits the parameters of a tree. The refit starts
 * from the inherited values. The first scoring can run on workers, and with
 * `fitOnWorker` the refits do. Every draw from `rng` is made here, in input order, and a
 * refit has its own fork, so the result does not depend on where the work is done.
 */
async function evaluateNodes(
  nodes: readonly ScalarNode[],
  inherited: readonly Float64Array[],
  rng: SeededRng,
  env: EvaluationEnv,
  optimizeProbability = env.optimizeProbability
): Promise<EvaluatedIndividual[]> {
  const { score, problem, names, rank, fit, computeComplexity, dimensions, genotype } = env;
  const trees = nodes.map((node) => genotype.expand(node));
  // The dimension check runs before the score, on the tree that will be scored.
  // The batch is still scored whole; the numeric result of a rejected tree is
  // discarded in favor of `Infinity`.
  const dimensionChecks =
    dimensions === undefined
      ? undefined
      : trees.map((tree) => dimensionAccepts(tree, dimensions, names));
  const firsts = await score(trees, inherited);
  const fitAllConstants = fit.constants === 'all';
  const softPenalty = dimensions?.penalty;

  const fits = nodes.map((node, i): TreeFit | Promise<TreeFit> => {
    const first = firsts[i]!;
    let { loss } = first;
    // Hard dimension filter (no penalty): reject with `Infinity` and draw no RNG.
    // Soft penalty mode (`dimensions.penalty` set): keep the tree with `loss + penalty`.
    const dimViolated = dimensionChecks !== undefined && !dimensionChecks[i]!;
    const dimPenalty = dimViolated ? (softPenalty ?? Number.POSITIVE_INFINITY) : 0;
    if (dimPenalty > 0 && Number.isFinite(loss)) loss += dimPenalty;
    const start: TreeFit = { node, parameters: inherited[i]!, loss, dimPenalty };
    if (dimPenalty === Number.POSITIVE_INFINITY) {
      return { ...start, loss: Number.POSITIVE_INFINITY };
    }
    const hasFittable = names.length > 0 || (fitAllConstants && hasNumericLeaf(node));
    const tryRefit =
      hasFittable &&
      rng.next() < optimizeProbability &&
      (first.validRows > 0 || rank.invalidRows === 'penalize');
    if (!tryRefit) return start;
    return env.fitOnWorker === undefined
      ? refitTree(start, rng, env)
      : refitTreeOnWorkers(start, rng, env, env.fitOnWorker);
  });
  const results = env.fitOnWorker === undefined ? (fits as TreeFit[]) : await Promise.all(fits);
  return results.map(({ node, parameters, loss, dimPenalty }) => {
    if (fit.bounds === undefined || dimPenalty === Number.POSITIVE_INFINITY) {
      return individual(node, loss, parameters, computeComplexity);
    }
    const inside = clampParametersToBounds(parameters, fit.bounds);
    const clamped = scoreOnProblem(genotype.expand(node), problem, names, inside, rank).loss;
    const total = dimPenalty > 0 && Number.isFinite(clamped) ? clamped + dimPenalty : clamped;
    return individual(node, total, inside, computeComplexity);
  });
}

/**
 * @internal Exported for the unit tests, not the package barrel.
 *
 * How often each tree size occurred among the last {@link FREQUENCY_WINDOW}
 * evaluations, shared by every island.
 */
export class ComplexityFrequency {
  private readonly counts = new Map<number, number>();
  private readonly ring: number[] = [];
  private next = 0;

  record(complexity: number): void {
    if (this.ring.length < FREQUENCY_WINDOW) {
      this.ring.push(complexity);
    } else {
      const evicted = this.ring[this.next]!;
      this.counts.set(evicted, this.counts.get(evicted)! - 1);
      this.ring[this.next] = complexity;
      this.next = (this.next + 1) % FREQUENCY_WINDOW;
    }
    this.counts.set(complexity, (this.counts.get(complexity) ?? 0) + 1);
  }

  /** Share of the window with this complexity, in [0, 1]; 0 before anything is recorded. */
  share(complexity: number): number {
    return this.ring.length === 0 ? 0 : (this.counts.get(complexity) ?? 0) / this.ring.length;
  }

  /** Capture a JSON-serializable snapshot of the sliding frequency window. */
  serialize(): SerializedComplexityFrequency {
    return {
      ring: this.ring.slice(),
      next: this.next,
    };
  }

  /** Reconstruct a {@link ComplexityFrequency} from a serialized snapshot. */
  static fromSerialized(raw: unknown): ComplexityFrequency {
    if (!isDataPlainObject(raw)) {
      throw new TypeError('searchScalars: checkpoint frequency must be a plain object');
    }
    const { ring, next } = raw;
    if (!Array.isArray(ring)) {
      throw new TypeError('searchScalars: checkpoint frequency.ring must be an array');
    }
    if (ring.length > FREQUENCY_WINDOW) {
      throw new RangeError(
        `searchScalars: checkpoint frequency.ring length ${ring.length} exceeds ${FREQUENCY_WINDOW}`
      );
    }
    if (typeof next !== 'number') {
      throw new TypeError('searchScalars: checkpoint frequency.next must be an integer');
    }
    if (!Number.isInteger(next) || next < 0 || next >= FREQUENCY_WINDOW) {
      throw new RangeError(
        `searchScalars: checkpoint frequency.next must be an integer in [0, ${FREQUENCY_WINDOW}), got ${next}`
      );
    }
    const freq = new ComplexityFrequency();
    for (let i = 0; i < ring.length; i += 1) {
      const c: unknown = ring[i];
      if (typeof c !== 'number') {
        throw new TypeError(`searchScalars: checkpoint frequency.ring[${i}] must be a number`);
      }
      if (!Number.isFinite(c)) {
        throw new RangeError(`searchScalars: checkpoint frequency.ring[${i}] must be finite`);
      }
      freq.ring.push(c);
      freq.counts.set(c, (freq.counts.get(c) ?? 0) + 1);
    }
    freq.next = next;
    return freq;
  }
}

/**
 * Effective loss used for ranking under constant `parsimony`:
 * `loss + parsimony * complexity` when `parsimony > 0` and `loss` is finite,
 * or raw `loss` when `parsimony === 0` (leaves the default path bit-identical).
 */
function rankingCost(ind: EvaluatedIndividual, constantParsimony: number): number {
  if (constantParsimony === 0 || !Number.isFinite(ind.loss)) {
    return ind.loss;
  }
  return ind.loss + constantParsimony * ind.complexity;
}

/**
 * @internal Exported for the unit tests, not the package barrel.
 *
 * Ordering key of a contestant under adaptive parsimony:
 * on the `'log'` scale (default), `log(cost) + scaling * share`, where
 * `cost = loss + constantParsimony * complexity` (the logarithm of
 * `cost * exp(scaling * share)`). Working in log space keeps the order while
 * `exp(1040 * share)` would overflow to `Infinity` for a share above 0.68 and
 * turn a zero loss into `NaN`. On the `'linear'` scale, `cost + scaling * share`,
 * preserving ordering across negative, zero, and positive losses.
 */
export function parsimonyKey(
  ind: EvaluatedIndividual,
  share: number,
  scaling: number,
  constantParsimony = 0,
  lossScale: 'log' | 'linear' = 'log'
): number {
  const cost = rankingCost(ind, constantParsimony);
  if (lossScale === 'linear') {
    return cost + scaling * share;
  }
  return Math.log(Math.max(cost, Number.MIN_VALUE)) + scaling * share;
}

/**
 * Draws tournament contestants and ranks them by loss, with optional parsimony.
 * Returns the contestant at a rank that has a geometric distribution: the best rank is the most probable.
 */
export function tournamentSelect(
  population: readonly EvaluatedIndividual[],
  rng: SeededRng,
  tournamentSize: number,
  tournamentP: number,
  parsimony?: { readonly frequency: ComplexityFrequency; readonly scaling: number },
  constantParsimony = 0,
  lossScale: 'log' | 'linear' = 'log'
): EvaluatedIndividual {
  const n = population.length;
  const k = Math.min(tournamentSize, n);
  const drawn: EvaluatedIndividual[] = [];
  for (let i = 0; i < k; i += 1) {
    drawn.push(population[rng.nextInt(n)]!);
  }
  const contestants =
    parsimony === undefined
      ? drawn.sort((a, b) =>
          compareLoss(rankingCost(a, constantParsimony), rankingCost(b, constantParsimony))
        )
      : drawn
          .map((ind) => ({
            ind,
            key: parsimonyKey(
              ind,
              parsimony.frequency.share(ind.complexity),
              parsimony.scaling,
              constantParsimony,
              lossScale
            ),
          }))
          .sort((a, b) => compareLoss(a.key, b.key))
          .map((entry) => entry.ind);
  let u = rng.next();
  for (let rank = 0; rank < k; rank += 1) {
    const prob = tournamentP * (1 - tournamentP) ** rank;
    if (u < prob) {
      return contestants[rank]!;
    }
    u -= prob;
  }
  return contestants[k - 1]!;
}

/** The best `size` distinct trees (by structure) of `merged`, best first. */
function truncateDistinct(
  merged: EvaluatedIndividual[],
  size: number,
  constantParsimony = 0
): EvaluatedIndividual[] {
  merged.sort(
    (a, b) =>
      compareLoss(rankingCost(a, constantParsimony), rankingCost(b, constantParsimony)) ||
      a.complexity - b.complexity
  );
  const seen = new Set<string>();
  const out: EvaluatedIndividual[] = [];
  for (const ind of merged) {
    if (out.length >= size) {
      break;
    }
    if (!seen.has(ind.key)) {
      seen.add(ind.key);
      out.push(ind);
    }
  }
  return out;
}

/**
 * Defines one island with its own random stream and population.
 * @internal
 */
export interface Island {
  readonly rng: SeededRng;
  /**
   * Best first after the first generation; the initial deal is in enumeration order.
   * Oldest first with `evolution: 'regularized'`.
   */
  population: EvaluatedIndividual[];
  /** Hooks of the plugins on this island. */
  hooks?: readonly PluginHooks[];
  /** Plugin state from a checkpoint, until the hooks exist. */
  savedPlugins?: Readonly<Record<string, unknown>>;
}

/**
 * @internal Exported for the unit tests, not the package barrel.
 *
 * Replaces the worst trees of every island with copies of the best trees of other
 * islands. All donors are read before any island changes, so the order of the islands
 * does not favour one. A tree an island already holds is not migrated into it.
 */
export function migrateIslands(
  islands: Island[],
  fractionReplaced: number,
  rng: SeededRng,
  constantParsimony = 0,
  topn = MIGRANT_POOL
): void {
  if (islands.length < 2 || fractionReplaced <= 0) {
    return;
  }
  const donors = islands.map((island) => island.population.slice(0, topn));
  for (let i = 0; i < islands.length; i += 1) {
    const island = islands[i]!;
    const expected = fractionReplaced * island.population.length;
    let count = Math.floor(expected);
    if (rng.next() < expected - count) {
      count += 1;
    }
    count = Math.min(count, island.population.length);
    const held = new Set(island.population.map((ind) => ind.key));
    const incoming: EvaluatedIndividual[] = [];
    for (let m = 0; m < count; m += 1) {
      const pick = rng.nextInt(islands.length - 1);
      const pool = donors[pick >= i ? pick + 1 : pick]!;
      const migrant = pool[rng.nextInt(pool.length)]!;
      if (!held.has(migrant.key)) {
        held.add(migrant.key);
        incoming.push({ ...migrant, parameters: new Float64Array(migrant.parameters) });
      }
    }
    if (incoming.length > 0) {
      const survivors = island.population.slice(0, island.population.length - incoming.length);
      island.population = truncateDistinct(
        [...survivors, ...incoming],
        island.population.length,
        constantParsimony
      );
    }
  }
}

/**
 * Structural grammar check, then `admit` when the caller set it. `scalarGrammarAccepts`
 * does not call `admit`; the search applies it here so seeds and mutation offspring
 * cannot enter when `admit` would reject them. `admit` must be a pure function of
 * the node — the search does not copy it.
 */
function grammarAdmits(
  { grammar, effectiveMaxSize, genotype }: AcceptContext,
  node: ScalarNode
): boolean {
  const sized =
    effectiveMaxSize !== undefined && effectiveMaxSize < grammar.maxSize
      ? { ...grammar, maxSize: effectiveMaxSize }
      : grammar;
  return (
    genotype.accepts(node, sized) &&
    (grammar.admit === undefined || grammar.admit(genotype.expand(node)))
  );
}

/**
 * The `simplify` option applied to one candidate tree. `'off'` returns the tree
 * unchanged. `'constants'` folds numeric-only subtrees; `'algebraic'` runs the
 * expression simplifier. A `ScalarBuildError` or `RangeError` (for example stack
 * overflow on a very deep tree) keeps the unsimplified tree; anything else
 * propagates. The grammar and row-wise evaluation checks happen in
 * {@link acceptCandidate}.
 */
function simplifyCandidate(
  node: ScalarNode,
  mode: ScalarSearchOptions['simplify'],
  recordFallback?: () => void
): ScalarNode {
  if (mode === undefined || mode === 'off') {
    return node;
  }
  if (mode === 'constants') {
    return simplifyConstants(node);
  }
  try {
    return simplifyScalarAlgebraic(node);
  } catch (err) {
    if (err instanceof ScalarBuildError || err instanceof RangeError) {
      recordFallback?.();
      return node;
    }
    throw err;
  }
}

function positivelyWeightedRow(index: number, weights: Float64Array | undefined): boolean {
  return weights === undefined || weights[index]! > 0;
}

/**
 * True when `original` and `simplified` agree on every positively weighted row:
 * the same valid/invalid pattern and, on valid rows, values within tight tolerance.
 */
function simplifyPreservesRows(
  original: ScalarNode,
  simplified: ScalarNode,
  problem: ScalarSearchProblem,
  names: readonly string[],
  parameters: Float64Array,
  rowWeights: Float64Array | undefined
): boolean {
  if (scalarCanonicalKey(original) === scalarCanonicalKey(simplified)) {
    return true;
  }
  const compileOpts = { variables: problem.variables, parameters: names };
  const batchOrig = compileScalar(original, compileOpts).evaluate(problem.columns, parameters);
  const batchSimp = compileScalar(simplified, compileOpts).evaluate(problem.columns, parameters);
  const n = problem.observed.length;
  for (let i = 0; i < n; i += 1) {
    if (!positivelyWeightedRow(i, rowWeights)) {
      continue;
    }
    const validOrig = batchOrig.valid[i] !== 0;
    const validSimp = batchSimp.valid[i] !== 0;
    if (validOrig !== validSimp) {
      return false;
    }
    if (!validOrig) {
      continue;
    }
    const a = batchOrig.values[i]!;
    const b = batchSimp.values[i]!;
    if (Object.is(a, b)) {
      continue;
    }
    const diff = Math.abs(a - b);
    const scale = Math.max(Math.abs(a), Math.abs(b), 1);
    if (diff > SIMPLIFY_EVAL_ABS_TOL && diff > SIMPLIFY_EVAL_REL_TOL * scale) {
      return false;
    }
  }
  return true;
}

/** Context for {@link acceptCandidate}; one instance per seed or offspring parameter vector. */
interface AcceptContext {
  readonly grammar: ScalarGrammar;
  readonly effectiveMaxSize?: number;
  readonly mode: ScalarSearchOptions['simplify'];
  readonly problem: ScalarSearchProblem;
  readonly names: readonly string[];
  readonly parameters: Float64Array;
  readonly rowWeights: Float64Array | undefined;
  readonly onFallback?: () => void;
  readonly genotype: ScalarGenotype;
}

/**
 * One candidate through simplification and the grammar. `'off'` checks the
 * candidate once. With a mode on, the simplified tree is checked first when its
 * canonical key differs; when the grammar (including `admit`) accepts it and row
 * evaluation matches the original on positively weighted rows, that tree is kept.
 * Otherwise the unsimplified tree is checked and kept if it passes.
 */
function acceptCandidate(candidate: ScalarNode, ctx: AcceptContext): ScalarNode | null {
  const { mode, problem, names, parameters, rowWeights, onFallback, genotype } = ctx;
  if (mode === undefined || mode === 'off') {
    return grammarAdmits(ctx, candidate) ? candidate : null;
  }
  const simplified = genotype.map(candidate, (tree) => simplifyCandidate(tree, mode, onFallback));
  const sameKey = scalarCanonicalKey(simplified) === scalarCanonicalKey(candidate);
  if (sameKey) {
    if (grammarAdmits(ctx, simplified)) {
      return simplified;
    }
    if (grammarAdmits(ctx, candidate)) {
      if (simplified !== candidate) {
        onFallback?.();
      }
      return candidate;
    }
    return null;
  }
  if (
    grammarAdmits(ctx, simplified) &&
    simplifyPreservesRows(
      genotype.expand(candidate),
      genotype.expand(simplified),
      problem,
      names,
      parameters,
      rowWeights
    )
  ) {
    return simplified;
  }
  if (grammarAdmits(ctx, candidate)) {
    onFallback?.();
    return candidate;
  }
  return null;
}

/** Seeds that the grammar (and `admit`, when set) accepts, then enumerated trees. */
function initialTrees(
  grammar: ScalarGrammar,
  seeds: readonly ScalarNode[] | undefined,
  limit: number,
  seedAccept: AcceptContext
): ScalarNode[] {
  const out: ScalarNode[] = [];
  const seen = new Set<string>();
  for (const seed of seeds ?? []) {
    if (out.length >= limit) {
      break;
    }
    const tree = acceptCandidate(seed, seedAccept);
    if (tree === null) {
      continue;
    }
    const key = scalarCanonicalKey(tree);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(tree);
    }
  }
  if (out.length < limit) {
    const { genotype } = seedAccept;
    for (const tree of genotype.enumerate(grammar, limit + seen.size)) {
      if (out.length >= limit) {
        break;
      }
      // A plain enumeration has applied `admit` already; a composed form has not.
      if (
        genotype !== PLAIN_GENOTYPE &&
        grammar.admit !== undefined &&
        !grammar.admit(genotype.expand(tree))
      ) {
        continue;
      }
      const key = scalarCanonicalKey(tree);
      if (!seen.has(key)) {
        seen.add(key);
        out.push(tree);
      }
    }
  }
  return out;
}

/** The Pareto front with the aligned parameter vectors and expression views. */
interface FrontReport {
  readonly front: ScoredCandidate<ScalarNode>[];
  readonly fittedParameters: Float64Array[];
  /** Set when the search has an `expressionSpec`. */
  readonly expressions?: ScalarExpressionView[];
}

/**
 * Best tree per complexity among stored individuals, with at most one stored tree
 * per {@link scalarCanonicalKey}. Same-key dedup runs in {@link HallOfFame.add}:
 * best ranking cost (`loss + parsimony * complexity`), then smaller complexity,
 * then the one recorded first; complexity weights without constant parsimony affect
 * reported complexity only, not which duplicate survives. Reported `ScoredCandidate.loss`
 * is always the raw unpenalized loss.
 */
class HallOfFame {
  private readonly byComplexity = new Map<number, EvaluatedIndividual>();
  private readonly byKey = new Map<string, EvaluatedIndividual>();
  private readonly parsimony: number;
  private readonly lossScale: 'log' | 'linear';

  private readonly genotype: ScalarGenotype;

  constructor(
    parsimony = 0,
    lossScale: 'log' | 'linear' = 'log',
    genotype: ScalarGenotype = PLAIN_GENOTYPE
  ) {
    this.parsimony = parsimony;
    this.lossScale = lossScale;
    this.genotype = genotype;
  }

  /** The best tree per complexity, small ones first. */
  members(): EvaluatedIndividual[] {
    return [...this.byComplexity.values()].sort((a, b) => a.complexity - b.complexity);
  }

  /** Whether `candidate` should replace `prev` as the survivor for their shared key. */
  private sameKeySurvivor(candidate: EvaluatedIndividual, prev: EvaluatedIndividual): boolean {
    const candidateCost = rankingCost(candidate, this.parsimony);
    const prevCost = rankingCost(prev, this.parsimony);
    if (candidateCost < prevCost) {
      return true;
    }
    if (candidateCost > prevCost) {
      return false;
    }
    if (candidate.complexity < prev.complexity) {
      return true;
    }
    if (candidate.complexity > prev.complexity) {
      return false;
    }
    return false;
  }

  private evictFromComplexity(ind: EvaluatedIndividual): void {
    const slot = this.byComplexity.get(ind.complexity);
    if (slot === ind) {
      this.byComplexity.delete(ind.complexity);
    }
  }

  add(ind: EvaluatedIndividual): void {
    if (!Number.isFinite(ind.loss)) {
      return;
    }
    const prevKey = this.byKey.get(ind.key);
    if (prevKey !== undefined && !this.sameKeySurvivor(ind, prevKey)) {
      return;
    }
    if (prevKey !== undefined) {
      this.evictFromComplexity(prevKey);
    }
    this.byKey.set(ind.key, ind);
    const prevComplexity = this.byComplexity.get(ind.complexity);
    if (prevComplexity === undefined || ind.loss < prevComplexity.loss) {
      this.byComplexity.set(ind.complexity, ind);
    }
  }

  front(): FrontReport {
    const byNode = new Map<ScalarNode, EvaluatedIndividual>();
    const rows = [...this.byComplexity.values()].map((ind) => {
      const item = this.genotype.expand(ind.node);
      byNode.set(item, ind);
      return { loss: ind.loss, complexity: ind.complexity, item };
    });
    const front = scoreFront(paretoFront(rows), { lossScale: this.lossScale });
    const individuals = front.map((row) => byNode.get(row.item)!);
    const fittedParameters = individuals.map((ind) => new Float64Array(ind.parameters));
    if (this.genotype === PLAIN_GENOTYPE) {
      return { front, fittedParameters };
    }
    const expressions = individuals.map((ind) => this.genotype.view(ind.node, ind.parameters));
    return { front, fittedParameters, expressions };
  }

  serialize(): SerializedHallOfFame {
    const byKey = [...this.byKey.values()].map(serializeIndividual);
    const byComplexityKeys: [number, string][] = [];
    for (const [complexity, ind] of this.byComplexity.entries()) {
      byComplexityKeys.push([complexity, ind.key]);
    }
    return { byKey, byComplexityKeys };
  }

  static fromSerialized(
    raw: unknown,
    parsimony: number,
    paramCount: number,
    lossScale: 'log' | 'linear' = 'log',
    genotype: ScalarGenotype = PLAIN_GENOTYPE
  ): HallOfFame {
    if (!isDataPlainObject(raw)) {
      throw new TypeError('searchScalars: checkpoint hallOfFame must be a plain object');
    }
    const { byKey, byComplexityKeys } = raw;
    if (!Array.isArray(byKey)) {
      throw new TypeError('searchScalars: checkpoint hallOfFame.byKey must be an array');
    }
    if (!Array.isArray(byComplexityKeys)) {
      throw new TypeError('searchScalars: checkpoint hallOfFame.byComplexityKeys must be an array');
    }
    const hall = new HallOfFame(parsimony, lossScale, genotype);
    for (let i = 0; i < byKey.length; i += 1) {
      const ind = deserializeIndividual(byKey[i], paramCount, `hallOfFame.byKey[${i}]`, genotype);
      hall.byKey.set(ind.key, ind);
    }
    for (let i = 0; i < byComplexityKeys.length; i += 1) {
      const entry: unknown = byComplexityKeys[i];
      if (!Array.isArray(entry) || entry.length !== 2) {
        throw new TypeError(
          `searchScalars: checkpoint hallOfFame.byComplexityKeys[${i}] must be a [complexity, key] pair`
        );
      }
      const complexity: unknown = entry[0];
      const key: unknown = entry[1];
      if (typeof complexity !== 'number' || !Number.isFinite(complexity)) {
        throw new RangeError(
          `searchScalars: checkpoint hallOfFame.byComplexityKeys[${i}][0] must be finite`
        );
      }
      if (typeof key !== 'string') {
        throw new TypeError(
          `searchScalars: checkpoint hallOfFame.byComplexityKeys[${i}][1] must be a string`
        );
      }
      const ind = hall.byKey.get(key);
      if (ind === undefined) {
        throw new RangeError(
          `searchScalars: checkpoint hallOfFame.byComplexityKeys[${i}] references unknown key`
        );
      }
      hall.byComplexity.set(complexity, ind);
    }
    return hall;
  }
}

const checkpointScalarBuilder = createScalarBuilder();

function encodeSearchNumber(value: number): SerializedSearchNumber {
  if (Number.isFinite(value)) {
    return Object.is(value, -0) ? 0 : value;
  }
  if (value === Number.POSITIVE_INFINITY) return 'Infinity';
  if (value === Number.NEGATIVE_INFINITY) return '-Infinity';
  return 'NaN';
}

function decodeSearchNumber(raw: unknown, label: string): number {
  if (typeof raw === 'number') {
    return raw;
  }
  if (raw === 'Infinity') return Number.POSITIVE_INFINITY;
  if (raw === '-Infinity') return Number.NEGATIVE_INFINITY;
  if (raw === 'NaN') return Number.NaN;
  throw new TypeError(`searchScalars: checkpoint ${label} must be a number or non-finite tag`);
}

function serializeIndividual(ind: EvaluatedIndividual): SerializedIndividual {
  return {
    node: ind.node,
    key: ind.key,
    loss: encodeSearchNumber(ind.loss),
    complexity: ind.complexity,
    parameters: Array.from(ind.parameters),
  };
}

function deserializeIndividual(
  raw: unknown,
  paramCount: number,
  label: string,
  genotype: ScalarGenotype
): EvaluatedIndividual {
  if (!isDataPlainObject(raw)) {
    throw new TypeError(`searchScalars: checkpoint ${label} must be a plain object`);
  }
  // Always validate every loaded tree through createScalarBuilder().from() — zero eval.
  const node = checkpointScalarBuilder.from(raw.node);
  if (genotype === PLAIN_GENOTYPE && scalarTupleParts(node) !== undefined) {
    throw new RangeError(
      `searchScalars: checkpoint ${label} is from a search with another expressionSpec`
    );
  }
  genotype.expand(node);
  const { key, loss, complexity, parameters } = raw;
  if (typeof key !== 'string') {
    throw new TypeError(`searchScalars: checkpoint ${label}.key must be a string`);
  }
  const decodedLoss = decodeSearchNumber(loss, `${label}.loss`);
  if (typeof complexity !== 'number') {
    throw new TypeError(`searchScalars: checkpoint ${label}.complexity must be a number`);
  }
  if (!Number.isFinite(complexity)) {
    throw new RangeError(`searchScalars: checkpoint ${label}.complexity must be finite`);
  }
  if (!Array.isArray(parameters)) {
    throw new TypeError(`searchScalars: checkpoint ${label}.parameters must be an array`);
  }
  if (parameters.length !== paramCount) {
    throw new RangeError(
      `searchScalars: checkpoint ${label}.parameters length ${parameters.length} does not match expected ${paramCount}`
    );
  }
  const paramVec = new Float64Array(paramCount);
  for (let i = 0; i < paramCount; i += 1) {
    const val: unknown = parameters[i];
    if (typeof val !== 'number') {
      throw new TypeError(`searchScalars: checkpoint ${label}.parameters[${i}] must be a number`);
    }
    if (!Number.isFinite(val)) {
      throw new RangeError(`searchScalars: checkpoint ${label}.parameters[${i}] must be finite`);
    }
    paramVec[i] = val;
  }
  return {
    node,
    key,
    loss: decodedLoss,
    complexity,
    parameters: paramVec,
  };
}

interface RestoredCheckpointState {
  readonly seed: number;
  readonly generation: number;
  readonly evaluations: number;
  readonly temperature: number;
  readonly simplifyFallbacks: number;
  readonly earlyStreak: number;
  readonly pendingMigration: boolean;
  readonly migrationRng: SeededRng;
  readonly islands: Island[];
  readonly hallOfFame: HallOfFame;
  readonly frequency: ComplexityFrequency | undefined;
}

function restoreSearchCheckpoint(
  raw: unknown,
  expectedParameterNames: readonly string[],
  constantParsimony: number,
  lossScale: 'log' | 'linear' = 'log',
  genotype: ScalarGenotype = PLAIN_GENOTYPE
): RestoredCheckpointState {
  if (!isDataPlainObject(raw)) {
    throw new TypeError('searchScalars: resumeFrom must be a plain checkpoint object');
  }
  if (raw.schemaVersion !== 1) {
    throw new RangeError(
      `searchScalars: unsupported resumeFrom.schemaVersion ${String(raw.schemaVersion)}`
    );
  }
  const {
    seed,
    generation,
    evaluations,
    temperature,
    simplifyFallbacks,
    earlyStreak,
    pendingMigration,
    parameterNames,
    migrationRng: rawMigrationRng,
    islands: rawIslands,
    hallOfFame: rawHall,
    frequency: rawFrequency,
  } = raw;
  if (typeof seed !== 'number' || !Number.isInteger(seed) || (seed | 0) !== seed) {
    throw new RangeError(`searchScalars: resumeFrom.seed must be an int32 integer`);
  }
  if (typeof generation !== 'number' || !Number.isInteger(generation) || generation < 0) {
    throw new RangeError(`searchScalars: resumeFrom.generation must be an integer >= 0`);
  }
  if (typeof evaluations !== 'number' || !Number.isInteger(evaluations) || evaluations < 0) {
    throw new RangeError(`searchScalars: resumeFrom.evaluations must be an integer >= 0`);
  }
  if (typeof temperature !== 'number' || !Number.isFinite(temperature) || temperature < 0) {
    throw new RangeError(`searchScalars: resumeFrom.temperature must be finite >= 0`);
  }
  if (
    typeof simplifyFallbacks !== 'number' ||
    !Number.isInteger(simplifyFallbacks) ||
    simplifyFallbacks < 0
  ) {
    throw new RangeError(`searchScalars: resumeFrom.simplifyFallbacks must be an integer >= 0`);
  }
  if (typeof earlyStreak !== 'number' || !Number.isInteger(earlyStreak) || earlyStreak < 0) {
    throw new RangeError(`searchScalars: resumeFrom.earlyStreak must be an integer >= 0`);
  }
  if (typeof pendingMigration !== 'boolean') {
    throw new TypeError(`searchScalars: resumeFrom.pendingMigration must be a boolean`);
  }
  if (!Array.isArray(parameterNames)) {
    throw new TypeError(`searchScalars: resumeFrom.parameterNames must be an array`);
  }
  if (
    parameterNames.length !== expectedParameterNames.length ||
    parameterNames.some((n, i) => n !== expectedParameterNames[i])
  ) {
    throw new RangeError(
      `searchScalars: resumeFrom.parameterNames [${parameterNames.join(', ')}] does not match problem parameters [${expectedParameterNames.join(', ')}]`
    );
  }
  if (!Array.isArray(rawIslands)) {
    throw new TypeError(`searchScalars: resumeFrom.islands must be an array`);
  }
  const migrationRng = createSeededRngFromState(rawMigrationRng as SeededRngState);
  const islands: Island[] = [];
  for (let i = 0; i < rawIslands.length; i += 1) {
    const entry: unknown = rawIslands[i];
    if (!isDataPlainObject(entry)) {
      throw new TypeError(`searchScalars: resumeFrom.islands[${i}] must be a plain object`);
    }
    const rng = createSeededRngFromState(entry.rng as SeededRngState);
    if (!Array.isArray(entry.population)) {
      throw new TypeError(`searchScalars: resumeFrom.islands[${i}].population must be an array`);
    }
    const population: EvaluatedIndividual[] = [];
    for (let j = 0; j < entry.population.length; j += 1) {
      population.push(
        deserializeIndividual(
          entry.population[j],
          expectedParameterNames.length,
          `islands[${i}].population[${j}]`,
          genotype
        )
      );
    }
    const { plugins } = entry;
    if (plugins !== undefined && !isDataPlainObject(plugins)) {
      throw new TypeError(`searchScalars: resumeFrom.islands[${i}].plugins must be a plain object`);
    }
    islands.push({
      rng,
      population,
      ...(plugins === undefined ? {} : { savedPlugins: structuredClone(plugins) }),
    });
  }
  const hallOfFame = HallOfFame.fromSerialized(
    rawHall,
    constantParsimony,
    expectedParameterNames.length,
    lossScale,
    genotype
  );
  const frequency =
    rawFrequency === undefined ? undefined : ComplexityFrequency.fromSerialized(rawFrequency);
  return {
    seed: seed | 0,
    generation,
    evaluations,
    temperature,
    simplifyFallbacks,
    earlyStreak,
    pendingMigration,
    migrationRng,
    islands,
    hallOfFame,
    frequency,
  };
}

/**
 * Strictly validate an unknown checkpoint payload (verifying every `ScalarNode`
 * through `createScalarBuilder().from(...)` and every `SeededRngState`) and
 * return a normalized {@link SearchCheckpoint}.
 *
 * @internal Shared with `scalar-regressor.ts`; not re-exported on the public barrel.
 */
export function validateSearchCheckpoint(raw: unknown): SearchCheckpoint {
  if (!isDataPlainObject(raw)) {
    throw new TypeError('SymbolicRegressor.fromJSON: checkpoint must be a plain object');
  }
  const rawNames = raw.parameterNames;
  if (!Array.isArray(rawNames) || !rawNames.every((n): n is string => typeof n === 'string')) {
    throw new TypeError(
      'SymbolicRegressor.fromJSON: checkpoint.parameterNames must be a string array'
    );
  }
  // The form of the trees is checked when a search resumes.
  const restored = restoreSearchCheckpoint(raw, rawNames, 0, 'log', { ...PLAIN_GENOTYPE });
  return {
    schemaVersion: 1,
    seed: restored.seed,
    generation: restored.generation,
    evaluations: restored.evaluations,
    temperature: restored.temperature,
    simplifyFallbacks: restored.simplifyFallbacks,
    earlyStreak: restored.earlyStreak,
    pendingMigration: restored.pendingMigration,
    parameterNames: rawNames.slice(),
    migrationRng: restored.migrationRng.serialize(),
    islands: restored.islands.map((island) => ({
      rng: island.rng.serialize(),
      population: island.population.map(serializeIndividual),
      ...(island.savedPlugins === undefined ? {} : { plugins: island.savedPlugins }),
    })),
    hallOfFame: restored.hallOfFame.serialize(),
    ...(restored.frequency === undefined ? {} : { frequency: restored.frequency.serialize() }),
  };
}

function pickSelected(
  front: ScoredCandidate<ScalarNode>[],
  mode: ScalarSearchOptions['modelSelection'],
  bestLossFactor: number | undefined
): ScoredCandidate<ScalarNode> | undefined {
  if (mode === undefined || front.length === 0) {
    return undefined;
  }
  return selectFrontModel(front, mode, { bestLossFactor });
}

/**
 * Symbolic regression over scalar expression trees.
 *
 * The generator yields one {@link SearchProgress} after the initial population
 * and one after every generation, and returns a {@link ScalarSearchResult}.
 * Evaluations never exceed `maxEvaluations`. `options.rng` is not advanced, so two
 * runs with the same inputs and seed agree bit for bit. When `grammar.admit` is
 * set it binds seeds and mutation offspring (`scalarGrammarAccepts`, then `admit`).
 * A rejected child is a failed attempt; a rejected seed is skipped. `admit` must
 * be a pure function of the node — a predicate that reads a clock or a random
 * stream makes the run unreproducible. `admitMonotone` is left to enumeration.
 * Ranking and refit share `loss` (`'l2'` by default) and optional `rowWeights`.
 * `invalidRows` defaults to `'reject'` (`+Infinity` on any invalid row); `'penalize'`
 * adds {@link INVALID_ROW_PENALTY} per positively weighted invalid row on top of the
 * valid-row loss (absolute, not target-scaled). Under `'penalize'` the advisory refit
 * still runs when every weighted row is invalid; refit acceptance uses the ranker on
 * both sides. `complexityWeights` weighs the nodes of the complexity the hall, the
 * truncation tie-break, and adaptive parsimony use; omitted, it is today's size.
 * When set, weights are copied into a frozen snapshot before the first yield (plain
 * data objects only; non-enumerable keys and accessors are rejected). Record keys
 * use lowered call names (`ln` → `log`); unknown keys are ignored by
 * `scalarComplexity`. `grammar.maxSize` counts raw nodes, not weighted complexity;
 * `Math.round` on the sum can map distinct trees to one hall slot. The hall keeps one
 * tree per canonical key at add time (best loss, then complexity, then first recorded);
 * elitist truncation already keeps one tree per key in the population with the same
 * loss-first order. Weights change reported complexity only, not which duplicate survives.
 * `fit`
 * forwards `restarts` (default 2), `maxIterations` (default 8), optional
 * `maxEvaluations` (unbounded by default), `constants` (`'named'` by default;
 * `'all'` lifts every numeric literal leaf to an independent temporary parameter
 * during refit and writes finite fitted values back into the tree), `bounds`,
 * `algorithm`, and `initial` (default the inherited vector) to the fitter; a bad
 * option throws before the first yield. Omitted fields are today's call.
 * `crossoverProbability` defaults to 0 (no coin). A positive probability draws
 * the coin on the island stream and, on success, a second tournament parent.
 * `simplify` defaults to `'off'` (no simplifier runs). `'constants'` folds
 * numeric-only subtrees and `'algebraic'` runs the expression simplifier, once
 * per seed and per bred offspring, before the grammar check and the score; a
 * `ScalarBuildError`, `RangeError`, grammar rejection (including `admit`), or
 * row-wise evaluation mismatch keeps the unsimplified tree. Enumerated trees are
 * not simplified. Simplification draws no random numbers, but different accepted
 * trees can change mutation outcomes, so a run with `simplify` on may diverge from
 * `'off'`; two runs that share the same mode and seed still match. Progress event
 * count stays budget-driven. `dimensions` (opt-in) checks the SI dimension of the
 * tree that will be scored — after the grammar check, before the score — against
 * `target`: a violation or an `inconsistent` solve scores `Infinity` (still an
 * evaluation, never in the hall), an underdetermined solve is kept by default or
 * rejected with `'reject'`, and the check draws no random numbers. `signal`
 * (opt-in) is checked before the initial population and between generations, never
 * mid-draw: already aborted before the first yield the result carries an empty
 * front and `evaluations: 0`; aborted after a yield the last progress is returned
 * as the result, both with `stopReason: 'cancelled'`. `earlyStop` (opt-in) ends
 * the run with `stopReason: 'early-stop'` once a
 * Pareto-front hall row satisfies `loss` (when set) and `when(loss, complexity)`
 * (when set) for `generations` (default 1) consecutive generations (initial
 * population included). `parsimony` (default 0) adds `parsimony * complexity`
 * to ranking cost without changing reported `ScoredCandidate.loss`.
 * `complexityOf` (mutually exclusive with `complexityWeights`) supplies a
 * custom complexity function routed into the hall, truncation tie-break,
 * constant/adaptive parsimony, and `earlyStop.when`. `iterations` caps outer
 * evolution generations (reporting `'max-iterations'`), `cyclesPerGeneration`
 * (default 1) runs multiple offspring batches per island before migrating, and
 * `warmupMaxSize` linearly ramps the effective raw-node `maxSize` from
 * `startSize` (default `min(3, grammar.maxSize)`) to `grammar.maxSize`.
 *
 * @throws {RangeError} A malformed problem or option, or a grammar that admits no tree.
 */
export async function* searchScalars(
  problem: ScalarSearchProblem,
  options: ScalarSearchOptions
): AsyncGenerator<SearchProgress, ScalarSearchResult> {
  const populationSize = options.populationSize ?? DEFAULT_POPULATION_SIZE;
  const tournamentSize = options.tournamentSize ?? DEFAULT_TOURNAMENT_SIZE;
  const tournamentP = options.tournamentP ?? DEFAULT_TOURNAMENT_P;
  const optimizeProbability = options.optimizeProbability ?? DEFAULT_OPTIMIZE_PROBABILITY;
  const crossoverProbability = options.crossoverProbability ?? DEFAULT_CROSSOVER_PROBABILITY;
  const simplifyMode = options.simplify ?? 'off';
  assertSearchInputs(
    problem,
    options,
    populationSize,
    tournamentSize,
    tournamentP,
    optimizeProbability,
    crossoverProbability
  );
  const earlyStop =
    options.earlyStop === undefined ? undefined : normalizeEarlyStop(options.earlyStop);
  const warmupMaxSize =
    options.warmupMaxSize === undefined
      ? undefined
      : normalizeWarmupMaxSize(options.warmupMaxSize, options.grammar.maxSize);
  const spec = options.expressionSpec;
  if (spec !== undefined && !(spec instanceof AbstractExpressionSpec)) {
    throw new TypeError('searchScalars: expressionSpec must be an AbstractExpressionSpec');
  }
  const names = paramNames(problem, options.grammar).concat(spec?.parameterNames ?? []);
  if (new Set([...problem.variables, ...names]).size < problem.variables.length + names.length) {
    throw new RangeError(
      'searchScalars: a parameter of expressionSpec has the name of a variable or a parameter'
    );
  }
  const genotype =
    spec === undefined
      ? PLAIN_GENOTYPE
      : spec.createGenotype({
          grammar: options.grammar,
          columns: problem.columns,
          parameterNames: names,
        });
  const precision = options.precision ?? 64;
  assertScalarPrecision(precision, 'searchScalars:');
  if (precision !== 64) {
    const rounded = (column: Float64Array): Float64Array =>
      column.map((value) => roundToPrecision(value, precision));
    problem = {
      ...problem,
      columns: problem.columns.map(rounded),
      observed: rounded(problem.observed),
    };
  }
  if (options.fit !== undefined && !isPlainObject(options.fit)) {
    throw new RangeError(`searchScalars: fit must be a plain object, got ${String(options.fit)}`);
  }
  const fit: ScalarFitOptions = options.fit ?? {};
  const complexityWeights: ScalarComplexityWeights =
    options.complexityWeights === undefined
      ? {}
      : normalizeComplexityWeights(options.complexityWeights, options.grammar.maxSize);
  const treeComplexity = makeComplexityComputer(complexityWeights, options.complexityOf);
  const computeComplexity: ComputeComplexity = (node) => genotype.complexity(node, treeComplexity);
  const huberDelta = options.huberDelta ?? HUBER_DELTA;
  const lossReduction: ScalarLossReduction = options.lossReduction ?? 'sum';
  const lossScale: 'log' | 'linear' = options.lossScale ?? 'log';
  const lossFunction = options.lossFunction ?? null;
  const lossFunctionExpression = options.lossFunctionExpression ?? null;
  const hasFullObjective = lossFunction !== null || lossFunctionExpression !== null;
  const rawLoss: ScalarLossOption = options.loss ?? 'l2';
  const customElementwise = !hasFullObjective && typeof rawLoss === 'function' ? rawLoss : null;
  const resolved =
    !hasFullObjective && customElementwise === null
      ? resolveBuiltInLoss(rawLoss, huberDelta, 'searchScalars')
      : null;
  const rank: RankLoss = {
    rawLoss,
    resolved,
    customElementwise,
    lossFunction,
    lossFunctionExpression,
    huberDelta,
    reduction: lossReduction,
    weights: options.rowWeights,
    invalidRows: options.invalidRows ?? 'reject',
    computeComplexity: treeComplexity,
    compile: { precision, shareSubexpressions: genotype !== PLAIN_GENOTYPE },
  };
  const lossInfo =
    resolved !== null
      ? {
          isL2: resolved.name === 'l2',
          isZeroOne: resolved.name === 'zero-one',
          label: describeResolvedLoss(resolved),
        }
      : {
          isL2: false,
          isZeroOne: false,
          label:
            lossFunction !== null
              ? 'lossFunction'
              : lossFunctionExpression !== null
                ? 'lossFunctionExpression'
                : 'custom',
        };
  assertFitOptions(fit, names.length, lossInfo);
  const dimensionsFilter =
    options.dimensions === undefined ? undefined : normalizeDimensionFilter(options.dimensions);
  const maxEvaluations = options.maxEvaluations ?? Number.POSITIVE_INFINITY;
  const maxIterations = options.iterations;
  const evolution = resolveEvolution(options, genotype, genotype === PLAIN_GENOTYPE);
  const { regularized, schedule, mutationAttempts, skipMutationFailures } = evolution;
  const hasOwnMutations =
    options.mutationWeights !== undefined ||
    options.mutations !== undefined ||
    options.defaultMutations !== undefined ||
    genotype.mutations !== undefined;
  // Without own mutations, the mix of built-in ones is one mutation that draws its operator.
  const mutationMix = hasOwnMutations
    ? schedule
    : [new OperatorMutation('built-in', weightedMutation())];
  const mixWeights = mutationMix.map(({ weight }) => weight);
  const cyclesPerGeneration =
    options.cyclesPerGeneration ?? (regularized ? tournamentSize : DEFAULT_CYCLES_PER_GENERATION);
  const constantParsimony = options.parsimony ?? DEFAULT_PARSIMONY;
  const restored =
    options.resumeFrom === undefined
      ? undefined
      : restoreSearchCheckpoint(options.resumeFrom, names, constantParsimony, lossScale, genotype);
  const budget = Math.floor(
    Math.min(maxEvaluations, options.maxCandidates ?? Number.POSITIVE_INFINITY)
  );
  const candidatesBind =
    options.maxCandidates !== undefined && options.maxCandidates < maxEvaluations;
  let ownedPool: WorkerPool | undefined;
  const startPool = (): WorkerPool => {
    ownedPool ??= createScalarBatchPool(options.parallel);
    return ownedPool;
  };
  const score = scoreTrees(problem, names, options.parallel, startPool, rank);
  const fitOnWorker = fitsOnWorkers(options.parallel, problem.observed.length, startPool);
  const env: EvaluationEnv = {
    score,
    ...(fitOnWorker === undefined ? {} : { fitOnWorker }),
    problem,
    names,
    optimizeProbability,
    rank,
    fit,
    computeComplexity,
    dimensions: dimensionsFilter,
    admit: options.grammar.admit,
    genotype,
  };
  if (options.batching !== undefined && !isPlainObject(options.batching)) {
    throw new TypeError('searchScalars: batching must be an object');
  }
  const rowCount = problem.observed.length;
  const batchSize =
    options.batching === undefined ? rowCount : resolveBatchSize(options.batching, rowCount);
  /** The environment that generation `index` breeds in: its batch, or all rows. */
  const breedingEnv = (index: number, seed: number): EvaluationEnv => {
    if (batchSize >= rowCount) return env;
    const rows = drawBatchRows(batchSize, rank.weights, rowCount, seed, index);
    const batch: ScalarSearchProblem = {
      ...problem,
      columns: problem.columns.map((column) => takeRows(column, rows)),
      observed: takeRows(problem.observed, rows),
    };
    const batchRank: RankLoss =
      rank.weights === undefined ? rank : { ...rank, weights: takeRows(rank.weights, rows) };
    return {
      ...env,
      problem: batch,
      rank: batchRank,
      score: scoreTrees(batch, names, options.parallel, startPool, batchRank),
      ...(rows.length < SCALAR_PARALLEL_MIN_ROWS ? { fitOnWorker: undefined } : {}),
    };
  };
  try {
    const populations = options.populations ?? 1;
    const multiIsland = populations > 1;
    const annealing = !regularized && (options.annealing ?? multiIsland);
    const parsimony =
      !regularized && (options.adaptiveParsimony ?? multiIsland)
        ? {
            frequency: restored?.frequency ?? new ComplexityFrequency(),
            scaling: options.adaptiveParsimonyScaling ?? DEFAULT_PARSIMONY_SCALING,
          }
        : undefined;
    const frequencyRecordTiming = options.frequencyRecordTiming ?? 'island-boundary';
    const fractionReplaced = options.fractionReplaced ?? DEFAULT_FRACTION_REPLACED;
    const migrationRng = restored?.migrationRng ?? options.rng.fork('migration');
    let temperature =
      restored?.temperature ??
      (annealing ? (options.initialTemperature ?? DEFAULT_INITIAL_TEMPERATURE) : 1);

    let evaluations = restored?.evaluations ?? 0;
    let simplifyFallbacks = restored?.simplifyFallbacks ?? 0;
    const hallOfFame =
      restored?.hallOfFame ?? new HallOfFame(constantParsimony, lossScale, genotype);
    const islands: Island[] = restored?.islands ?? [];
    let generation = restored?.generation ?? 0;
    let migratedAfterLastGen = restored === undefined ? true : !restored.pendingMigration;
    const effectiveSeed = restored?.seed ?? options.rng.seed;

    // SR-15 + #1650: track the consecutive-generation streak whose Pareto front
    // satisfies `earlyStop` (`loss` threshold and/or `when(loss, complexity)`).
    let earlyStreak = restored?.earlyStreak ?? 0;
    const earlyStopMet = (front: readonly ScoredCandidate<ScalarNode>[]): boolean => {
      if (earlyStop === undefined || front.length === 0) {
        return false;
      }
      if (earlyStop.when === undefined) {
        return front[front.length - 1]!.loss <= earlyStop.loss!;
      }
      for (const row of front) {
        if (earlyStop.loss !== undefined && !(row.loss <= earlyStop.loss)) {
          continue;
        }
        if (earlyStop.when(row.loss, row.complexity) === true) {
          return true;
        }
      }
      return false;
    };
    const noteEarlyStop = (front: readonly ScoredCandidate<ScalarNode>[]): void => {
      if (earlyStop === undefined) {
        return;
      }
      if (earlyStopMet(front)) {
        earlyStreak += 1;
      } else {
        earlyStreak = 0;
      }
    };
    // Opt-in wall clock: read only when maxWallClockMs is set, so a run without it is untouched.
    const deadline =
      options.maxWallClockMs === undefined ? undefined : performance.now() + options.maxWallClockMs;
    // Last macrotask yield (performance.now()), so timers and abort events can be delivered.
    let lastMacrotask = performance.now();
    const betweenGenerations = (): ScalarSearchStopReason | null => {
      // When both fire on the same check, cancellation wins over early stop.
      if (options.signal?.aborted) {
        return 'cancelled';
      }
      if (deadline !== undefined && performance.now() >= deadline) {
        return 'time-limit';
      }
      if (earlyStop !== undefined && earlyStreak >= earlyStop.generations) {
        return 'early-stop';
      }
      return null;
    };
    const pluginState = ({ hooks = [] }: Island): Pick<SerializedIsland, 'plugins'> => {
      const saved = hooks.flatMap((hook, i) =>
        hook.serialize === undefined
          ? []
          : [[evolution.plugins[i]!.name, structuredClone(hook.serialize())] as const]
      );
      return saved.length === 0 ? {} : { plugins: Object.fromEntries(saved) };
    };
    const buildCheckpoint = (): SearchCheckpoint => ({
      schemaVersion: 1,
      seed: effectiveSeed,
      generation,
      evaluations,
      temperature,
      simplifyFallbacks,
      earlyStreak,
      pendingMigration: generation > 0 && !migratedAfterLastGen,
      parameterNames: names.slice(),
      migrationRng: migrationRng.serialize(),
      islands: islands.map((island) => ({
        rng: island.rng.serialize(),
        population: island.population.map(serializeIndividual),
        ...pluginState(island),
      })),
      hallOfFame: hallOfFame.serialize(),
      ...(parsimony === undefined ? {} : { frequency: parsimony.frequency.serialize() }),
    });
    const resultWith = (stopReason: ScalarSearchStopReason): ScalarSearchResult => {
      if (evolution.plugins.length > 0) {
        const event = pluginEvent();
        for (const plugin of evolution.plugins) plugin.onSearchEnd(event);
      }
      const { front, ...aligned } = hallOfFame.front();
      return {
        front,
        parameterNames: names,
        ...aligned,
        stopReason,
        evaluations,
        seed: effectiveSeed,
        selected: pickSelected(front, options.modelSelection, options.bestLossFactor),
        simplifyFallbacks,
        checkpoint: buildCheckpoint(),
      };
    };

    const initMaxSize = effectiveMaxSizeForGeneration(0, warmupMaxSize);
    const initGrammar: ScalarGrammar =
      initMaxSize !== undefined && initMaxSize < options.grammar.maxSize
        ? { ...options.grammar, maxSize: initMaxSize }
        : options.grammar;
    const seedAccept: AcceptContext = {
      grammar: options.grammar,
      effectiveMaxSize: initMaxSize,
      mode: simplifyMode,
      problem,
      names,
      parameters: defaultParameters(names.length),
      rowWeights: rank.weights,
      onFallback:
        simplifyMode === 'off' || simplifyMode === undefined
          ? undefined
          : () => {
              simplifyFallbacks += 1;
            },
      genotype,
    };

    // The signal is checked before the initial population (or resumed loop), so an
    // already-aborted run does not enumerate, score, or start a worker.
    if (options.signal?.aborted) {
      return resultWith('cancelled');
    }

    // Selection cost for the plugins: independent of the scale of the observations.
    const costScale = regularized ? baselineLoss(problem, names, rank) : 1;
    const memberCost = (ind: EvaluatedIndividual): number =>
      rankingCost(ind, constantParsimony) / costScale;
    const asPluginMember = (ind: EvaluatedIndividual): PluginMember => ({
      node: ind.node,
      complexity: ind.complexity,
      loss: ind.loss,
      cost: memberCost(ind),
    });
    // Identity of this run for plugin state that the islands share.
    const searchKey = {};
    const pluginEvent = (): PluginSearchEvent => ({
      search: searchKey,
      generation,
      evaluations,
      populations: islands.map(({ population }) => population.map(asPluginMember)),
      hallOfFame: hallOfFame.members().map(asPluginMember),
    });
    /** What a mutation of a tree with `parameters` can read and call. */
    const searchAccess = (
      population: readonly EvaluatedIndividual[],
      parameters: Float64Array,
      on: EvaluationEnv
    ): MutationSearchAccess => ({
      variables: on.problem.variables,
      columns: on.problem.columns,
      observed: on.problem.observed,
      parameterNames: names,
      parameters,
      population,
      costOf: (node, values) => {
        const { loss } = scoreOnProblem(genotype.expand(node), on.problem, names, values, on.rank);
        return constantParsimony === 0 ? loss : loss + constantParsimony * computeComplexity(node);
      },
      refit: (node, rng) => refitProposal(node, parameters, rng, on),
    });
    /** Migration into every island: other islands, then the front, then the seeds. */
    let guesses: EvaluatedIndividual[] | undefined;
    const migrate = async (): Promise<void> => {
      const byCost = (a: EvaluatedIndividual, b: EvaluatedIndividual): number =>
        compareLoss(rankingCost(a, constantParsimony), rankingCost(b, constantParsimony));
      const immigrate = (donorsFor: (index: number) => EvaluatedIndividual[], share: number) => {
        islands.forEach((island, i) => {
          const donors = donorsFor(i);
          if (donors.length === 0) return;
          const next = migrateInto(island.population, donors, share, migrationRng);
          island.population = regularized
            ? next
            : truncateDistinct(next, island.population.length, constantParsimony);
        });
      };
      if (regularized) {
        if (islands.length > 1 && fractionReplaced > 0) {
          const best = islands.map(({ population }) =>
            population.slice().sort(byCost).slice(0, evolution.topn)
          );
          immigrate((index) => best.filter((_, i) => i !== index).flat(), fractionReplaced);
        }
      } else {
        migrateIslands(islands, fractionReplaced, migrationRng, constantParsimony, evolution.topn);
      }
      if (evolution.fractionReplacedHof > 0) {
        const members = hallOfFame.members();
        const front = members.filter((ind, i) =>
          members.slice(0, i).every((m) => ind.loss < m.loss)
        );
        immigrate(() => front, evolution.fractionReplacedHof);
      }
      if (evolution.fractionReplacedGuesses > 0) {
        if (guesses === undefined) {
          const trees = (options.seeds ?? []).flatMap((seed) => {
            const tree = acceptCandidate(seed, { ...seedAccept, effectiveMaxSize: undefined });
            return tree === null ? [] : [tree];
          });
          guesses = await evaluateNodes(
            trees,
            trees.map(() => defaultParameters(names.length)),
            createSeededRng(effectiveSeed).fork('guesses'),
            env,
            1
          );
        }
        const found = guesses;
        immigrate(() => found, evolution.fractionReplacedGuesses);
      }
    };

    const report = (): SearchProgress => {
      const { front, ...aligned } = hallOfFame.front();
      return {
        status: 'fitted',
        evaluations,
        generation,
        temperature,
        front,
        parameterNames: names,
        ...aligned,
        selected: pickSelected(front, options.modelSelection, options.bestLossFactor),
      };
    };

    if (restored === undefined) {
      const trees = initialTrees(
        initGrammar,
        options.seeds,
        Math.min(populationSize * populations, budget),
        seedAccept
      );
      if (trees.length === 0 && budget >= 1) {
        throw new RangeError('searchScalars: the grammar admits no tree');
      }

      // The initial trees are dealt round-robin, so every island gets a share of the small
      // ones. An island that would get none (fewer trees than islands) is dropped.
      for (let index = 0; index < populations; index += 1) {
        const mine = trees.filter((_, t) => t % populations === index);
        if (mine.length === 0) {
          continue;
        }
        // One island draws from the 'population' stream, which is what makes
        // `populations: 1` the same search as M13a.
        const rng = options.rng.fork(multiIsland ? `island:${index}` : 'population');
        const population = await evaluateNodes(
          mine,
          mine.map(() => defaultParameters(names.length)),
          rng,
          env
        );
        evaluations += population.length;
        for (const ind of population) {
          hallOfFame.add(ind);
          parsimony?.frequency.record(ind.complexity);
        }
        islands.push({ rng, population });
      }

      const initProgress = report();
      noteEarlyStop(initProgress.front);
      yield initProgress;

      // Between-generation checks: an abort or a met early-stop bound ends the run
      // on the progress just yielded; no further generation starts.
      const firstStop = betweenGenerations();
      if (firstStop !== null) {
        return resultWith(firstStop);
      }
    } else if (
      !migratedAfterLastGen &&
      evaluations < budget &&
      (maxIterations === undefined || generation < maxIterations)
    ) {
      // Complete the migration that the checkpointed run skipped at its final generation boundary.
      await migrate();
      migratedAfterLastGen = true;
    }

    islands.forEach((island, index) => {
      if (!regularized) {
        if (island.savedPlugins !== undefined) {
          throw new RangeError(
            "searchScalars: resumeFrom is from a search with evolution: 'regularized'"
          );
        }
        return;
      }
      island.hooks = evolution.plugins.map((plugin) => {
        const hooks = plugin.createHooks({
          island: index,
          mutations: schedule,
          maxSize: options.grammar.maxSize,
          search: searchKey,
          rng: island.rng,
        });
        const saved = island.savedPlugins?.[plugin.name];
        if (saved !== undefined) hooks.restore?.(structuredClone(saved));
        return hooks;
      });
    });

    /** One mutation of `parent` that the grammar accepts, or `null`. */
    const propose = (
      mutation: AbstractMutation,
      parent: EvaluatedIndividual,
      rng: SeededRng,
      context: ScalarMutationContext,
      accept: AcceptContext
    ): Proposal | null => {
      const candidate = applyMutation(mutation, genotype, parent.node, rng, context);
      if (candidate === null) return null;
      const { parameters = parent.parameters } = candidate;
      const node = acceptCandidate(candidate.node, { ...accept, parameters });
      return node === null ? null : { node, parameters };
    };
    /** The cycles of one generation of regularized evolution on one island. */
    const evolveIsland = (
      island: Island,
      islandBudget: number,
      base: ScalarMutationContext,
      accept: AcceptContext,
      on: EvaluationEnv
    ): Promise<RegularizedOutcome> =>
      evolveRegularized({
        population: island.population,
        rng: island.rng,
        schedule,
        hooks: island.hooks ?? [],
        cycles: cyclesPerGeneration,
        tournamentSize,
        tournamentP,
        crossoverProbability,
        mutationAttempts,
        skipMutationFailures,
        maxSize: base.grammar.maxSize,
        featureCount: options.grammar.variables.length + (options.grammar.parameters?.length ?? 0),
        budget: islandBudget,
        costOf: memberCost,
        mutate: (mutation, parent, population, constantScale) =>
          propose(
            mutation,
            parent,
            island.rng,
            {
              ...base,
              temperature: constantScale,
              search: searchAccess(population, parent.parameters, on),
            },
            accept
          ),
        crossover: (left: EvolvedMember, right: EvolvedMember) => {
          const crossed = genotype.crossover(left.node, right.node, island.rng, base);
          if (crossed === null) return null;
          const { parameters } = left;
          const node = acceptCandidate(crossed, { ...accept, parameters });
          return node === null ? null : { node, parameters };
        },
        evaluate: async ({ node, parameters }) =>
          (await evaluateNodes([node], [Float64Array.from(parameters)], island.rng, on, 0))[0]!,
      });
    /**
     * The end of a generation of regularized evolution: merges constants, then refits
     * each tree with probability `optimizeProbability`. Not counted as evaluations.
     */
    const polishIsland = async (
      island: Island,
      accept: AcceptContext,
      on: EvaluationEnv,
      found: (ind: EvaluatedIndividual) => void
    ): Promise<void> => {
      const next: EvaluatedIndividual[] = [];
      for (const ind of island.population) {
        const { parameters } = ind;
        const merged = genotype.map(ind.node, (tree) => combineConstants(simplifyConstants(tree)));
        const changed =
          scalarCanonicalKey(merged) !== ind.key &&
          grammarAdmits({ ...accept, parameters }, merged);
        const refit = island.rng.next() < optimizeProbability;
        if (!changed && !refit) {
          next.push(ind);
          continue;
        }
        const node = changed ? merged : ind.node;
        const [better] = await evaluateNodes(
          [node],
          [Float64Array.from(parameters)],
          island.rng,
          on,
          refit ? 1 : 0
        );
        next.push(better!);
        found(better!);
      }
      island.population = next;
    };

    /** Scores the population of `island` again on the rows of `on`. */
    const rescore = async (
      population: readonly EvaluatedIndividual[],
      island: Island,
      on: EvaluationEnv
    ): Promise<EvaluatedIndividual[]> =>
      evaluateNodes(
        population.map(({ node }) => node),
        population.map(({ parameters }) => parameters),
        island.rng,
        on,
        0
      );

    let idleGenerations = 0;
    while (evaluations < budget && (maxIterations === undefined || generation < maxIterations)) {
      generation += 1;
      const genMaxSize = effectiveMaxSizeForGeneration(generation, warmupMaxSize);
      const genGrammar: ScalarGrammar =
        genMaxSize !== undefined && genMaxSize < options.grammar.maxSize
          ? { ...options.grammar, maxSize: genMaxSize }
          : options.grammar;
      const mutationCtx: ScalarMutationContext = {
        grammar: genGrammar,
        perturbationFactor: options.perturbationFactor ?? DEFAULT_PERTURBATION_FACTOR,
        temperature,
        negateProbability: evolution.negateProbability,
      };
      const evaluationsBefore = evaluations;
      const genAcceptBase: AcceptContext = {
        ...seedAccept,
        effectiveMaxSize: genMaxSize,
      };

      const genEnv = breedingEnv(generation, effectiveSeed);
      /** The best trees on the batch by island and complexity; they wait for all rows. */
      const batchBest = islands.map(() => new Map<number, EvaluatedIndividual>());
      const recordFound = (ind: EvaluatedIndividual, island: number): void => {
        if (genEnv === env) {
          hallOfFame.add(ind);
          return;
        }
        const best = batchBest[island]!.get(ind.complexity);
        if (best === undefined || ind.loss < best.loss) batchBest[island]!.set(ind.complexity, ind);
      };
      if (genEnv !== env) {
        for (const island of islands) {
          island.population = await rescore(island.population, island, genEnv);
        }
      }

      if (regularized) {
        const outcomes = await Promise.all(
          islands.map((island, index) =>
            evolveIsland(
              island,
              Math.floor((budget - evaluations + islands.length - 1 - index) / islands.length),
              mutationCtx,
              genAcceptBase,
              genEnv
            )
          )
        );
        outcomes.forEach((outcome, i) => {
          evaluations += outcome.evaluations;
          for (const ind of outcome.accepted) recordFound(ind, i);
          islands[i]!.population = [...outcome.population];
        });
        for (const [i, island] of islands.entries()) {
          await polishIsland(island, genAcceptBase, genEnv, (ind) => recordFound(ind, i));
        }
      }
      for (
        let cycle = 0;
        !regularized && cycle < cyclesPerGeneration && evaluations < budget;
        cycle += 1
      ) {
        // The offspring counts depend only on the budget arithmetic, never on a score:
        // every island takes `populationSize` offspring until the budget runs out. They
        // are fixed up front so every island can breed here, in island-index order, and
        // then score at the same time. Each island breeds from its own population with
        // its own rng, so the draws match the sequential schedule.
        const batches: {
          island: Island;
          nodes: ScalarNode[];
          inherited: Float64Array[];
          pendingComplexities: number[];
        }[] = [];
        let remaining = budget - evaluations;
        for (const island of islands) {
          const offspringCount = Math.min(populationSize, remaining);
          if (offspringCount <= 0) {
            break;
          }
          remaining -= offspringCount;
          const nodes: ScalarNode[] = [];
          const inherited: Float64Array[] = [];
          const pending: number[] = [];
          for (let i = 0; i < offspringCount; i += 1) {
            const parent = tournamentSelect(
              island.population,
              island.rng,
              tournamentSize,
              tournamentP,
              parsimony,
              constantParsimony,
              lossScale
            );
            let child: ScalarNode | null = null;
            // Probability 0 skips the coin so the island stream matches today's
            // mutation-only order. A positive probability draws once per offspring.
            if (crossoverProbability > 0 && island.rng.next() < crossoverProbability) {
              const mate = tournamentSelect(
                island.population,
                island.rng,
                tournamentSize,
                tournamentP,
                parsimony,
                constantParsimony,
                lossScale
              );
              const crossed = genotype.crossover(parent.node, mate.node, island.rng, mutationCtx);
              if (crossed !== null) {
                child = acceptCandidate(crossed, {
                  ...genAcceptBase,
                  parameters: parent.parameters,
                });
              }
            }
            let { parameters } = parent;
            const context: ScalarMutationContext = {
              ...mutationCtx,
              search: searchAccess(island.population, parent.parameters, genEnv),
            };
            for (let attempt = 0; attempt < mutationAttempts && child === null; attempt += 1) {
              const mutation = hasOwnMutations
                ? mutationMix[drawWeighted(mixWeights, island.rng)]!
                : mutationMix[0]!;
              const candidate = propose(mutation, parent, island.rng, context, genAcceptBase);
              if (candidate !== null) ({ node: child, parameters } = candidate);
            }
            if (child === null && skipMutationFailures) {
              continue;
            }
            nodes.push(child ?? parent.node);
            inherited.push(new Float64Array(parameters));
            if (parsimony !== undefined) {
              const complexity = computeComplexity(nodes[nodes.length - 1]!);
              if (frequencyRecordTiming === 'per-offspring') {
                parsimony.frequency.record(complexity);
              } else {
                pending.push(complexity);
              }
            }
          }
          if (
            parsimony !== undefined &&
            frequencyRecordTiming === 'island-boundary' &&
            pending.length > 0
          ) {
            // Staged flush at the island boundary: the sequential schedule records an
            // island's offspring complexities only after that island finished breeding,
            // so its own later tournaments must not see them.
            for (const complexity of pending) {
              parsimony.frequency.record(complexity);
            }
          }
          batches.push({ island, nodes, inherited, pendingComplexities: pending });
        }
        // The islands' score calls overlap inside this process; each island keeps its
        // own rng, so the refit draws stay on the island's own stream.
        const scored = await Promise.all(
          batches.map((batch) =>
            evaluateNodes(batch.nodes, batch.inherited, batch.island.rng, genEnv)
          )
        );
        // One island at a time, in island-index order: hall updates and population
        // replacement. That order matches the sequential schedule for determinism;
        // the hall keeps one row per canonical key at add time, so equal losses across
        // islands rarely surface through front().
        for (let b = 0; b < batches.length; b += 1) {
          const offspring = scored[b]!;
          evaluations += offspring.length;
          for (const ind of offspring) {
            recordFound(ind, b);
          }
          if (parsimony !== undefined && frequencyRecordTiming === 'after-merge') {
            for (const complexity of batches[b]!.pendingComplexities) {
              parsimony.frequency.record(complexity);
            }
          }
          batches[b]!.island.population = truncateDistinct(
            [...batches[b]!.island.population, ...offspring],
            populationSize,
            constantParsimony
          );
        }
      }

      if (genEnv !== env) {
        for (const [i, island] of islands.entries()) {
          island.population = await rescore(island.population, island, env);
          const found = await rescore([...batchBest[i]!.values()], island, env);
          for (const ind of [...island.population, ...found]) hallOfFame.add(ind);
        }
      }

      if (evolution.plugins.length > 0) {
        const event = pluginEvent();
        for (const plugin of evolution.plugins) plugin.onGenerationEnd(event);
      }
      idleGenerations = evaluations === evaluationsBefore ? idleGenerations + 1 : 0;
      const genProgress = report();
      noteEarlyStop(genProgress.front);
      // After the last generation nothing breeds again, so migrating would change nothing.
      const hasMoreGenerations =
        evaluations < budget && (maxIterations === undefined || generation < maxIterations);
      if (hasMoreGenerations) {
        await migrate();
        migratedAfterLastGen = true;
      } else {
        migratedAfterLastGen = false;
      }
      if (annealing) {
        temperature *= evolution.annealingDecay;
      }

      yield genProgress;
      // A microtask never lets a timer callback run, so AbortSignal.timeout could not fire. Yield
      // to the macrotask queue, at most once per MACROTASK_YIELD_MS of work.
      if (performance.now() - lastMacrotask >= MACROTASK_YIELD_MS) {
        await yieldToMacrotask();
        lastMacrotask = performance.now();
      } else {
        await Promise.resolve();
      }
      const stop = betweenGenerations();
      if (stop !== null) {
        return resultWith(stop);
      }
      if (idleGenerations >= STALL_GENERATIONS) {
        return resultWith('stalled');
      }
    }

    const stopReason: ScalarSearchStopReason =
      evaluations >= budget
        ? candidatesBind
          ? 'max-candidates'
          : 'max-evaluations'
        : 'max-iterations';
    return resultWith(stopReason);
  } finally {
    // A generator that is closed early lands here too, so no worker outlives its search.
    await ownedPool?.terminate();
  }
}

/**
 * Problem input for {@link runScalarSearch}: like {@link ScalarSearchProblem},
 * but `columns` may be a record keyed by variable name instead of the aligned
 * array `searchScalars` requires.
 */
export interface ScalarSearchRunProblem extends Omit<ScalarSearchProblem, 'columns'> {
  /**
   * One column per variable. Either the aligned array `searchScalars` takes, or a
   * record keyed by the names in `variables`; the wrapper reads a record in
   * `variables` order to build that array. A name without an entry throws
   * `RangeError`. A column whose length differs from `observed.length` throws
   * `RangeError` from `searchScalars` as usual.
   */
  readonly columns: readonly Float64Array[] | Readonly<Record<string, Float64Array>>;
}

/**
 * Options for {@link runScalarSearch}: {@link ScalarSearchOptions} with `rng`
 * optional — exactly one of `seed` and `rng` must be set (unless `resumeFrom` is provided).
 */
export type ScalarSearchRunOptions = Omit<ScalarSearchOptions, 'rng'> & {
  /** Seed for a fresh {@link createSeededRng}; required when `rng` and `resumeFrom` are omitted. */
  readonly seed?: number;
  /** Caller-owned random stream; required when `seed` and `resumeFrom` are omitted, never advanced. */
  readonly rng?: SeededRng;
};

const RUN_OPTION_KEY_MAP: Record<keyof ScalarSearchRunOptions, true> = {
  grammar: true,
  rng: true,
  seed: true,
  populationSize: true,
  tournamentSize: true,
  tournamentP: true,
  optimizeProbability: true,
  loss: true,
  lossFunction: true,
  lossFunctionExpression: true,
  lossReduction: true,
  lossScale: true,
  rowWeights: true,
  invalidRows: true,
  complexityWeights: true,
  complexityOf: true,
  fit: true,
  crossoverProbability: true,
  simplify: true,
  dimensions: true,
  maxEvaluations: true,
  maxCandidates: true,
  iterations: true,
  seeds: true,
  perturbationFactor: true,
  modelSelection: true,
  populations: true,
  cyclesPerGeneration: true,
  frequencyRecordTiming: true,
  fractionReplaced: true,
  annealing: true,
  initialTemperature: true,
  parsimony: true,
  adaptiveParsimony: true,
  adaptiveParsimonyScaling: true,
  parallel: true,
  signal: true,
  earlyStop: true,
  warmupMaxSize: true,
  bestLossFactor: true,
  maxWallClockMs: true,
  huberDelta: true,
  resumeFrom: true,
  mutationWeights: true,
  mutations: true,
  defaultMutations: true,
  mutateConstantNegateProbability: true,
  mutationAttempts: true,
  skipMutationFailures: true,
  topn: true,
  hofMigration: true,
  fractionReplacedHof: true,
  fractionReplacedGuesses: true,
  annealingDecay: true,
  evolution: true,
  plugins: true,
  defaultPlugins: true,
  expressionSpec: true,
  precision: true,
  batching: true,
};
const RUN_OPTION_KEYS: readonly string[] = Object.keys(RUN_OPTION_KEY_MAP);

/**
 * Consume {@link searchScalars} to its final {@link ScalarSearchResult} (SR-16).
 * A thin wrapper: when `seed` is set and `rng` is omitted it builds
 * {@link createSeededRng}(seed) and passes that; when both are set, or neither
 * is (without `resumeFrom`), it throws `RangeError`. A `columns` record is read in
 * `variables` order. It does not reimplement any search behavior, so every documented
 * default and the seed-7 pin hold unchanged.
 *
 * @throws {RangeError} `seed` and `rng` are both set, neither is set, a variable
 * has no entry in `columns`, `bestLossFactor` is non-finite, or any check
 * {@link searchScalars} itself performs fails.
 */
export async function runScalarSearch(
  problem: ScalarSearchRunProblem,
  options: ScalarSearchRunOptions
): Promise<ScalarSearchResult> {
  _onlyKeys('runScalarSearch', options, RUN_OPTION_KEYS, RangeError);
  const { seed, rng } = options;
  if (seed !== undefined && rng !== undefined) {
    throw new RangeError('runScalarSearch: pass seed or rng, not both');
  }
  let resolvedRng: SeededRng;
  if (rng !== undefined) {
    resolvedRng = rng;
  } else if (seed !== undefined) {
    resolvedRng = createSeededRng(seed);
  } else if (options.resumeFrom !== undefined) {
    const resumeSeed =
      isDataPlainObject(options.resumeFrom) && typeof options.resumeFrom.seed === 'number'
        ? options.resumeFrom.seed
        : 0;
    resolvedRng = createSeededRng(resumeSeed);
  } else {
    throw new RangeError('runScalarSearch: one of seed or rng is required');
  }
  if (options.bestLossFactor !== undefined && !Number.isFinite(options.bestLossFactor)) {
    throw new RangeError(
      `runScalarSearch: bestLossFactor must be a finite number, got ${String(options.bestLossFactor)}`
    );
  }
  let columns: readonly Float64Array[];
  if (Array.isArray(problem.columns)) {
    columns = problem.columns as readonly Float64Array[];
  } else {
    const record = problem.columns as Readonly<Record<string, Float64Array>>;
    columns = problem.variables.map((name) => {
      const column = record[name];
      if (!(column instanceof Float64Array)) {
        throw new RangeError(`runScalarSearch: columns has no Float64Array for variable '${name}'`);
      }
      return column;
    });
  }
  const { seed: _seed, rng: _rng, ...rest } = options;
  const iterator = searchScalars({ ...problem, columns }, { ...rest, rng: resolvedRng });
  let next = await iterator.next();
  while (!next.done) {
    next = await iterator.next();
  }
  return next.value;
}
