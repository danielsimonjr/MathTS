# hausdorffDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/curves.ts)

**Surfaces:** functions export

**Usage**

```ts
hausdorffDistance(a: readonly Pt[], b: readonly Pt[]): number
```

**See Also:** [`arcLength`](arcLength.md) · [`catmullRom`](catmullRom.md) · [`closestPair`](closestPair.md) · [`curvature`](curvature.md) · [`douglasPeucker`](douglasPeucker.md) · [`frechetDistance`](frechetDistance.md) · [`minimumEnclosingCircle`](minimumEnclosingCircle.md)
<!-- END GENERATED -->

Discrete Hausdorff distance between two polylines.

## Details

- `hausdorffDistance(a, b)` is the symmetric maximum over how far the two vertex sets are from each other: `max(directed(a, b), directed(b, a))`.
- Each directed distance takes the max-min of point-to-point Euclidean distances; it is the discrete variant, not the continuous curve distance.
- Empty inputs throw `hausdorffDistance: empty set`.

## Examples

### Basic Examples

```ts
hausdorffDistance(
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 1],
    [1, 1],
  ]
); // => 1
```

Two parallel unit segments one unit apart.

## See Also

[`frechetDistance`](frechetDistance.md) walks the two curves in order instead of comparing free point pairs; [`regionHausdorffDistance`](../../regions/r-2/regionHausdorffDistance.md) (regions) extends the idea to regions.
