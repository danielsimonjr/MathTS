# vertflip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
vertflip(M: Image2D): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md)
<!-- END GENERATED -->

Mirrors an image top to bottom (Mathcad `vertflip`, `flipud`).

## Details

- `vertflip(M)` reverses the row order and copies each row. Values within a row keep their column indices.

## Examples

### Basic Examples

```ts
vertflip([
  [1, 2],
  [3, 4],
]); // => [[3,4],[1,2]]
```

### Properties and Relations

Reflect across both axes to rotate an image by half a turn.

```ts
const image = [
  [1, 2, 3],
  [4, 5, 6],
];
horzflip(vertflip(image)); // => [[6, 5, 4], [3, 2, 1]]
```

## See Also

[`horzflip`](../h/horzflip.md) mirrors left to right, and [`imageReflect`](../i-2/imageReflect.md) is the Wolfram surface.
