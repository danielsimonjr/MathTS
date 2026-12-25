# bwvolumefilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/volume-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/volume-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
bwvolumefilt(bw: Image3D, rangeOrN: number | readonly [number, number], options: VolumeFilterOptions = {}): Image3D
```

**See Also:** [`bwpropfilt3`](../b-1/bwpropfilt3.md)
<!-- END GENERATED -->

Keeps the connected regions of a binary volume by voxel count (MATLAB `bwpropfilt3` with `'Volume'`).

## Details

- `bwvolumefilt(bw, rangeOrN, options?)` labels the connected components of a `D x H x W` volume (default connectivity `26`), scores each by voxel count, and keeps the `n` largest (default) or those in the `[low, high]` range.
- `options.keep` is `'largest'` (default) or `'smallest'`; other properties go through [`bwpropfilt3`](../b-1/bwpropfilt3.md).

## Examples

### Basic Examples

Keeping the single largest component.

```ts
bwvolumefilt(
  [
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [1, 0],
      [1, 1],
    ],
  ],
  1
); // => [[[1,1],[1,1]],[[1,1],[1,1]],[[1,0],[1,1]]]
```

## See Also

[`bwpropfilt3`](../b-1/bwpropfilt3.md) scores other properties, and [`bwareafilt`](../b-1/bwareafilt.md) is the 2-D area form.
