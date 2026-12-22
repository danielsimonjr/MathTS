# Scalar search reference

MathTS ships a **ScalarNode** toolkit: build trees with `createScalarBuilder` (`number`, `symbol`, `op`, `call`). `ln` lowers to natural `log`; `log` lowers to `log10`. A formula string is rejected at the builder. This page records the public surface, Pareto scoring and selection, mutation weights, the ScalarNode bridge conventions, non-goals, and two extension pins (expression nodes and autodiff).

## Export surface

| Area          | Home                                                                                                                               | Exports                                                                                                                                                                                                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structure     | `expression/src/scalar-tree/scalar-structure.ts`                                                                                   | `forEachScalar`, `mapScalar`, `scalarSize`, `scalarDepth`, `scalarComplexity`, `scalarSymbols`, `scalarCanonical`, `scalarCanonicalKey`, `scalarEquals`, `ScalarComplexityWeights`                                                                                                                                                                                                    |
| Batch and fit | `functions/src/scalar/scalar-compile.ts`, `functions/src/scalar/fit-scalar.ts`                                                     | `compileScalar`, `compileScalarGradient`, `compileScalarVariableGradient`, `evalDiffTreeArray`, `fitScalarParameters`                                                                                                                                                                                                                                                                 |
| Losses        | `functions/src/scalar/scalar-losses.ts`                                                                                            | `l2DistLoss`, `l1DistLoss`, `huberLoss`, `lpDistLoss`, `epsilonInsLoss`, `l1EpsilonInsLoss`, `l2EpsilonInsLoss`, `logCoshLoss`, `logitDistLoss`, `periodicLoss`, `quantileLoss`, `hingeLoss`, `l1HingeLoss`, `l2HingeLoss`, `smoothedL1HingeLoss`, `modifiedHuberLoss`, `perceptronLoss`, `expLoss`, `sigmoidLoss`, `dwdMarginLoss`, `l2MarginLoss`, `logitMarginLoss`, `zeroOneLoss` |
| Bridge        | `functions/src/scalar/scalar-node-bridge.ts`                                                                                       | `scalarToNode`, `nodeToScalar`, `simplifyScalar`, `scalarToTex`                                                                                                                                                                                                                                                                                                                       |
| Front         | `functions/src/scalar/pareto-front.ts`, `functions/src/support/front-export.ts`, `functions/src/scalar/scalar-export.ts`           | `paretoFront`, `scoreFront`, `selectFrontModel`, `frontToLatexTable`, `frontToJson`, `frontToCsv`, `parseEquationCsv`, `toJsSource`, `toSympySource`, `toJaxSource`, `sympy2jax`, `toTorchSource`, `sympy2torch`, `toTensorFlowGraph`, `toOnnxGraph`                                                                                                                                  |
| Compare       | `functions/src/scalar/numeric-equivalence.ts`                                                                                      | `numericallyEquivalent` (`consistent` is evidence, not proof)                                                                                                                                                                                                                                                                                                                         |
| Dimension     | `functions` scalar-dimension modules, `core/src/types/unit/si-dimension-vector.ts`                                                 | `inferScalarDimension`, `solveParameterDimensions`, `unitToRationalDimension`, `SiDimensionVector` of seven `Fraction`s in BIPM order `[L, M, T, I, Θ, N, J]`                                                                                                                                                                                                                         |
| Search        | `expression/src/scalar-tree/scalar-enumerate.ts`, `functions/src/scalar/scalar-mutate.ts`, `functions/src/scalar/scalar-search.ts` | `enumerateScalars`, the mutation operators, `searchScalars` (with `resumeFrom` / `SearchCheckpoint`), `runScalarSearch`                                                                                                                                                                                                                                                               |
| Estimator     | `functions/src/scalar/scalar-regressor.ts`, `functions/src/scalar/scalar-logger.ts`, `functions/src/scalar/scalar-extensions.ts`   | `SymbolicRegressor`, `MultitargetSymbolicRegressor`, `StructuredLoggerSpec`, `TensorBoardLoggerSpec`, `extendOperators`, `extractExtraMappings`, `createBreakConnectionMutation`, `createFormConnectionMutation`                                                                                                                                                                      |
| Units         | `core/src/types/unit/unit-table.ts`, `Unit.ts`                                                                                     | Supplementary units and spellings in the unit table (`nat`, `percent`, `ppm`, `ppb`, `d` as day, `Angstrom`, cycle rates, exact scales, the ISO 80000 solidus). Storage `bit` stays 8 per byte, not an information bit of `ln2` nat                                                                                                                                                   |

`searchScalars` is the shipped evolutionary driver over `ScalarNode` trees; it is not extended here. The expansion contract is [`docs/archive/plans/SYMBOLIC_REGRESSION_EXPANSION_PLAN.md`](../archive/plans/SYMBOLIC_REGRESSION_EXPANSION_PLAN.md). This page stays the record of the shipped surface.

## Running a search

The walkthrough below fits the planted law `x^2 + x` from 20 samples on `[-1, 1]`. The tree is built with `createScalarBuilder` (a formula string is rejected), the data column is generated from that same tree, and `runScalarSearch` consumes the search to its final result. This is the same problem, grammar, seed, and budget as the recorded pin in `functions/tests/scalar/scalar-search.test.ts` (`PINNED_ROWS`).

