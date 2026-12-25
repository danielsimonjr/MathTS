# centerOfMass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/geometry-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/geometry-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
centerOfMass(input: NDImage): number[]
centerOfMass(input: NDImage, labels: NDImage): number[]
centerOfMass(input: NDImage, labels: NDImage, index: number): number[]
centerOfMass(input: NDImage, labels: NDImage, index: readonly number[]): number[][]
centerOfMass(input: NDImage, labels?: NDImage, index?: number | readonly number[]): number[] | number[][]
```

**See Also:** [`convmtx2`](convmtx2.md)
<!-- END GENERATED -->

Weighted center of mass of an N-D array, optionally restricted to labels (`scipy.ndimage.center_of_mass` parity).

## Details

- `centerOfMass(input, labels?, index?)` returns the intensity-weighted average index, one coordinate per axis, over the selected elements.
- Without `labels`, the whole array is one mass.
- With `labels` and no `index`, selection is `labels > 0`.
- With a single-number `index`, selection is `labels === index`; with an array of indices the output is one coordinate tuple per index (an index absent from `labels` divides by zero mass and yields `NaN` coordinates).
- Elements with zero or negative weight still enter the average, so `NaN` mass or cancellation can move the center; non-numeric or ragged arrays throw.

## Examples

### Basic Examples

```ts
centerOfMass([
  [0, 1],
  [3, 0],
]); // => [0.75,0.25]
centerOfMass([1, 2, 6]); // => [1.5555555555555556]
```

### Scope

```ts
centerOfMass([0, 1, 3], [0, 1, 1], 1); // => [1.75]
```

### Properties & Relations

A list of indices returns one tuple per label, in the order asked.

```ts
centerOfMass([0, 1, 3], [1, 1, 2], [1, 2]); // => [[1],[2]]
```

## See Also

[`findObjects`](../f/findObjects.md) locates each label's slice, and [`imageMeasurements`](../i-2/imageMeasurements.md) summarises per-region measurements.
