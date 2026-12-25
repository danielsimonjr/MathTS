# imageDisplacements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/optical-flow.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/optical-flow.ts)

**Surfaces:** functions export

**Usage**

```ts
imageDisplacements(images: readonly RasterImage[], options: ImageDisplacementsOptions = {}): [number, number][][][]
```

**See Also:** [`imageFeatureTrack`](../i-2/imageFeatureTrack.md)
<!-- END GENERATED -->

Optical-flow displacement fields between frames (Wolfram `ImageDisplacements`).

## Details

- `imageDisplacements(images, options?)` computes, per frame pair, the Lucas-Kanade flow over `options.radius` (default `7`), `options.iterations` (default `10`), and `options.levels` (default `1`) pyramid levels, returning one `[dy, dx]` field per moved frame.
- The frames share one size; `radius` is a positive pixel count.

## Examples

### Basic Examples

One identical pair yields one field.

```ts
imageDisplacements([[[1]], [[1]]], { radius: 1, iterations: 2 }).length; // => 1
```

## See Also

[`imageFeatureTrack`](../i-2/imageFeatureTrack.md) follows chosen points instead of whole fields.
