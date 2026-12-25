# blackTophat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/grey-tophat.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/grey-tophat.ts)

**Surfaces:** functions export

**Usage**

```ts
blackTophat(input: NDImage, options: TophatOptions): NDImage
```

**See Also:** [`iterateStructure`](../i-5/iterateStructure.md) · [`whiteTophat`](../w-y/whiteTophat.md)
<!-- END GENERATED -->

Black top-hat: `grey closing - input` (keeps dark details smaller than the element; `scipy.ndimage.black_tophat`).

## Details

- `blackTophat(input, options?)` closes the image with the element and returns `closed - input`, so pits narrower than the window survive as positive values.
- Options: `size`, `footprint`, or `structure`, plus `mode`, `cval`, and `origin` — the same window grammar as [`whiteTophat`](../w-y/whiteTophat.md).

## Examples

### Basic Examples

A single dark pixel in a bright field is kept at its depth.

```ts
blackTophat(
  [
    [9, 9, 9],
    [9, 0, 9],
    [9, 9, 9],
  ],
  { size: 3, mode: 'constant', cval: 9 }
); // => [[0,0,0],[0,9,0],[0,0,0]]
```

## See Also

[`whiteTophat`](../w-y/whiteTophat.md) keeps bright details, and [`grayClose`](../g/grayClose.md) is the closing itself.
