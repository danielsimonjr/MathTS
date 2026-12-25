# whiteTophat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/grey-tophat.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/grey-tophat.ts)

**Surfaces:** functions export

**Usage**

```ts
whiteTophat(input: NDImage, options: TophatOptions): NDImage
```

**See Also:** [`blackTophat`](../b-1/blackTophat.md) · [`iterateStructure`](../i-5/iterateStructure.md)
<!-- END GENERATED -->

White top-hat: `input - grey opening` (keeps bright details smaller than the element; `scipy.ndimage.white_tophat`).

## Details

- `whiteTophat(input, options?)` opens the image with the element and returns `input - opened`, so peaks narrower than the window survive.
- Options: `size` (box), `footprint` (mask), or `structure` (a heighted element), plus `mode` (default `'reflect'`), `cval`, and `origin`.

## Examples

### Basic Examples

A flat image has no bright detail.

```ts
whiteTophat(
  [
    [5, 5],
    [5, 5],
  ],
  { size: 3 }
); // => [[0,0],[0,0]]
```

A single peak narrower than the window is kept at full height.

```ts
whiteTophat(
  [
    [0, 0, 0],
    [0, 9, 0],
    [0, 0, 0],
  ],
  { size: 3, mode: 'constant', cval: 0 }
); // => [[0,0,0],[0,9,0],[0,0,0]]
```

## See Also

[`blackTophat`](../b-1/blackTophat.md) keeps dark details, and [`grayOpen`](../g/grayOpen.md) is the opening itself.
