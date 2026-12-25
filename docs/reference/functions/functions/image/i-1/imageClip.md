# imageClip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageClip<T extends RasterImage>(img: T, range: readonly [number, number] = [0, 1], replacement: readonly [number, number] = range): T
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](image.md) · [`imageAdd`](imageAdd.md) · [`imageApply`](imageApply.md) · [`imageApplyIndexed`](imageApplyIndexed.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Clips values into a range (Wolfram `ImageClip`).

## Details

- `imageClip(img, range?, replacement?)` maps values below `range[0]` to `replacement[0]` and above `range[1]` to `replacement[1]` (both default the range itself); `NaN` stays `NaN`.

## Examples

### Basic Examples

Clip into `[0, 1]`.

```ts
imageClip([[-0.5, 0.5, 2]], [0, 1]); // => [[0,0.5,1]]
```

## See Also

[`imadjust`](../i-1/imadjust.md) stretches a range instead of clamping it.
