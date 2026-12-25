# diagbroyden

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
diagbroyden(F: (x: number[]) => number[], xin: readonly number[], opts?: NonlinSolverOptions & { fullOutput?: false }): number[]
diagbroyden(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions & { fullOutput: true }): OptimizeResult
diagbroyden(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions = {}): number[] | OptimizeResult
```

**See Also:** [`anderson`](../a/anderson.md) · [`broyden1`](../b-1/broyden1.md) · [`broyden2`](../b-1/broyden2.md) · [`excitingmixing`](../e/excitingmixing.md) · [`linearmixing`](../l-1/linearmixing.md) · [`newtonKrylov`](../n/newtonKrylov.md) · [`rootResult`](../r-1/rootResult.md)
<!-- END GENERATED -->

Root of a nonlinear system by diagonal Broyden approximation.

## Details

- `diagbroyden(F, xin)` solves `F(x) = 0` with a Jacobian restricted to its diagonal entries, updated independently per coordinate from the secant pairs; it is the cheapest of the quasi-Newton mixings and suits nearly separable systems.
- The options match [`broyden1`](../b-1/broyden1.md): `fTol`/`tol` (default `6e-6`), `maxIter`, `alpha`, `lineSearch` and `fullOutput`.
- The initial diagonal derives from the residual-to-state norm ratio when `alpha` is omitted.

## Examples

### Basic Examples

A separable linear system solves in place:

```ts
diagbroyden((x) => [2 * x[0] - 4, 3 * x[1] - 6], [0, 0], { fTol: 1e-12 }); // => [2, 2]
```

## See Also

[`broyden1`](../b-1/broyden1.md) and [`broyden2`](../b-1/broyden2.md) carry the full rank-1 updates, [`linearmixing`](../l-1/linearmixing.md) shares the diagonal idea with scalar steps, and [`excitingmixing`](../e/excitingmixing.md) tunes it per coordinate.
