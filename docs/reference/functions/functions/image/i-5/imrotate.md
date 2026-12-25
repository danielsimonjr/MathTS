# imrotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/im-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/im-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
imrotate(image: Image2D, angle: number, method?: GridMethod, bbox?: RotateBoundingBox): Image2D
imrotate(image: Image3D, angle: number, method?: GridMethod, bbox?: RotateBoundingBox): Image3D
imrotate(image: Image2D | Image3D, angle: number, method: GridMethod = 'nearest', bbox: RotateBoundingBox = 'loose'): NDImage
```

**See Also:** [`imcrop`](../i-3/imcrop.md) · [`imcrop3`](../i-3/imcrop3.md) · [`imrotate3`](imrotate3.md) · [`imtranslate`](imtranslate.md)
<!-- END GENERATED -->

Rotates an image about its centre in degrees (MATLAB `imrotate`).

## Details

- `imrotate(image, angle, method?, bbox?)` samples the source with the interpolation `method` (default `'nearest'`; `'bilinear'` and `'bicubic'` are handled by the grid sampler), `angle` counter-clockwise in degrees, and `bbox` `'loose'` (default, canvas grows) or `'crop'` (output stays the input size).
- Works on 2-D images and 3-D volumes (rotation in the first spatial plane).

## Examples

### Basic Examples

A 90-degree rotation.

```ts
imrotate(
  [
    [1, 2],
    [3, 4],
  ],
  90
); // => [[2,4],[1,3]]
```

### Scope

Zero degrees is the identity.

```ts
imrotate(
  [
    [1, 2],
    [3, 4],
  ],
  0,
  'nearest'
); // => [[1,2],[3,4]]
```

## See Also

[`imrotate3`](imrotate3.md) rotates volumes about an arbitrary axis, and [`ndRotate`](../n-q/ndRotate.md) is the SciPy surface.
