# morphologicalBranchPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalBranchPoints(image: Image2D): Image2D
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalComponents`](morphologicalComponents.md) · [`morphologicalEulerNumber`](morphologicalEulerNumber.md) · [`morphologicalPerimeter`](morphologicalPerimeter.md) · [`pruning`](../n-q/pruning.md) · [`selectComponents`](../s-v/selectComponents.md) · [`skeletonTransform`](../s-v/skeletonTransform.md) · [`thinning`](../s-v/thinning.md)
<!-- END GENERATED -->

Branch points of a skeleton (Wolfram `MorphologicalBranchPoints`).

## Details

- `morphologicalBranchPoints(image)` marks skeleton pixels whose 8-neighbor crossing number is at least 3 — the junctions where three or more arms meet.
- T junctions read 3 crossings; simple lines read 2, endpoints 1.

## Examples

### Basic Examples

A T junction marks its centre pixel.

```ts
morphologicalBranchPoints([
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
]); // => [[0,0,0],[0,1,0],[0,0,0]]
```

## See Also

[`pruning`](../n-q/pruning.md) removes branches, and [`thinning`](../s-v/thinning.md) makes the skeleton they live on.
