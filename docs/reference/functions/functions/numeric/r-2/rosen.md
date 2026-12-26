# rosen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/rosen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/rosen.ts)

**Surfaces:** functions export

**Usage**

```ts
rosen(x: readonly number[] | Float64Array): number
```

**See Also:** [`rosenDer`](rosenDer.md) · [`rosenHess`](rosenHess.md) · [`rosenHessProd`](rosenHessProd.md)
<!-- END GENERATED -->

Rosenbrock banana-valley objective.

## Details

- `rosen([x, y])` evaluates `100 (y - x^2)^2 + (1 - x)^2`, whose narrow curved valley is the standing test of line searches and trust regions; the minimum sits at `(1, 1)` with value `0`.

## Examples

### Basic Examples

At `(1, 2)` the valley wall dominates:

```ts
rosen([1, 2]); // => 100
```

## See Also

[`rosenDer`](rosenDer.md) and [`rosenHess`](rosenHess.md) give its derivatives, and the line-search solvers chase this valley in their test suites.
