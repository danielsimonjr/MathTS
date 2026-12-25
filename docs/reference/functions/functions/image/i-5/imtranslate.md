# imtranslate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/im-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/im-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
imtranslate(image: Image2D, translation: readonly number[], options?: ImtranslateOptions): Image2D
imtranslate(image: Image3D, translation: readonly number[], options?: ImtranslateOptions): Image3D
imtranslate(image: Image2D | Image3D, translation: readonly number[], options: ImtranslateOptions = {}): NDImage
```

**See Also:** [`imcrop`](../i-3/imcrop.md) · [`imcrop3`](../i-3/imcrop3.md) · [`imrotate`](imrotate.md) · [`imrotate3`](imrotate3.md)
<!-- END GENERATED -->

Translates an image with optional fill (MATLAB `imtranslate`).

## Details

- `imtranslate(image, translation, options?)` shifts every pixel by the integer or per-axis `translation` (first axis is rows), with `options` filling outside with `fillValue` (default `0`).
- Works on 2-D images and 3-D volumes; a translation longer than the rank throws.

## Examples

### Basic Examples

One step right keeps the rows and drops the rightmost column.

```ts
imtranslate(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 0]
); // => [[0,1],[0,3]]
```

## See Also

[`ndShift`](../n-q/ndShift.md) shifts N-D arrays with interpolation, and [`imageTranslate`](../i-3/imageTranslate.md) is the Wolfram surface.