```ts
import {
  createScalarBuilder,
  scalarCanonicalKey,
  type ScalarGrammar,
} from '@danielsimonjr/mathts-expression';
import { compileScalar, runScalarSearch } from '@danielsimonjr/mathts-functions';

const b = createScalarBuilder();
const law = b.op('+', [b.op('*', [b.symbol('x'), b.symbol('x')]), b.symbol('x')]);
const xs = new Float64Array(20);
for (let i = 0; i < 20; i += 1) xs[i] = -1 + (2 * i) / 19;

const problem = {
  variables: ['x'],
  columns: { x: xs },
  observed: compileScalar(law, { variables: ['x'] }).evaluate([xs]).values,
};

const grammar: ScalarGrammar = {
  variables: ['x'],
  binary: ['+', '*', '^'],
  unary: [],
  literals: [1],
  maxSize: 7,
};

const result = await runScalarSearch(problem, {
  grammar,
  seed: 7,
  populationSize: 8,
  tournamentSize: 4,
  maxEvaluations: 120,
});

for (const row of result.front) {
  console.log(row.complexity, row.loss, scalarCanonicalKey(row.item));
}
```

The pinned configuration prints three rows, ordered by ascending complexity:

```text
1 4.870097681877825 {"k":"s","v":"x"}
5 6.317050217590134e-32 {"k":"*","a":[{"k":"+","a":[{"k":"n","v":"1"},{"k":"s","v":"x"}]},{"k":"s","v":"x"}]}
7 0 {"k":"+","a":[{"k":"^","b":{"k":"s","v":"x"},"e":{"k":"n","v":"2"}},{"k":"s","v":"x"}]}
```

What the result fields mean here:

- **`front`** is the Pareto front of the hall of fame: the best loss found at each reported complexity, ordered by ascending complexity. Each row's `loss` is the ranking loss (`'l2'`, the sum of squared errors, here) of that tree on `observed`, with the parameter values behind the loss in `result.fittedParameters`. The complexity-7 row is the planted law itself with loss `0`. The complexity-5 row `(x+1)·x` is algebraically the same law but has a different `scalarCanonicalKey` than `x²+x` (SR-8 hall dedup keys on canonical form, not on numeric equality), so both rows can appear on the front; complexity 5 is the best finite loss at that complexity.
- **`stopReason`** is `'max-evaluations'` when the run exhausted the budget — 120 evaluations here, initial population included. It is `'max-candidates'` when the `maxCandidates` cap binds first, `'max-iterations'` when `iterations` binds first, `'early-stop'` when an `earlyStop` streak was met, `'time-limit'` when `maxWallClockMs` elapsed, and `'cancelled'` when a `signal` aborted the run.
- **`seed`** echoes the seed the search ran with (`7`). The same seed, problem, and options reproduce the front event by event, because the search draws only from forks of `options.rng` (here the fresh `createSeededRng(seed)` that `runScalarSearch` builds) and never advances that stream in place.

A `consistent` verdict from `numericallyEquivalent` — comparing the discovered front row against a candidate law over sampled rows — is **evidence, not proof**; it does not certify symbolic equality.

