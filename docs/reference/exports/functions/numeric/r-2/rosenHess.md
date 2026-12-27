# rosenHess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/rosen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/rosen.ts)

**Surfaces:** functions export

**Usage**

```ts
rosenHess(x: readonly number[] | Float64Array): number[][]
```

**See Also:** [`rosen`](rosen.md) · [`rosenDer`](rosenDer.md) · [`rosenHessProd`](rosenHessProd.md)
<!-- END GENERATED -->

Hessian of the Rosenbrock function.

## Details

- `rosenHess([x, y])` returns the dense analytic Hessian of the banana function, whose condition grows along the curved valley.

## Examples

### Basic Examples

```ts
rosenHess([1, 2]); // => [[402, -400], [-400, 200]]
```

## See Also

[`rosen`](rosen.md) evaluates the function, and [`rosenHessProd`](rosenHessProd.md) carries the matrix-free product.
