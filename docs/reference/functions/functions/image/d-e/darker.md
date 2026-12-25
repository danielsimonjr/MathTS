# darker

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
darker(color: NDImage, f: number = 1 / 3): NDImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Mixes a colour or image with black (Wolfram `Darker`).

## Details

- `darker(color, f?)` returns `v * (1 - f)` per channel; `f` is the black fraction in `[0, 1]` (default `1/3`).

## Examples

### Basic Examples

Half toward black.

```ts
darker([[0.5]], 0.5); // => [[0.25]]
```

## See Also

[`lighter`](../k-l/lighter.md) mixes with white instead.
