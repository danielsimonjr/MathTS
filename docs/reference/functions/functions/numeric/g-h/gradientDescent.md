# gradientDescent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/local-optimizers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/local-optimizers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gradientDescent(f: (x: number[]) => number, initial: readonly number[] | VectorMatrix, opts: { grad?: (x: number[]) => number[]; rate?: number; maxIter?: number; tol?: number } = {}): OptimizeResult
```

**See Also:** [`levenbergMarquardt`](../l-1/levenbergMarquardt.md) · [`nelderMead`](../n/nelderMead.md)
<!-- END GENERATED -->

First-order gradient-descent minimization with backtracking.

## Details

- `gradientDescent(f, x0, opts?)` iterates against the gradient with a backtracking Armijo line search from the initial rate `opts.rate` (default `0.1`), stopping when the gradient norm is under `opts.tol` (default `1e-8`) or after `opts.maxIter` (default `10000`) steps.
- `opts.grad` supplies an analytic gradient; the default evaluates a central difference with the constant step `1e-6`, which is not the machine-precision-scaled step `bfgs` uses.
- The result is an `OptimizeResult`; convergence is slow by design compared with quasi-Newton methods.

## Examples

### Basic Examples

```ts
const r = gradientDescent((x) => x[0] * x[0] + 2 * x[1] * x[1], [3, 4]);
r.x; // => [4.553130215574512e-9, 2.5927666107744945e-20]
r.iterations; // => 91
```

## See Also

[`bfgs`](../b-1/bfgs.md) accelerates with curvature, and [`fminunc`](../f-2/fminunc.md) runs the full family.
