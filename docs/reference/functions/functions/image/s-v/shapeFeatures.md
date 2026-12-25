# shapeFeatures

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-regions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-regions.ts)

**Surfaces:** functions export

**Usage**

```ts
shapeFeatures(M: Image2D): number[][]
```

**See Also:** [`concomp`](../c/concomp.md) · [`distform`](../d-e/distform.md) · [`momentInvariant`](../m/momentInvariant.md) · [`regGrow`](../r/regGrow.md)
<!-- END GENERATED -->

Shape features of each labelled region (Wolfram `ComponentMeasurements`-style row).

## Details

- `shapeFeatures(M)` reads `M` as a label matrix (non-negative integers, 0 = background) and returns one numeric feature row per label: area, centroid, moments, perimeter, and shape descriptors in a fixed order (the implementation's `MOMENT_ORDERS` list).
- The largest label must not exceed the pixel count; negative or fractional labels throw.

## Examples

### Basic Examples

One object of three pixels yields one feature row.

```ts
shapeFeatures([
  [1, 1],
  [1, 0],
]).length; // => 1
```

## See Also

[`momentInvariant`](../m/momentInvariant.md) gives the moment invariants alone.
