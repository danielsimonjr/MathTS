# parametricConvexOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/convex-optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/convex-optimization.ts)

**Surfaces:** functions export

**Usage**

```ts
parametricConvexOptimization(family: (...parameters: number[]) => ConvexProblem): ParametricConvexSolution
```

**Aliases:** `ParametricConvexOptimization`

**See Also:** [`convexOptimization`](../c-1/convexOptimization.md) · [`robustConvexOptimization`](../r-1/robustConvexOptimization.md)
<!-- END GENERATED -->

Parametric convex optimization (Wolfram `ParametricConvexOptimization`).

## Details

- `parametricConvexOptimization(family)` takes the problem-builder function `(params) => problem` and returns a solution map: calling it with parameter values builds and solves that member, and consecutive calls warm-start from the previous solution when it lies inside the domain.
- The result of each call carries `x`, `fun`, `success`, `status`, the constraint `residual`, the multipliers and `nit`; the map also exposes the value gradient by the envelope theorem.

## Examples

### Basic Examples

Minimize `(x - a)^2` under `x <= b`, solved across parameters:

```ts
const solve = parametricConvexOptimization((a, b) => ({
  objective: (x) => (x[0] - a) ** 2,
  x0: [0],
  ub: [b],
}));
solve(0, 1).x; // => [0]
```

## See Also

[`convexOptimization`](../c-1/convexOptimization.md) solves one member, and [`robustConvexOptimization`](../r-1/robustConvexOptimization.md) hedges the parameters instead.
