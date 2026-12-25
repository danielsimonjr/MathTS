# distanceTransformEdt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/distance-maps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/distance-maps.ts)

**Surfaces:** functions export

**Usage**

```ts
distanceTransformEdt(input: NDImage, options?: DistanceEdtOptions & { returnIndices?: false }): NDImage
distanceTransformEdt(input: NDImage, options: DistanceEdtOptions & { returnIndices: true }): DistanceTransformResult
distanceTransformEdt(input: NDImage, options: DistanceEdtOptions = {}): NDImage | DistanceTransformResult
```

**See Also:** [`distanceTransformBf`](distanceTransformBf.md) · [`distanceTransformCdt`](distanceTransformCdt.md)
<!-- END GENERATED -->

Exact Euclidean distance transform (SciPy `distance_transform_edt` parity).

## Details

- `distanceTransformEdt(input, options?)` writes, at every nonzero element, the Euclidean distance to the closest zero element, in linear time; an array without a zero element gives `Infinity` distances and `-1` indices (SciPy returns arbitrary finite values there).
- `options.sampling` scales each axis; `options.returnIndices: true` adds `{ distances, indices }` with the flat index of the closest zero.

## Examples

### Basic Examples

```ts
distanceTransformEdt([0, 1, 1, 1, 0]); // => [0,1,2,1,0]
```

### Options

Indices of the closest zero element.

```ts
distanceTransformEdt([0, 1, 1], { returnIndices: true }); // => {"distances":[0,1,2],"indices":[[0,0,0]]}
```

## See Also

[`distanceTransformBf`](distanceTransformBf.md) and [`distanceTransformCdt`](distanceTransformCdt.md) are the brute-force and chamfer alternatives, and [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) reverses the map.
