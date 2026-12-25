# bwpropfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/binary-props.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/binary-props.ts)

**Surfaces:** functions export

**Usage**

```ts
bwpropfilt(bw: Image2D, property: RegionProperty, rangeOrN: number | readonly [number, number], options: BwpropfiltOptions = {}): Image2D
```

**See Also:** [`bwareafilt`](bwareafilt.md)
<!-- END GENERATED -->

Keeps the connected regions of a binary image by a region property (MATLAB `bwpropfilt`).

## Details

- `bwpropfilt(bw, property, rangeOrN, options?)` scores each 4- or 8-connected component by the property, then keeps the `n` largest or those in the `[minVal, maxVal]` range; `keep` orders `'largest'` (default) or `'smallest'`.
- Properties include `'Area'`, `'Centroid'`, `'Eccentricity'`, `'EquivDiameter'`, `'Extent'`, `'MeanIntensity'` (with `options.intensityImage`), and more; unknown names throw.

## Examples

### Basic Examples

The largest component is the 4-pixel block.

```ts
bwpropfilt(
  [
    [1, 1, 0],
    [1, 1, 0],
    [0, 1, 0],
  ],
  'Area',
  1
); // => [[1,1,0],[1,1,0],[0,1,0]]
```

## See Also

[`bwareafilt`](bwareafilt.md) fixes the property to area, and [`bwpropfilt3`](bwpropfilt3.md) works on volumes.
