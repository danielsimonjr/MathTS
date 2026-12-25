# bwareafilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/binary-props.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/binary-props.ts)

**Surfaces:** functions export

**Usage**

```ts
bwareafilt(bw: Image2D, rangeOrN: number | readonly [number, number], options: BwareafiltOptions = {}): Image2D
```

**See Also:** [`bwpropfilt`](bwpropfilt.md)
<!-- END GENERATED -->

Keeps the connected regions of a binary image by area (MATLAB `bwareafilt`).

## Details

- `bwareafilt(bw, rangeOrN, options?)` labels the 4- or 8-connected components (default 8), scores each by pixel count, and keeps the `n` largest or every component whose area lies in the `[minArea, maxArea]` range; `keep: 'largest'` (default) or `'smallest'` orders the count selection.
- The output is a `0`/`1` image; unknown properties or connectivities throw.

## Examples

### Basic Examples

The largest object is the 4-pixel block.

```ts
bwareafilt(
  [
    [1, 1, 0],
    [1, 1, 0],
    [0, 1, 0],
  ],
  1
); // => [[1,1,0],[1,1,0],[0,1,0]]
```

## See Also

[`bwpropfilt`](bwpropfilt.md) scores by any region property, and [`imageSegmentationComponents`](../i-2/imageSegmentationComponents.md) is the Wolfram labelling.
