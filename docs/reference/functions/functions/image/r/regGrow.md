# regGrow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
regGrow(M: Image2D, xGrid: number, yGrid: number, numRegions: number): number[][]
```

**See Also:** [`concomp`](../c/concomp.md) · [`distform`](../d-e/distform.md) · [`momentInvariant`](../m/momentInvariant.md) · [`shapeFeatures`](../s-v/shapeFeatures.md)
<!-- END GENERATED -->

Region growing from grid seeds (Mathcad `reggrow`).

## Details

- `regGrow(M, xGrid, yGrid, numRegions)` splits the image into an `xGrid x yGrid` grid (both must be at least 2, and each must divide its image side exactly), rates each cell's uniformity, and grows the `numRegions` most-uniform seed regions over the image.
- The output numbers the expanded regions; non-finite input values throw.

## Examples

### Basic Examples

One uniform quadrant floods over the whole image.

```ts
regGrow(
  [
    [0, 0, 9, 9],
    [0, 0, 9, 9],
    [0, 0, 9, 9],
    [0, 0, 9, 9],
  ],
  2,
  2,
  1
); // => [[1,1,1,1],[1,1,1,1],[1,1,1,1],[1,1,1,1]]
```

## See Also

[`regionBinarize`](regionBinarize.md) grows from explicit markers, and [`concomp`](../c/concomp.md) labels by connectivity.
