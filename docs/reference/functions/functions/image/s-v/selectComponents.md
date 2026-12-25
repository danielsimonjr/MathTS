# selectComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
selectComponents(labels: Image2D, criterion: ((properties: ComponentProperties) => boolean) | ComponentRankKey, n: number = 1): Image2D
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalBranchPoints`](../m/morphologicalBranchPoints.md) · [`morphologicalComponents`](../m/morphologicalComponents.md) · [`morphologicalEulerNumber`](../m/morphologicalEulerNumber.md) · [`morphologicalPerimeter`](../m/morphologicalPerimeter.md) · [`pruning`](../n-q/pruning.md) · [`skeletonTransform`](skeletonTransform.md) · [`thinning`](thinning.md)
<!-- END GENERATED -->

Keeps the label-matrix components that satisfy a criterion (Wolfram `SelectComponents`).

## Details

- `selectComponents(labels, criterion, n?)` recomputes the properties of every component and keeps those passing a predicate, or — with a property name — the `n` components with the largest value (negative `n` for the smallest ones).
- Properties: `label`, `count`, `centroid`, `boundingBox`, `filledFraction`, `perimeterLength`, `equivalentDiskRadius`, `maxPixelDistance`; unknown property names throw.

## Examples

### Basic Examples

Keep components with more than one pixel.

```ts
selectComponents(
  [
    [1, 1, 0],
    [1, 1, 0],
    [0, 2, 0],
  ],
  function (p) {
    return p.count > 1;
  }
); // => [[1,1,0],[1,1,0],[0,0,0]]
```

## See Also

[`morphologicalComponents`](../m/morphologicalComponents.md) produces the label matrix.
