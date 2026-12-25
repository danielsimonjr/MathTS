# differentialEvolution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/evolution-strategies.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/evolution-strategies.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
differentialEvolution(f: (x: number[]) => number, bounds: OptimizerBounds | SearchBounds, opts: DifferentialEvolutionOptions = {}): GlobalOptimizeResult
```

<!-- END GENERATED -->

Minimization by differential evolution (SciPy `differential_evolution`).

## Details

- `differentialEvolution(f, bounds, opts?)` evolves a population of candidate vectors over the finite box with mutation strategies (`rand1`, `best1`, `currenttobest1`, ...), crossover and selection, returning the best member under the SciPy field names `{ x, fx, fun, success, message, nit, nfev }` plus the older aliases `iterations` and `evaluations`.
- A non-finite objective counts as `+Infinity`, so infeasible regions lose against every feasible member; `opts` carries the strategy, polynomial-mutation settings, constraints, `integrality`, `init`, `x0`, `atol`, `updating`, `callback` and the seed.
- An unknown option such as `workers` throws a `TypeError`.

## Examples

### Basic Examples

```ts
differentialEvolution((x) => (x[0] - 2) ** 2, [[0, 3]]).x; // => [1.9999999839937945]
```

## See Also

[`dualAnnealing`](dualAnnealing.md) anneals instead of evolving, `evolutionStrategies` runs the Gaussian adaptation variant, and [`direct`](direct.md) is the deterministic partition search.
