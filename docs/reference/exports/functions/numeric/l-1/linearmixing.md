# linearmixing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
linearmixing(F: (x: number[]) => number[], xin: readonly number[], opts?: NonlinSolverOptions & { fullOutput?: false }): number[]
linearmixing(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions & { fullOutput: true }): OptimizeResult
linearmixing(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions = {}): number[] | OptimizeResult
```

**See Also:** [`anderson`](../a/anderson.md) · [`broyden1`](../b-1/broyden1.md) · [`broyden2`](../b-1/broyden2.md) · [`diagbroyden`](../d/diagbroyden.md) · [`excitingmixing`](../e/excitingmixing.md) · [`newtonKrylov`](../n/newtonKrylov.md) · [`rootResult`](../r-1/rootResult.md)
<!-- END GENERATED -->

Scalar linear mixing root finder (SciPy `linearmixing`).

## Details

- `linearmixing(F, xin)` solves `F(x) = 0` by fixed-point iteration against a scalar Jacobian `alpha * I`, the cheapest mixing when all coordinates converge at similar rates and no curvature information is wanted.
- The shared options match [`broyden1`](../b-1/broyden1.md): `fTol`/`tol` (default `6e-6`), `maxIter`, `alpha` (the mixing rate, default `0.5`-ish), `lineSearch` and `fullOutput`.

## Examples

### Basic Examples

```ts
linearmixing((x) => [2 * x[0] - 4, 3 * x[1] - 6], [0, 0], { fTol: 1e-12 }); // => [2, 2]
```

## See Also

[`excitingmixing`](../e/excitingmixing.md) tunes per coordinate, [`diagbroyden`](../d/diagbroyden.md) updates diagonally, and [`broyden1`](../b-1/broyden1.md) carries the rank-1 memory.
