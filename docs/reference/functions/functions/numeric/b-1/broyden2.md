# broyden2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
broyden2(F: (x: number[]) => number[], xin: readonly number[], opts?: NonlinSolverOptions & { fullOutput?: false }): number[]
broyden2(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions & { fullOutput: true }): OptimizeResult
broyden2(F: (x: number[]) => number[], xin: readonly number[], opts: NonlinSolverOptions = {}): number[] | OptimizeResult
```

**See Also:** [`anderson`](../a/anderson.md) · [`broyden1`](broyden1.md) · [`diagbroyden`](../d/diagbroyden.md) · [`excitingmixing`](../e/excitingmixing.md) · [`linearmixing`](../l-1/linearmixing.md) · [`newtonKrylov`](../n/newtonKrylov.md) · [`rootResult`](../r-1/rootResult.md)
<!-- END GENERATED -->

Root of a nonlinear system by Bad Broyden's second (rank-1 inverse Jacobian) approximation.

## Details

- `broyden2(F, xin)` solves `F(x) = 0`, updating its inverse-Jacobian approximation with the Bad Broyden rank-1 correction so each step solves `B df ≈ dx` directly without a Sherman-Morrison update; this matches `scipy.optimize.broyden2`.
- The options and result shapes match [`broyden1`](broyden1.md): `fTol`/`tol` (default `6e-6`), `maxIter`, `alpha`, `lineSearch`, and `fullOutput: true`.

## Examples

### Basic Examples

A diagonal linear system has the exact root, found directly:

```ts
broyden2((x) => [2 * x[0] - 4, 3 * x[1] - 6], [0, 0], { fTol: 1e-12 }); // => [2, 2]
```

### Properties and Relations

Good Broyden's first method solves the same system through the forward Jacobian:

```ts
broyden1((x) => [2 * x[0] - 4, 3 * x[1] - 6], [0, 0], { fTol: 1e-12 }); // => [2, 2]
```

## See Also

[`broyden1`](broyden1.md) is the forward-Jacobian sibling, [`anderson`](../a/anderson.md) accelerates least-squares mixing instead, and [`newtonKrylov`](../n/newtonKrylov.md) scales to Jacobian-free systems.
