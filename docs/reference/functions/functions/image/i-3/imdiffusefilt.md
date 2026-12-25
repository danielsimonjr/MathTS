# imdiffusefilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/anisotropic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/anisotropic.ts)

**Surfaces:** functions export

**Usage**

```ts
imdiffusefilt(image: Image2D, options: ImdiffusefiltOptions = {}): Image2D
```

**See Also:** [`imdiffuseest`](imdiffuseest.md)
<!-- END GENERATED -->

Anisotropic (Perona-Malik-style) diffusion smoothing (MATLAB `imdiffusefilt`).

## Details

- `imdiffusefilt(image, options?)` runs anisotropic diffusion with `options.connectivity` (`'maximal'` (8-connected, default) or `'minimal'` (4-connected)) and `options.conductionMethod` (`'exponential'` (default) or `'quadratic'`).
- `options.gradientThreshold` defaults to the [`imdiffuseest`](imdiffuseest.md) estimate; `options.numberOfIterations` is `>= 1` (default `5`).
- A constant image is returned unchanged.

## Examples

### Basic Examples

```ts
imdiffusefilt([
  [3, 3],
  [3, 3],
]); // => [[3,3],[3,3]]
```

## See Also

[`imdiffuseest`](imdiffuseest.md) estimates the guidance parameters, and [`imgaussfilt`](../i-4/imgaussfilt.md) is the un-preserved-edge smoother.
