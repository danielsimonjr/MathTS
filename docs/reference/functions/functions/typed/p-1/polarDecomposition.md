# polarDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/decompositions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/decompositions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polarDecomposition(AInput: NativeMatrixInput<number[][]>): PolarResult
```

**See Also:** [`hessenbergForm`](../h-3/hessenbergForm.md) · [`jordanForm`](../j/jordanForm.md)
<!-- END GENERATED -->

Polar decomposition `A = U * P` by SVD, with orthogonal `U` and symmetric positive semi-definite `P`.

## Details

- `A` — Matrix input.
- Returns `{ U, P }`.

## Examples

### Basic Examples

```ts
polarDecomposition([
  [1, 0],
  [0, 2],
]).P; // => [[1, 0], [0, 2]]
```

## See Also

[`lowRankApprox`](../l-4/lowRankApprox.md) uses the same SVD.
