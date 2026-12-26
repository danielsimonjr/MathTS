# bwpropfilt3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-regions/volume-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-regions/volume-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
bwpropfilt3(bw: Image3D, property: VolumeRegionProperty, rangeOrN: number | readonly [number, number], options?: Bwpropfilt3Options): Image3D
```

**See Also:** [`bwvolumefilt`](../b-2/bwvolumefilt.md)
<!-- END GENERATED -->

Keeps the connected regions of a binary volume by a region property (MATLAB `bwpropfilt3`).

## Details

- `bwpropfilt3(bw, property, rangeOrN, options?)` scores each connected component of a `D x H x W` volume by one of `'Volume'` (voxel count), `'EquivDiameter'` (`cbrt(6 V / pi)`), `'Extent'`, `'FaceArea'`, `'MeanIntensity'`, `'MaxIntensity'` or `'MinIntensity'`, then keeps the largest `n` or those in the range.
- `options.connectivity` (default `26`) and `options.keep` (`'largest'` (default) or `'smallest'`) follow the 2-D form; intensity properties read `options.intensityVolume`.

## Examples

### Basic Examples

Compare the largest component with the components containing exactly one voxel.

```ts
const volume = [[[1, 1, 0, 1]]];
bwpropfilt3(volume, 'Volume', 1); // => [[[1,1,0,0]]]
bwpropfilt3(volume, 'Volume', [1, 1]); // => [[[0,0,0,1]]]
```

### Possible Issues

The property names differ from the 2-D surface: volumes use `'Volume'` where 2-D uses `'Area'`.

## See Also

[`bwpropfilt`](bwpropfilt.md) is the 2-D form, and [`bwvolumefilt`](../b-2/bwvolumefilt.md) fixes the property to volume.
