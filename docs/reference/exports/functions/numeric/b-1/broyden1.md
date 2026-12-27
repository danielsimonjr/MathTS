# broyden1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
broyden1(F: (x: number[]) => number[], xin: readonly number[], opts?: NonlinSolverOptions & { fullOutput?: false }): number[]
broyden1(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions & { fullOutput: true }): OptimizeResult
broyden1(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions = {}): number[] | OptimizeResult
```

**See Also:** [`anderson`](../a/anderson.md) · [`broyden2`](broyden2.md) · [`diagbroyden`](../d/diagbroyden.md) · [`excitingmixing`](../e/excitingmixing.md) · [`linearmixing`](../l-1/linearmixing.md) · [`newtonKrylov`](../n/newtonKrylov.md) · [`rootResult`](../r-1/rootResult.md)
<!-- END GENERATED -->

Root of a nonlinear system by Good Broyden's first (rank-1 Jacobian) approximation.

## Details

- `broyden1(F, xin)` solves `F(x) = 0` with a quasi-Newton iteration whose forward Jacobian approximation `B` is updated by the Good Broyden rank-1 correction `B += (df - B dx) dx^T / (dx^T dx)`, with its exact inverse maintained by Sherman-Morrison updates.
- The shared options match `scipy.optimize.broyden1`: `fTol`/`tol` (default `6e-6`) on `max |F(x)|`, `maxIter` (default `max(200, 100 n)`), `alpha` (initial Jacobian scale), `lineSearch` (`'armijo'` default or `'none'`), and `fullOutput: true` for the result object instead of the solution vector.
- One residual evaluation per iteration keeps this among the cheapest quasi-Newton solvers for moderate systems.

## Examples

### Basic Examples

```ts
broyden1((x) => [2 * x[0] - 4, 3 * x[1] - 6], [0, 0], { fTol: 1e-12 }); // => [2, 2]
```

### Properties and Relations

`broyden2` updates the inverse Jacobian instead of the Jacobian:

```ts
broyden2((x) => [2 * x[0] - 4, 3 * x[1] - 6], [0, 0], { fTol: 1e-12 }); // => [2, 2]
```

## See Also

[`broyden2`](broyden2.md), [`anderson`](../a/anderson.md) and [`diagbroyden`](../d/diagbroyden.md) are the sibling quasi-Newton mixings, and [`fsolve`](../f-2/fsolve.md) dispatches the family from one entry point.
