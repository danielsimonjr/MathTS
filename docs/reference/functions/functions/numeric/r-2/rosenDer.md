# rosenDer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/rosen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/rosen.ts)

**Surfaces:** functions export

**Usage**

```ts
rosenDer(x: readonly number[] | Float64Array): number[]
```

**See Also:** [`rosen`](rosen.md) · [`rosenHess`](rosenHess.md) · [`rosenHessProd`](rosenHessProd.md)
<!-- END GENERATED -->

Gradient of the Rosenbrock function.

## Details

- `rosenDer([x, y])` returns the analytic gradient `[-400 x (y - x^2) - 2 (1 - x), 200 (y - x^2)]` — no finite differences.

## Examples

### Basic Examples

```ts
rosenDer([1, 2]); // => [-400, 200]
```

## See Also

[`rosen`](rosen.md) evaluates the function, [`rosenHess`](rosenHess.md) stacks second derivatives, and [`gradientDescent`](../g-h/gradientDescent.md) consumes gradients.