Options omitted above take the values in the defaults table already on this page (the `searchScalars` defaults under [Mutation weights](#mutation-weights)): population 27, tournament 15, `tournamentP` 0.982, `loss` `'l2'`, and so on. The example sets `populationSize` and `tournamentSize` only to match the recorded pin, not because they are recommended.

`examples/scalar-search.ts` runs this same search; see the examples README for how to run it.

## Grammar `admit`

`admit` is an optional predicate on `ScalarGrammar`. `enumerateScalars` already drops trees `admit` rejects. `searchScalars` applies the same check to seeds and to mutation offspring: `scalarGrammarAccepts`, then `grammar.admit(node)` when `admit` is set. A rejected seed is skipped, as a seed that fails the grammar is skipped. A rejected child is a failed mutation attempt and counts toward the existing 10 attempts. `scalarGrammarAccepts` does not call `admit`. Mutation operators still return a tree the grammar structure accepts; the search applies `admit`. `admitMonotone` is left to enumeration; the search does not reimplement pool pruning.

`admit` must be a pure function of the node. The search does not copy it. A predicate that reads a clock or a random stream makes the run unreproducible. When `admit` is omitted, the seed-7 pin is unchanged.

Formula strings are not accepted. `searchScalars` takes a `ScalarNode` tree and a `ScalarGrammar`. The caller supplies the `admit` predicate, for example the UPT `validate` hook. `scalarToTex` is the printable form of a tree. Omitting `dimensions` does not need a symbol newer than `searchScalars` itself.

## Pareto scores and model selection

Definitions match `functions/src/scalar/pareto-front.ts`.

**`scoreFront`** walks the array in the order given. It does not sort and it does not drop rows. The first row always scores `0`. On the `'log'` scale (default), each later row with `loss > 0` scores `-Math.log(loss / previousLoss) / (complexity - previousComplexity)`, and `loss <= 0` scores `+Infinity`. On the `'linear'` scale (PySR's `loss_scale="linear"`), each later row scores `(previousLoss - loss) / (complexity - previousComplexity)` (`-dLoss / dComplexity`), which supports zero and negative losses without mapping `<= 0` to `+Infinity`. A zero complexity gap is IEEE division (`NaN` or an infinity); there is no special case. Any other `lossScale` throws `ParetoFrontError`. `searchScalars` and `runScalarSearch` accept `lossScale?: 'log' | 'linear'` (default `'log'`), forwarding it to `scoreFront` and switching adaptive parsimony to linear cost (`cost + scaling * share`) when `'linear'` so negative losses remain ordered cleanly.

**`selectFrontModel`** defaults to `best` with factor `1.5` (the `bestLossFactor` option). `accuracy` is the minimum loss. `score` is the maximum score. `best` keeps rows with `loss <= bestLossFactor * min(loss)` and then takes the maximum score. If every score is `null`, `score` and `best` both fall back to `accuracy`. A mix of `null` and numeric scores throws. Ties: lower complexity, then the earlier input index. `NaN` is worse than every other score, including `-Infinity`. The return value is the same object as the chosen row. A `bestLossFactor` in `(0, 1)` can throw `ParetoFrontError` mid-run when that filter keeps no row; `1` is the safe lower boundary.

## Mutation weights

`DEFAULT_MUTATION_WEIGHTS` in `functions/src/scalar/scalar-mutate.ts` keeps these numbers. Draw order is the module-internal `MUTATION_DRAW_ORDER` (not exported), the same as the object key order. Optimize and backsolve are omitted (weight 0).

| Operator            | Weight     |
| ------------------- | ---------- |
| `rotateTree`        | `4.26`     |
| `addNode`           | `2.47`     |
| `deleteNode`        | `0.87`     |
| `mutateOperator`    | `0.293`    |
| `identity`          | `0.273`    |
| `swapOperands`      | `0.198`    |
| `mutateFeature`     | `0.1`      |
| `mutateConstant`    | `0.0346`   |
| `insertNode`        | `0.0112`   |
| `simplifyConstants` | `0.00209`  |
| `randomizeTree`     | `0.000502` |

The negation probability on perturbed constants is `MUTATE_CONSTANT_NEGATE_PROBABILITY` (`0.00743`).

`searchScalars` defaults in `functions/src/scalar/scalar-search.ts`: `populationSize` 27, `tournamentSize` 15, `tournamentP` 0.982, `crossoverProbability` 0, `loss` `'l2'`, `lossReduction` `'sum'`, `lossScale` `'log'`, `cyclesPerGeneration` 1, `fractionReplaced` 0.00036, annealing `initialTemperature` 3.17 decaying by 0.995 each generation, constant `parsimony` 0, `adaptiveParsimonyScaling` 1040, migrant pool 12, frequency window 100000.

## Opt-in SI dimension filter (SR-9)

`dimensions` is optional. Omitted: no dimension walk and the seed-7 pin is unchanged. Set: after the grammar check (and any simplification) and before the score, the tree that will be scored is checked against `target`.

- `symbols` binds variable and parameter names to a seven-`Fraction` `RationalDimension`. Omitted names are solver unknowns for parameters and `unknown-symbol` for variables.
- With a non-empty fitted parameter list, the check is `solveParameterDimensions`; an empty `problem.parameters` array forces infer mode even when the grammar lists parameters. Otherwise the check is `inferScalarDimension`. In both modes the root dimension must equal `target`.
- Violations (`add-mismatch`, `transcendental-arg-not-dimensionless`, `non-literal-exponent-on-dimensional-base`, `unknown-symbol`) and an `inconsistent` solve score `Infinity` (still an evaluation, never in the hall) when `dimensions.penalty` is omitted.
- `penalty` (`dimensional_constraint_penalty`) is an optional finite number `>= 0`. When omitted, violations are hard-rejected (`+Infinity`). When set, violating trees are still evaluated and kept with soft penalized loss `loss + penalty` (matching SymbolicRegression.jl's additive penalty; non-number throws `TypeError`, negative or non-finite throws `RangeError`).
- `onUnderdetermined` defaults to `'keep'`: underdetermined parameter dimensions (for example `x^p` with free exponent `p`) are scored normally. `'reject'` scores `Infinity` (or adds `penalty` when `penalty` is set). Grammar parameters that do not appear in the tree are not counted as underdetermined.
- `unitToRationalDimension(unitName)` maps a unit string through the existing `Unit` table. Angle and solid-angle units map to a dimensionless 7-vector; `bit` and `byte` throw `UnitParseError` because information dimensions are not in the SI base tuple. `unitName` must be a string.
- Before the first yield, `dimensions` is copied into a frozen snapshot; `symbols` must be a plain data object (same rules as `complexityWeights`).

## Opt-in ranking loss and custom objectives

`loss` defaults to `'l2'` and accepts:

- **Distance / regression losses** (functions of `r = pred - obs`, matching LossFunctions.jl / PySR 2.7.3): `'l2'` (`l2DistLoss()`), `'l1'` (`l1DistLoss()`), `'huber'` (`huberLoss(delta)` / `{ name: 'huber', delta }`, standard LossFunctions.jl `0.5 * r^2` inside `|r| <= delta` and `delta * (|r| - 0.5 * delta)` outside, default `delta = 1` or `huberDelta`), `'lp'` (`lpDistLoss(p)` / `{ name: 'lp', p }`, `p > 0`, default `2`), `'epsilon-ins'` / `'l1-epsilon-ins'` (`epsilonInsLoss(eps)` / `l1EpsilonInsLoss(eps)` / `{ name: 'epsilon-ins', eps }`, `eps > 0`, default `1`), `'l2-epsilon-ins'` (`l2EpsilonInsLoss(eps)` / `{ name: 'l2-epsilon-ins', eps }`, `eps > 0`, default `1`), `'log-cosh'` (`logCoshLoss()`), `'logit-dist'` (`logitDistLoss()`), `'periodic'` (`periodicLoss(c)` / `{ name: 'periodic', c }`, `c > 0`, default `1`), and `'quantile'` (`quantileLoss(tau)` / `{ name: 'quantile', tau }`, `tau` in `(0, 1)`, default `0.5`).
- **Binary-classification margin losses** (functions of `a = obs * pred` for targets `obs` in `{-1, +1}`): `'hinge'` / `'l1-hinge'` (`hingeLoss()` / `l1HingeLoss()`), `'l2-hinge'` (`l2HingeLoss()`), `'smoothed-l1-hinge'` (`smoothedL1HingeLoss(gamma)` / `{ name: 'smoothed-l1-hinge', gamma }`, `gamma > 0`, default `1`), `'modified-huber'` (`modifiedHuberLoss()`), `'perceptron'` (`perceptronLoss()`), `'exp'` (`expLoss()`), `'sigmoid'` (`sigmoidLoss()`), `'dwd-margin'` (`dwdMarginLoss(q)` / `{ name: 'dwd-margin', q }`, `q > 0`, default `1`), `'l2-margin'` (`l2MarginLoss()`), `'logit-margin'` (`logitMarginLoss()`), and `'zero-one'` (`zeroOneLoss()`). Margin losses validate upfront that every positively weighted target in `observed` is `-1` or `+1` and throw `RangeError` otherwise. Because `ZeroOneLoss` is piecewise constant (non-differentiable), `fitScalarParameters` and `searchScalars` automatically default it to derivative-free `'nelder-mead'` and reject `'lm'` and `'bfgs'` with `RangeError`.
- **Custom elementwise loss function:** `(pred: number, obs: number, weight: number) => number`, accepted by both `fitScalarParameters` and `searchScalars` / `runScalarSearch`. Because JavaScript closures cannot cross worker threads, combining a custom elementwise loss with `parallel` throws `RangeError` upfront.
- **Full-objective hooks (`lossFunction` and `lossFunctionExpression`):** mutually exclusive with `loss` and with each other (and incompatible with `parallel`), replacing the batch loss ranker entirely. `lossFunction(node, dataset)` receives the candidate `ScalarNode` and a `ScalarObjectiveDataset` (`variables`, `columns`, `observed`, `weights`, `parameters`, `parameterValues`, `evaluate(paramValues?)`). `lossFunctionExpression(expr, dataset)` receives a `ScalarObjectiveExpression` (`node`, `complexity`, `canonicalKey`, `compile()`, `toExpressionNode()`, `toTex()`). When parameters are present, full-objective refits optimize the custom objective directly via bounded/unbounded Nelder-Mead (`fit.algorithm: 'lm'` or `'bfgs'` requires an elementwise loss).

`lossReduction` is `'sum' | 'mean'` and defaults to `'sum'`. `'sum'` sums per-row weighted losses (preserving the seed-7 pin); `'mean'` divides the sum by the total weight of valid rows (or valid row count when unweighted), scaling both the fitted loss and the hall/front loss consistently across `scoreFront` and `adaptiveParsimony`.

`rowWeights`, when set, is a `Float64Array` of length `observed.length` whose entries are finite and `>= 0`. A zero weight drops that row. The comparison that keeps a refit (`fitted.loss < loss`) scores both sides with the active objective. Omitted `loss`, `lossReduction`, `lossScale`, and `rowWeights` leave the seed-7 pin unchanged.

Under `invalidRows: 'penalize'` the ranker adds `INVALID_ROW_PENALTY` times each invalid positive-weight row on top of that loss; the fitter’s reported loss does not include those rows. That penalty is not a second loss name. Callers who need a holdout (UPT discovery) keep it outside this function.

## Hall dedup (SR-8)

The hall keeps one evaluated tree per `scalarCanonicalKey` at add time: smaller ranking cost (`loss + parsimony * complexity`, or raw `loss` when `parsimony` is 0), then smaller stored complexity, then the one recorded first; a better same-key arrival evicts the older survivor and frees its complexity slot when that slot held only the evicted tree. Elitist truncation in the population (`truncateDistinct`) already keeps one tree per key with the same ranking-cost-first order. The reported front is the Pareto set of the best raw loss per complexity among those stored trees. Complexity weights without constant parsimony change reported complexity only, not which duplicate survives.

`invalidRows` is `'reject' | 'penalize'` and defaults to `'reject'`, today's `+Infinity` on any invalid row, so such a tree never enters the hall. `'penalize'` scores `INVALID_ROW_PENALTY` (`1e8`) times each invalid row that has positive weight, plus the chosen `loss` on the valid rows; a zero-weight row is dropped on both sides, so it is neither penalized nor scored. A tree with no valid row reports the penalty times the number of positively weighted rows (with uniform weights that is `observed.length`). The penalty is absolute, not scaled to the target, so very large-magnitude targets can outrank trees that are invalid on every row. The ranker adds that sum on top of the valid-row loss; the fitter's reported `loss` counts only valid rows and, under LM, squares the frozen invalid-row residual — the objectives differ. Refit acceptance compares the pre-refit rank and the refit with the same ranking function (`fitted.loss < loss` after both are scored on the problem). Under `'penalize'`, the advisory refit still runs when no row is valid (SR-4's try/catch discards a fit that throws `no valid rows to fit`). Omitted `invalidRows` leaves the seed-7 pin unchanged.

## Opt-in crossover

`crossoverProbability` is in `[0, 1]` and defaults to `0`. At `0` (or when omitted) the offspring loop does not draw a coin, so the island random stream matches a mutation-only search and the seed-7 pin is unchanged. Above `0`, each offspring draws a coin on that island's stream. On success the search draws a second parent with the same tournament, calls `crossoverSubtrees`, and keeps the child when it is non-null and the grammar (including `admit`) accepts it. On failure it falls through to the existing mutation attempts. The inherited parameter vector is the first parent's. `DEFAULT_MUTATION_WEIGHTS` and `crossoverSubtrees` are unchanged.

## Opt-in fit options

`fit` forwards refit knobs to `fitScalarParameters`; the values are not reimplemented. `fit.algorithm` is `'lm' | 'bfgs' | 'nelder-mead'`. An omitted field is today's call: `restarts` 2, `maxIterations` 8, unbounded `maxEvaluations`, `constants` `'named'`, no bounds, the fitter's default algorithm (`'lm'` for `'l2'`, `'bfgs'` otherwise), and `initial` set to the tree's inherited vector (ones at the initial population). `fit.constants` is `'named' | 'all'` (default `'named'`): under `'named'`, only named parameters in `problem.parameters ?? grammar.parameters` are fitted and numeric literal leaves stay fixed unless perturbed by mutation; under `'all'`, every numeric literal leaf in the candidate tree is lifted into an independent temporary parameter initialized to its current numeric value, fitted jointly with any named parameters (preserving shared named parameters as shared parameters), and written back as finite numeric literal leaves when the refit improves the ranking loss and passes `grammar.admit` and `dimensions`. `fit.maxEvaluations` (and `FitScalarOptions.maxEvaluations` on `fitScalarParameters`) caps objective/residual evaluations across all attempts, restarts, and numerical Jacobian calls (positive integer `>= 1`, default unbounded); once reached, fitting stops immediately and returns the best finite feasible point evaluated so far. `bounds` is one `[lo, hi]` pair per parameter, endpoints finite or `±Infinity`, `lo <= hi`, length equal to the parameter count; `initial` must have that length and finite values. `fit` must be a plain object when set. Each bounds entry must be a two-element array. `fit.algorithm` `'lm'` requires `loss` `'l2'`. An invalid `fit.constants` or non-number `fit.maxEvaluations` throws `TypeError`, and a bad bound, length, algorithm, restart count, iteration count, out-of-range `maxEvaluations`, or start vector throws `RangeError` before the first yield. When bounds are set, every reported parameter vector is clamped into those bounds and rescored with the ranking loss. A refit that the fitter cannot run (`no valid rows to fit`) is discarded and the inherited vector is kept, like any other unfittable tree. Omitted `fit` leaves the seed-7 pin unchanged.

## Opt-in complexity weights and custom `complexityOf`

`complexityWeights` is a `ScalarComplexityWeights` (defined in `expression/src/scalar-tree/scalar-structure.ts`, exported by `@danielsimonjr/mathts-expression`): per-node weights with optional `op` (per `ScalarOperator`), `call` (per lowered name), `number`, and `symbol` (one number or a per-name record) fields; an omitted field weighs 1. The hall, the elitist-truncation complexity tie-break, constant `parsimony`, and adaptive parsimony's complexity key all call `scalarComplexity(node, weights)`. An omitted option, or `{}`, is today's node count, so the seed-7 pin is unchanged. Before the first yield the search normalizes caller weights into a frozen snapshot: the top level and every `op`, `call`, or per-name `symbol` record must be a plain data object (prototype `Object.prototype` or `null` — not `Map`, typed arrays, `Date`, or class instances). Each own key is read once with `Reflect.ownKeys`; non-enumerable own keys and accessor properties throw `RangeError`. Every weight that is set must be a finite number `>= 0`; weights that would make a tree of `grammar.maxSize` raw nodes sum to a non-finite value also throw before the first yield, rather than silently emptying the hall via `+Infinity` complexity. Zero weights are accepted — they are summed and `Math.round`ed like any other weight, and the front stays ordered by the resulting complexity; rounding can merge distinct trees into one hall slot. Hall dedup by canonical key uses loss first, not weighted complexity. An explicitly `undefined` data property is the omitted weight. Keys on nested records must use lowered call names (`ln` is stored as `log`); keys with no matching node kind are kept but ignored at scoring time. `grammar.maxSize` limits raw node count in the grammar, not weighted complexity. The weights change no loss and no random draw: with the same seed, a weighted run equals itself event by event and equals a parallel run of itself.

`complexityOf` is an optional `(node: ScalarNode) => number` hook (mutually exclusive with `complexityWeights`; setting both throws `RangeError` before the first yield, and a non-function throws `TypeError`). When set, every site that reads complexity — the hall of fame, Pareto front ordering, elitist truncation tie-break, constant `parsimony`, adaptive parsimony, and `earlyStop.when` — routes through `complexityOf(node)`. Each call must return a finite number `>= 0` (`TypeError` for non-numbers, `RangeError` for non-finite or negative values; `-0` is normalized to `0`). `grammar.maxSize` and `warmupMaxSize` still bound raw node count (`scalarSize`). `complexityOf` must be a pure function of the node for deterministic runs.

## Constant parsimony, iterations, cycles per generation, and `maxSize` warm-up

`parsimony` is an optional finite number `>= 0` (default `0`; non-number throws `TypeError`, negative or non-finite throws `RangeError`). When positive, ranking adds `parsimony * complexity` to finite losses in tournament selection (and as the base cost under `adaptiveParsimony`: `log(max(loss + parsimony * complexity, Number.MIN_VALUE)) + scaling * share`), elitist population/migration truncation, and same-key hall survival. Reported `ScoredCandidate.loss` values on the front are always the raw unpenalized loss. Default `0` leaves the seed-7 pin bit-identical.

`iterations` is an optional finite integer `>= 1` capping outer evolution generations after the initial population (non-number throws `TypeError`, out-of-range throws `RangeError`). `maxEvaluations` becomes optional when `iterations` is set; omitting both throws `RangeError`. Each generation runs `cyclesPerGeneration` (finite integer `>= 1`, default `1`) offspring batches per island before migrating, decaying annealing temperature, checking `earlyStop`, and yielding a progress event. An uncapped run with enough initial trees performs `(1 + iterations * cyclesPerGeneration) * populations * populationSize` evaluations and yields `1 + iterations` progress events, ending with `stopReason: 'max-iterations'` when `iterations` binds before `maxEvaluations` or `maxCandidates`.

`warmupMaxSize` is an optional `ScalarWarmupMaxSizeOptions` (`{ generations: number; startSize?: number }`; plain object, validated and frozen before the first yield). When set, the effective raw-node size cap starts at `startSize` (default `Math.min(3, Math.floor(grammar.maxSize))`, must be an integer in `[1, grammar.maxSize]`) for the initial population (generation 0) and ramps linearly over `generations` (integer `>= 1`) evolution generations to `grammar.maxSize`: `Math.floor(startSize + (targetMaxSize - startSize) * Math.min(1, generation / generations))`. The cap is enforced on initial enumeration, seeds, mutations, crossover, and simplification through `scalarGrammarAccepts(grammar, node, effectiveMaxSize)` (which clamps to `Math.min(grammar.maxSize, effectiveMaxSize)`). Omitted `warmupMaxSize` leaves the seed-7 pin unchanged.

## Opt-in simplify before scoring

`simplify` is `'off' | 'constants' | 'algebraic'` and defaults to `'off'`: neither simplifier runs, and the seed-7 pin is unchanged. `'constants'` runs `simplifyConstants` on each seed and each bred offspring before the grammar check and the score; `'algebraic'` runs `simplifyScalar` (the expression `simplify` through the scalar bridge). Simplification runs once per seed or bred offspring, before the refit coin, so the scored tree is the tree whose parameters are fitted. When `simplifyScalar` throws `ScalarBuildError` or `RangeError`, or its result fails the grammar (including `admit`), or it would change the valid/invalid pattern or values on a positively weighted row relative to the original, the tree keeps its unsimplified shape. A fold to a non-finite constant is refused by `simplifyConstants`, which also keeps the original. `grammar.literals` is a sampling pool for `randomizeTree`, not a whitelist of allowed numeric nodes. Trees that come out of `enumerateScalars` are not simplified. Simplification draws no random numbers, but different accepted trees can change how many mutation attempts succeed, so a run with `simplify` on may diverge from `'off'`; two runs that share the same `simplify` mode and seed still match. Progress event count stays budget-driven (`maxEvaluations`). When the simplified tree’s canonical key differs, `admit` sees that folded tree first; a no-op fold (same key) is checked once. `ScalarSearchResult.simplifyFallbacks` counts how often the unsimplified tree was kept for the reasons above. The reported complexity is the stored (simplified) tree’s, under `complexityWeights` when those are set. Algebraic simplification at seed 7 can drop the exact loss-0 `x^2+x` hall row when a folded `(x+1)*x` shares its key at another complexity; that is an open limitation of `simplify:'algebraic'` (the run never evaluates a zero-loss `x^2+x` tree), not something SR-8 hall dedup fixes. Algebraic simplification costs milliseconds per tree, so the option stays off by default, and this page makes no speed claim (SR-11’s harness is the place for one).

## Cancel and optional early stop (SR-15)

`signal` is an optional `AbortSignal` and defaults to omitted (no cancellation; the seed-7 pin is unchanged). The search checks it before the initial population and between generations — never in the middle of a random draw or a scored batch. Already aborted before the first yield, the result carries an empty front, `evaluations: 0`, and `stopReason: 'cancelled'`. Aborted after a yield, the generator returns the last progress as the result with `stopReason: 'cancelled'` and does not start another generation; a generation that was already breeding and scoring runs to completion first. When `signal` and `earlyStop` both apply on the same between-generation check, `'cancelled'` wins. `ScalarSearchStopReason` gains `'cancelled'`. A pool the search owns is still terminated on a cancel (as on every exit); a `pool` passed through `parallel` stays the caller's.

`earlyStop` is an optional `ScalarEarlyStopOptions` (`{ loss?: number; generations?: number; when?: (loss: number, complexity: number) => boolean }`) and defaults to omitted (the search runs to `'max-evaluations'`, `'max-candidates'`, or `'max-iterations'`). At least one of `loss` or `when` must be set; `generations` defaults to `1`. After each generation (the initial population included), the Pareto-front rows of the hall of fame are inspected in ascending complexity order: a row satisfies the rule when `(loss === undefined || row.loss <= loss)` and `(when === undefined || when(row.loss, row.complexity) === true)`. Once satisfied for `generations` consecutive generations, the search yields that generation's progress and returns `stopReason: 'early-stop'`. The legacy two-field form `{ loss, generations }` continues to work identically: on the `x^2 + x` problem with the default population of 27, `{ loss: 1e-10, generations: 1 }` stops at 27 evaluations because the law is in the initial population. The bound is checked only between generations (after each yield); when the streak is met, the run ends on that check, not after the budget is exhausted. A non-plain object, empty object, unknown key, non-finite `loss`, or out-of-range `generations` throws `RangeError`, and a non-number `loss`/`generations` or non-function `when` throws `TypeError`, before the first yield (including when the signal is already aborted). The validated `earlyStop` object is frozen for the run so caller mutation cannot change the rule mid-search.

## ScalarNode ↔ expression Node

`scalarToNode` / `nodeToScalar` live in `functions/src/scalar/scalar-node-bridge.ts`. All operator names, bridge targets, and custom TeX formatters come from the unified scalar operator registry (`expression/src/scalar-tree/scalar-operators.ts`, aligned with `SCALAR_FUNCTION_LOWERING`), so the builder, enumerator, structure helpers, evaluator, tape/gradient compilers, dimensional analyzer, and expression bridge cannot drift apart. A round trip keeps `scalarCanonicalKey`. Natural `log` becomes expression `log(x)`; `log10` stays `log10(x)`. Unary minus is `(-1)*x`. `ParenthesisNode` unwraps; any other node type, including `ConditionalNode`, throws `ScalarBuildError`. `simplifyScalar` does not round-trip through a formula string; `a/(b/c)` and `a·c/b`, and `a·a` and `a²`, share keys after simplify. The pin is `functions/tests/scalar/scalar-node-bridge.test.ts`.

## Unified operator registry and smooth / safe `*_abs` operators (#1645)

Built-in scalar operators live in one registry (`SCALAR_OPERATORS`, `SCALAR_UNARY_OPERATORS`, `SCALAR_BINARY_OPERATORS`, `getScalarOperator`, `getScalarUnaryOperator`, `getScalarBinaryOperator`, `hasScalarUnaryOperator`, `hasScalarBinaryOperator` in `@danielsimonjr/mathts-expression`; lookup helpers re-exported from `@danielsimonjr/mathts-functions`). Each entry holds `name`, `arity`, `evaluate`, exact analytical `gradient` (or `gradientLeft`/`gradientRight`), `tex`, SI `dimension` rule, AST `bridge` target, and default `complexity` weight (`1`).

- **Unary smooth & algebraic operators (complexity 2 with one leaf):** `inv` (`1/x`, dim `×-1`), `square` (`x²`, dim `×2`), `cube` (`x³`, dim `×3`), `cbrt` (`∛x`, dim `×1/3`), `neg` (`-x`, preserves dim), `asin`, `acos`, `asinh`, `acosh`, `atanh`, `erf`, `erfc`, `gamma`, `log1p` (all dimensionless/transcendental). `DUAL_UNARY_RULES` in `@danielsimonjr/mathts-core` includes exact rules for `cube`, `erf`, `erfc`, and `gamma` (`γ(x)·ψ(x)`).
- **Safe `*_abs` operators (PySR 2.7.3 / SymbolicRegression.jl conventions):** unary `sqrt_abs(x) = √|x|` (dim `×1/2`), `log_abs(x) = ln|x|`, `log2_abs(x) = log₂|x|`, `log10_abs(x) = log₁₀|x|`, `log1p_abs(x) = ln(|x|+1)`, `acosh_abs(x) = arcosh(|x|+1)` (all dimensionless), and binary `pow_abs(x, y) = |x|^y` (in `ScalarOperator` / `ScalarGrammar.binary`, exact arity 2, same power dimension rule as `^`).
- **`scalarToTex`** merges registry LaTeX handlers (e.g. `\sqrt{\left| x\right|}`, `\ln\left(\left| x\right|+1\right)`, `{\left| x\right|}^{ y}`) beneath caller `StringOptions.handler` overrides while preserving exact `MathNode.toTex` output for existing operators.
- **Default grammar & seed-7 invariance:** `SCALAR_FUNCTIONS` preserves its original 14 names first in legacy order and appends the 20 new unary names; grammars remain explicit, leaving the seed-7 pin bit-identical.

`compileScalarGradient`'s row `valid` mask matches `compileScalar` (primal rows only). Non-finite parameter partials store `NaN` in `grad` without dropping the row; `fitScalarParameters` scores on that primal mask and treats non-finite Jacobian entries as a failed optimizer step.

`compileScalarVariableGradient` and `evalDiffTreeArray` share the same forward-mode register tape to compute exact analytical partial derivatives with respect to input variables (`grad[r * nVars + v] = ∂f/∂variables[v]`, or a single column when `evalDiffTreeArray` receives a 0-based `direction` index).

## Checkpointed resume (`SearchCheckpoint` and `warmStart`)

`SeededRng` (`@danielsimonjr/mathts-core`) exposes `getState()`, `serialize()`, `restore(state)`, and `createSeededRngFromState(state)` to capture and restore Mulberry32 stream state (including cached Box–Muller spares and `fork` seeds) without changing a bit of the default PRNG stream.

Every `ScalarSearchResult` includes a JSON-safe `checkpoint: SearchCheckpoint` snapshot containing island populations, hall of fame, RNG states, annealing temperature, generation, evaluations, and adaptive-parsimony frequencies (with non-finite losses encoded as `'Infinity' | '-Infinity' | 'NaN'`). Passing that checkpoint back via `searchScalars(..., { resumeFrom })` or `runScalarSearch(..., { resumeFrom })` validates every `ScalarNode` through `createScalarBuilder().from(...)` and resumes evolution bit-for-bit identically to an uninterrupted run for the same seed.

## `SymbolicRegressor`, persistence, monitoring, and exports (#1653)

`SymbolicRegressor` and `MultitargetSymbolicRegressor` (`functions/src/scalar/scalar-regressor.ts`) provide a scikit-learn / PySR style estimator layer over `searchScalars`:

- **Fit, predict, gradient, and score:** `fit(X, y, opts?)` accepts 2D row-major arrays, 1D `Float64Array`, named column records, or `{ columns, variables }`; supports `selectionMask` (`selectionMask_`), `expressionSpec` (`expressionSpec_`), `warmStart: true`, `runId` (`runId_`), `outputDirectory` (`outputDirectory_`), and `printPrecision`. `predict(X, rowIndex?)` evaluates the selected or indexed Pareto-front row with its fitted parameters; `predictGradient(X, rowIndex?)` computes exact input-feature gradients (zero on masked-out features); `score(X, y, rowIndex?)` computes $R^2 = 1 - SS_{\text{res}} / SS_{\text{tot}}$ over valid predictions (`1` on exact constant targets, `0` on inexact constant targets, `NaN` when all predictions are invalid). `MultitargetSymbolicRegressor` fits one estimator per column of `Y` (`nout_ >= 1`) and computes uniform-average multi-output $R^2$.
- **Browser-safe persistence:** `toJSON()` / `serialize()` / `SymbolicRegressor.fromJSON()` / `SymbolicRegressor.fromFile()`, `getEquationFile()` (`frontToCsv` / `parseEquationCsv` in `Complexity,Loss,Equation` format), and optional `FrontJsonOptions` on `frontToJson` (`includeNodes`, `fittedParameters`, `variables`, `parameterNames`, `includeEquation`, `precision`) persist models without `node:fs`, `eval`, or `new Function`. Every loaded `ScalarNode` is validated via `createScalarBuilder().from(...)`, rejecting formula strings and hostile ASTs with `ScalarBuildError`. An optional `RegressorStorageAdapter` (`{ writeText, readText? }`) connects any host filesystem or browser storage backend.
- **Loggers and tracing:** `AbstractLoggerSpec`, `StructuredLoggerSpec`, and `TensorBoardLoggerSpec` record per-generation scalar metrics (`loss/best`, `complexity/best`, `search/evaluations`, `search/pareto_front_size`, `search/temperature`) in memory or via callbacks. Setting `useTracing: true` records per-generation `TracingRecord` snapshots on `trace_` (`getTraceJsonl()`).
- **Code and graph exports:** `toJsSource` (strictly `Math.*`, never executed by the library), `toSympySource`, `toJaxSource` / `sympy2jax` / `regressor.jax()`, `toTorchSource` / `sympy2torch` / `regressor.pytorch()`, `toTensorFlowGraph` / `regressor.toTfjsGraph()` (`tfjs-graph-model-ir`), and `toOnnxGraph` / `regressor.toOnnxGraph()` (`onnx-json-ir`, opset 18, zero runtime dependencies) all honor `printPrecision` and `extra*Mappings`. `extendOperators` / `extractExtraMappings` build extended operator catalogs without mutating `DEFAULT_BINARY_OPERATORS` or `DEFAULT_UNARY_OPERATORS`, and `createBreakConnectionMutation` / `createFormConnectionMutation` construct validated graph-mutation descriptors.

## Non-goals

- **`Tensor` is unit-free.** Rank-N tensors carry no SI dimensional analysis. Scalar SI inference (`inferScalarDimension`, `solveParameterDimensions`) applies to `ScalarNode` only. MathTS does not add a `UnitTensor` or tensor-level unit checking.
- **Numerical agreement is not proof.** `numericallyEquivalent` and a `consistent` verdict from sampled rows are evidence only; they do not certify symbolic equality.
- **No embedded foreign runtime for search.** Evolution stays in-tree (`searchScalars`, `enumerateScalars`, mutation operators). MathTS does not ship or require another language’s symbolic-regression package.

## Expression node extension

`createNode({ mathWithTransform })` returns a base class meant to be subclassed for custom AST nodes. A minimal child-plus-tag node exercises `isNode`, `forEach`, `map`, `traverse`, `clone`, `toJSON`, and `_toString`. The regression pin is `expression/tests/node/node-extension.test.ts`.

## Autodiff and heterogeneous forward ops

`Tape.record` stores input ids, an output size, and a backward closure. The forward op may run in pure JS, on a worker pool, or through a WASM kernel; the tape does not inspect that choice. The pin is `autograd/tests/ad-wasm-interop.test.ts`. `TapedTensor` already includes `matmul` (batched, rank at least 2) along with the elementwise ops.
