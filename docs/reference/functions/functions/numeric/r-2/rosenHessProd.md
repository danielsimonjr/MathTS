# rosenHessProd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/rosen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/rosen.ts)

**Surfaces:** functions export

**Usage**

```ts
rosenHessProd(x: readonly number[] | Float64Array, p: readonly number[] | Float64Array): number[]
```

**See Also:** [`rosen`](rosen.md) · [`rosenDer`](rosenDer.md) · [`rosenHess`](rosenHess.md)
<!-- END GENERATED -->

Hessian-vector product of the Rosenbrock function.

## Details

- `rosenHessProd([x, y], v)` multiplies the analytic Hessian by the vector `v` without forming the matrix, which keeps the large-scale trust-region variants cheap.

## Examples

### Basic Examples

```ts
rosenHessProd([1, 2], [3, 4]); // => [-394, -400]
```

## See Also

[`rosenHess`](rosenHess.md) forms the matrix, and [`fminNcg`](../f-1/fminNcg.md)-style methods consume `hessp` callbacks.
