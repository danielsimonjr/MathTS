# minerr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/least-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/least-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
minerr(equations: ((x: number[]) => number[]) | ReadonlyArray<(x: number[]) => number>, guess: readonly number[], opts: SolveBlockOptions = {}): MinerrResult
```

**See Also:** [`curveFit`](../c-2/curveFit.md) · [`leastSquaresNonlinear`](../l-1/leastSquaresNonlinear.md) · [`lsqLinear`](../l-1/lsqLinear.md) · [`lsqcurvefit`](../l-1/lsqcurvefit.md) · [`lsqlin`](../l-1/lsqlin.md) · [`lsqnonlin`](../l-2/lsqnonlin.md)
<!-- END GENERATED -->

Mathcad Minerr least-squares solver.

## Details

- `minerr(equations, guess, opts?)` minimizes the sum of squares of the equation residuals `F(x)` — a vector map or an array of scalar equations — subject to the inequalities `opts.ineq` and box `opts.bounds`, always returning the best approximation even when no exact root exists.
- The result `{ x, err, residuals, iterations, converged }` reports the solution, the residual norm and convergence; `opts.tol` (default `1e-8`) and `opts.maxIter` bound the loop.

## Examples

### Basic Examples

An overdetermined pair settles at the least-squares compromise:

```ts
minerr([(x) => x[0] - 1, (x) => x[0] - 3], [0]).x; // => [1.999999999926035]
```

## See Also

[`minimizeConstrained`](minimizeConstrained.md) optimizes objectives instead of residuals, and [`find`](../../../core/types/a-f/find.md) is the strict system solver of the same block.
