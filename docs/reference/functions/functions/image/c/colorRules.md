# colorRules

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
colorRules(data: number[][], rules: readonly ColorRule[], defaultColor?: readonly number[]): RasterImage
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Colours values by rule list (Wolfram `ColorRules` option).

## Details

- `colorRules(data, rules, defaultColor?)` reads a 2-D value array and, for each pixel, uses the first rule whose test matches: a number (equals), a `[low, high]` pair (in range), or a predicate; the colour vector length fixes the channel count.
- Values without a rule take `defaultColor` (default black).

## Examples

### Basic Examples

Value 1 colours red, everything else black.

```ts
colorRules([[0, 1]], [[1, [1, 0, 0]]]); // => [[[0,0,0],[1,0,0]]]
```

## See Also

[`arrayComponents`](../a/arrayComponents.md) numbers values instead of colouring them.
