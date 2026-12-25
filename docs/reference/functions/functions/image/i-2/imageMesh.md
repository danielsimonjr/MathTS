# imageMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/segmentation-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/segmentation-components.ts)

**Surfaces:** functions export

**Usage**

```ts
imageMesh(image: Image2D, options: ImageMeshOptions = {}): ImageMeshResult
```

**See Also:** [`imageForestingComponents`](imageForestingComponents.md) · [`imageSegmentationComponents`](imageSegmentationComponents.md) · [`imageSegmentationFilter`](imageSegmentationFilter.md)
<!-- END GENERATED -->

Boundary mesh of a binary region (Wolfram `ImageMesh`).

## Details

- `imageMesh(image, options?)` binarizes at `options.threshold` (default the midpoint) and returns `{ positions, faces, ... }` — the region boundary as corner coordinates and cells, by the `'exact'` pixel-edge method (default) or `'marchingSquares'`.
- Unknown method names throw; an empty mask yields an empty mesh.

## Examples

### Basic Examples

A two-corner region yields the mesh record.

```ts
Object.keys(
  imageMesh([
    [1, 0],
    [0, 1],
  ])
).length; // => 3
```

## See Also

[`morphologicalPerimeter`](../m/morphologicalPerimeter.md) reads the boundary pixels.
