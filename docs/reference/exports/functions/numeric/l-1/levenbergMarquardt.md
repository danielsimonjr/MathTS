# levenbergMarquardt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/local-optimizers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/local-optimizers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
levenbergMarquardt(residual: (x: number[]) => number[], initial: readonly number[] | VectorMatrix, opts?: LMOptions): LMResult
levenbergMarquardt(residual: (x: UnitInstance[]) => readonly NumericOrUnit[], initial: readonly UnitInstance[], opts?: UnitLMOptions): UnitLMResult
levenbergMarquardt(residual: (x: NumericOrUnit[]) => readonly NumericOrUnit[], initial: NumericOrUnitVector, opts?: UnitLMOptions): UnitLMResult
levenbergMarquardt(residual: (x: never) => unknown, initial: readonly number[] | VectorMatrix | NumericOrUnitVector, opts: LMOptions | UnitLMOptions = {}): LMResult | UnitLMResult
```

**See Also:** [`gradientDescent`](../g-h/gradientDescent.md) · [`nelderMead`](../n/nelderMead.md)
<!-- END GENERATED -->

Levenberg-Marquardt nonlinear least squares.

## Details

- `levenbergMarquardt(fun, x0, opts?)` minimizes `||fun(x)||_2^2` for the residual vector map with the damped-Gauss method: the step solves `(J^T J + lambda diag) d = -J^T r`, lambda adapting on each trial step.
- The result `{ x, residualNorm, iterations, converged }` reports the fit; `opts.tol`, `opts.maxIter` and lambda bounds are the usual knobs.
- The method suits ill-conditioned residual systems where pure Gauss-Newton stalls.

## Examples

### Basic Examples

```ts
const r = levenbergMarquardt((x) => [x[0] - 1], [0]);
r.x; // => [1]
r.converged; // => true
```

## See Also

[`lsqnonlin`](../l-2/lsqnonlin.md) exposes the same core as one selectable method, and [`curveFit`](../c-2/curveFit.md) wraps it for model fitting.
