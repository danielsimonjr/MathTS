# WatershedComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
WatershedComponents(image: readonly (readonly number[])[] | NativeMatrixInput<number[][]>, markers?: WatershedMarkers | null, opts?: WatershedOptions): number[][]
```

**See Also:** [`TakeLargestBy`](../t-v/TakeLargestBy.md) · [`TakeSmallest`](../t-v/TakeSmallest.md) · [`TakeSmallestBy`](../t-v/TakeSmallestBy.md) · [`TimeObject`](../t-v/TimeObject.md) · [`VSmooth`](../t-v/VSmooth.md) · [`VarianceEstimatorFunction`](../t-v/VarianceEstimatorFunction.md) · [`VariogramFunction`](../t-v/VariogramFunction.md) · [`Weights`](Weights.md)
<!-- END GENERATED -->

Morphological watershed segmentation of a 2-D intensity matrix (`WatershedComponents` parity).

## Details

- Floods catchment basins around regional minima by Meyer's priority-queue algorithm; pixels get basin labels `1..K`.
- In `'Watershed'` (default) and `'Immersion'` modes, ridge pixels between basins are labeled `0`; `'Basins'` assigns every pixel to a basin.
- `markers` is a same-shape integer seed matrix (nonzero = seed label) or a `[row, col]` seed-position list.
- `{ cornerNeighbors: true }` (default) uses 8-neighbors; `false` uses 4-neighbors.
- The image must be a rectangular non-empty finite numeric matrix.

## Examples

### Basic Examples

```ts
WatershedComponents([
  [5, 5, 5],
  [1, 0, 1],
  [5, 5, 5],
]); // => [[1, 1, 1], [1, 1, 1], [1, 1, 1]]
```

## See Also

[`fillmissing`](../d-h/fillmissing.md) repairs gaps in the same matrix form.
