# imgaussfilt3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/gaussian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/gaussian.ts)

**Surfaces:** functions export

**Usage**

```ts
imgaussfilt3(volume: Image3D, sigma: number | readonly [number, number, number] = 0.5, options: ImgaussfiltOptions = {}): Image3D
```

**See Also:** [`gaussianFilter`](../g/gaussianFilter.md) · [`gaussianFilter1d`](../g/gaussianFilter1d.md) · [`imgaussfilt`](imgaussfilt.md)
<!-- END GENERATED -->

Separable Gaussian smoothing of a 3-D volume (MATLAB `imgaussfilt3`).

## Details

- `imgaussfilt3(volume, sigma, options?)` correlates a normalized Gaussian along each of the three axes; the default `filterSize` is `2 * ceil(2 * sigma) + 1` and the default padding is `'replicate'`.
- `sigma` is positive and may be a per-axis array; `options.filterSize` and `options.padding` follow [`imgaussfilt`](imgaussfilt.md).

## Examples

### Basic Examples

A unit impulse at the volume centre spreads into the separable 3-D kernel.

```ts
imgaussfilt3(
  [
    [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ],
    [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
  ],
  0.5
); // => [[[0.001208187110500601,0.008927362337493866,0.001208187110500601],[0.008927362337493866,0.06596478112722283,0.008927362337493866],[0.001208187110500601,0.008927362337493866,0.001208187110500601]],[[0.008927362337493866,0.06596478112722283,0.008927362337493866],[0.06596478112722283,0.48741746830273136,0.06596478112722283],[0.008927362337493866,0.06596478112722283,0.008927362337493866]],[[0.001208187110500601,0.008927362337493866,0.001208187110500601],[0.008927362337493866,0.06596478112722283,0.008927362337493866],[0.001208187110500601,0.008927362337493866,0.001208187110500601]]]
```

## See Also

[`imgaussfilt`](imgaussfilt.md) is the 2-D form, and [`gaussianFilter`](../g/gaussianFilter.md) adds derivative orders on N-D arrays.
