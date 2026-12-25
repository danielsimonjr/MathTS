# lighter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
lighter(color: NDImage, f: number = 1 / 3): NDImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Mixes a colour or image with white (Wolfram `Lighter`).

## Details

- `lighter(color, f?)` returns `v + f * (1 - v)` per channel; `f` is the white fraction in `[0, 1]` (default `1/3`).

## Examples

### Basic Examples

Half toward white.

```ts
lighter([[0.5]], 0.5); // => [[0.75]]
```

## See Also

[`darker`](../d-e/darker.md) mixes with black instead.
