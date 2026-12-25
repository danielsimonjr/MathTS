# thinning

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/skeleton-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/skeleton-components.ts)

**Surfaces:** functions export

**Usage**

```ts
thinning(image: Image2D, n: number = Infinity): Image2D
```

**See Also:** [`inverseDistanceTransform`](../i-5/inverseDistanceTransform.md) · [`morphologicalBranchPoints`](../m/morphologicalBranchPoints.md) · [`morphologicalComponents`](../m/morphologicalComponents.md) · [`morphologicalEulerNumber`](../m/morphologicalEulerNumber.md) · [`morphologicalPerimeter`](../m/morphologicalPerimeter.md) · [`pruning`](../n-q/pruning.md) · [`selectComponents`](selectComponents.md) · [`skeletonTransform`](skeletonTransform.md)
<!-- END GENERATED -->

Thins a binary image to a skeleton (Wolfram `Thinning`).

## Details

- `thinning(image, n?)` removes boundary pixels in parallel passes until stability (default `n = Infinity`); `n` bounds the passes.
- Background pixels and the image frame are never removed; the result is the medial line structure.

## Examples

### Basic Examples

A 3-wide vertical line thins, and with the default it already is 1 wide.

```ts
thinning([
  [0, 1, 0],
  [0, 1, 0],
  [0, 1, 0],
]); // => [[0,1,0],[0,1,0],[0,1,0]]
```

## See Also

[`skeletonTransform`](skeletonTransform.md) carries distances, and [`pruning`](../n-q/pruning.md) removes the spurs left behind.
