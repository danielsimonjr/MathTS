# distanceTransformCdt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/distance-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/distance-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
distanceTransformCdt(input: NDImage, options?: DistanceCdtOptions & { returnIndices?: false }): NDImage
distanceTransformCdt(input: NDImage, options: DistanceCdtOptions & { returnIndices: true }): DistanceTransformResult
distanceTransformCdt(input: NDImage, options: DistanceCdtOptions = {}): NDImage | DistanceTransformResult
```

**See Also:** [`distanceTransformBf`](distanceTransformBf.md) · [`distanceTransformEdt`](distanceTransformEdt.md)
<!-- END GENERATED -->

Chamfer distance transform in two passes (SciPy `distance_transform_cdt` parity).

## Details

- `distanceTransformCdt(input, options?)` returns the number of weighted steps to the closest zero element; `metric` is `'chessboard'` (default), `'taxicab'`, or a custom `structure` mask.
- An array without a zero element gives `-1`, as in SciPy; `options.returnIndices: true` adds the closest zero's flat index.

## Examples

### Basic Examples

Chessboard steps to the corner zero.

```ts
distanceTransformCdt(
  [
    [0, 1],
    [1, 1],
  ],
  { metric: 'chessboard' }
); // => [[0,1],[1,1]]
```

## See Also

[`distanceTransformEdt`](distanceTransformEdt.md) gives exact Euclidean values, and [`bwulterode`](../b-2/bwulterode.md) maxima-checks these maps.
