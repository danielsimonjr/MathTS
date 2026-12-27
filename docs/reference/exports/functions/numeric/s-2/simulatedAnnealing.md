# simulatedAnnealing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/global-optimizers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/global-optimizers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
simulatedAnnealing(f: (x: number[]) => number, initial: OptimizerPoint, opts: SimulatedAnnealingOptions = {}): GlobalOptimizeResult
```

<!-- END GENERATED -->

Simulated annealing with bounded Gaussian steps and polish.

## Details

- `simulatedAnnealing(f, x0, opts?)` cools the temperature `T0 -> tol`, stepping each coordinate with a Gaussian kernel whose standard deviation scales as `0.1 (T / T0)` times the bound width (`max(1, |x_i|)` unbounded); unless `polish: false`, a bounded Nelder-Mead then refines the best point.
- `converged` holds only when the schedule finished below `tol` AND the polish stopped on its own tolerance; `opts.bundleSize`, `opts.bundleLimit`, `opts.maxIter`, the seed and the optional `bounds` complete the knobs.

## Examples

### Basic Examples

A displaced parabola from the unit guess:

```ts
simulatedAnnealing((x) => (x[0] - 3) ** 2, [0], { seed: 7 }).x; // => [3.000000000000547]
```

## See Also

[`simulannealbnd`](../s-1/simulannealbnd.md) is the MATLAB-named bounded form, and [`basinhopping`](../b-1/basinhopping.md) hops locally instead of cooling.
