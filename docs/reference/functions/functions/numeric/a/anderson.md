# anderson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
anderson(F: (x: number[]) => number[], xin: readonly number[], opts?: AndersonOptions & { fullOutput?: false }): number[]
anderson(F: (x: number[]) => number[], xin: readonly number[], opts: AndersonOptions & { fullOutput: true }): OptimizeResult
anderson(F: (x: number[]) => number[], xin: readonly number[], opts: AndersonOptions = {}): number[] | OptimizeResult
```

**See Also:** [`broyden1`](../b-1/broyden1.md) · [`broyden2`](../b-1/broyden2.md) · [`diagbroyden`](../d/diagbroyden.md) · [`excitingmixing`](../e/excitingmixing.md) · [`linearmixing`](../l-1/linearmixing.md) · [`newtonKrylov`](../n/newtonKrylov.md) · [`rootResult`](../r-1/rootResult.md)
<!-- END GENERATED -->

Root of a nonlinear system by Anderson mixing (DIIS acceleration).

## Details

- `anderson(F, xin)` solves `F(x) = 0` for a vector `xin` of the same length as the residual, using fixed-point iteration accelerated by an Anderson (DIIS) least-squares mixing of the last `M` residuals.
- `options.M` (default `5`) sets the history size and `options.w0` (default `0.01`) regularizes the mixing weights.
- Shared options match `scipy.optimize.anderson`: `fTol` or `tol` stops at `max |F(x)|` below the tolerance (default `6e-6`), `maxIter` (default `max(200, 100 n)`) bounds iterations, `alpha` scales the initial inverse Jacobian, `lineSearch` selects `'armijo'` (default) or `'none'`, and `fullOutput: true` returns an `{ x, fun, nit, success }` style result object instead of the solution vector.
- Anderson mixing suits nonlinear systems where Jacobian evaluations are expensive but residual smoothing with a short memory works.

## Examples

### Basic Examples

Solve the system that has the solution `(2, 1)`:

```ts
const x = anderson((x) => [x[0] + x[1] - 3, x[0] * x[1] - 2], [1, 1], { fTol: 1e-12 });
x; // => [2, 1]
```

With `fullOutput: true`, the run report carries the final residual, the iteration count and the success flag:

```ts
const r = anderson((x) => [x[0] + x[1] - 3, x[0] * x[1] - 2], [1, 1], {
  fTol: 1e-12,
  fullOutput: true,
});
r.success; // => true
r.fun; // => 1.3766765505351941e-14
r.nit >= 1; // => true
```

## See Also

[`broyden1`](../b-1/broyden1.md) and [`broyden2`](../b-1/broyden2.md) are the rank-1 Broyden alternatives, [`diagbroyden`](../d/diagbroyden.md), [`linearmixing`](../l-1/linearmixing.md) and [`excitingmixing`](../e/excitingmixing.md) are cheaper diagonal mixings, and [`newtonKrylov`](../n/newtonKrylov.md) handles larger systems.
