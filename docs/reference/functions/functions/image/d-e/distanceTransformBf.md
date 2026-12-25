# distanceTransformBf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/distance-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/distance-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
distanceTransformBf(input: NDImage, options?: DistanceBfOptions & { returnIndices?: false }): NDImage
distanceTransformBf(input: NDImage, options: DistanceBfOptions & { returnIndices: true }): DistanceTransformResult
distanceTransformBf(input: NDImage, options: DistanceBfOptions = {}): NDImage | DistanceTransformResult
```

**See Also:** [`distanceTransformCdt`](distanceTransformCdt.md) · [`distanceTransformEdt`](distanceTransformEdt.md)
<!-- END GENERATED -->

Brute-force distance transform with a chosen metric (SciPy `distance_transform_bf` parity).

## Details

- `distanceTransformBf(input, options?)` walks the zero elements of the boundary band at every foreground pixel and keeps the closest; `metric` is `'euclidean'` (default), `'taxicab'`/`'cityblock'`/`'manhattan'`, or `'chessboard'`.
- `options.sampling` scales axes (non-Euclidean metrics ignore the scale and read 1); `options.returnIndices: true` adds the closest zero's flat index.
- An array without a zero element gives `Infinity`.

## Examples

### Basic Examples

Taxicab distance to the single zero.

```ts
distanceTransformBf(
  [
    [0, 0],
    [0, 1],
  ],
  { metric: 'taxicab' }
); // => [[0,0],[0,1]]
```

## See Also

[`distanceTransformEdt`](distanceTransformEdt.md) is the exact fast form, and [`distanceTransformCdt`](distanceTransformCdt.md) counts chamfer steps.
