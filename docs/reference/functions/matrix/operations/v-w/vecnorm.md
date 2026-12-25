# vecnorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
vecnorm(A: readonly number[] | Float64Array | LinalgMatrixInput, p?: number | 'fro', dim?: 1 | 2): number | number[]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Vector `p`-norm along a dimension.

## Details

- `vecnorm(A, p?, dim?)` returns the scalar `p`-norm (default `2`) of a vector, or for a matrix the norms of each column (`dim = 1` default) or row (`dim = 2`); `'fro'` reads as `2`.

## Options

- None.

## Examples

### Basic Examples

```ts
vecnorm([3, 4]); // => 5
```

### Scope

```ts
vecnorm([
  [3, 4],
  [0, 5],
]); // => [3, 6.4031242374328485]
```

## See Also

[`vectorNorm`](vectorNorm.md) takes arbitrary axes and [`norme`](../m-n/norme.md) the whole-flat view.
