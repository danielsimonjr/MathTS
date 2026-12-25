# gabor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/gabor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/gabor.ts)

**Surfaces:** functions export

**Usage**

```ts
gabor(wavelength: number, orientation: number, options?: GaborOptions): GaborFilter
gabor(wavelength: number | readonly number[], orientation: number | readonly number[], options?: GaborOptions): GaborFilter | GaborFilter[]
gabor(wavelength: number | readonly number[], orientation: number | readonly number[], options: GaborOptions = {}): GaborFilter | GaborFilter[]
```

**See Also:** [`imgaborfilt`](../i-4/imgaborfilt.md)
<!-- END GENERATED -->

Builds a Gabor filter bank (MATLAB `gabor`).

## Details

- `gabor(wavelength, orientation, options?)` builds one or more Gabor filters `{ wavelength, orientation, spatialAspectRatio, spatialFrequencyBandwidth, spatialKernelReal, spatialKernelImag }`; an array in either argument fans out to a bank (the cross product of lengths).
- `options.spatialAspectRatio` (default `0.5`) and `options.spatialFrequencyBandwidth` (default `1`) shape the ellipse.

## Examples

### Basic Examples

One filter for one wavelength and orientation.

```ts
gabor(2, 0).wavelength; // => 2
```

### Scope

Two wavelengths and two orientations build four filters.

```ts
gabor([2, 2], [0, 90]).length; // => 4
```

## See Also

[`imgaborfilt`](../i-4/imgaborfilt.md) applies the filters.
