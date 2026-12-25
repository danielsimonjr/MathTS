# imdiffuseest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/anisotropic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/anisotropic.ts)

**Surfaces:** functions export

**Usage**

```ts
imdiffuseest(image: Image2D, options: ImdiffuseestOptions = {}): ImdiffuseestResult
```

**See Also:** [`imdiffusefilt`](imdiffusefilt.md)
<!-- END GENERATED -->

Estimates anisotropic-diffusion guidance: the gradient threshold and iteration count (MATLAB `imdiffuseest`).

## Details

- `imdiffuseest(image, options?)` returns `{ gradientThreshold, numberOfIterations }`, estimating the noise via Immerkaer's Laplacian estimator and the signal quality from directional gradient statistics.
- `options.connectivity` is `'maximal'` (default) or `'minimal'`; `options.conductionMethod` is `'exponential'` (default) or `'quadratic'`; a `NaN` pixel returns `numberOfIterations: 1` with a `NaN` threshold.

## Examples

### Basic Examples

Two iterations of guidance on a small gradient image (minimal connectivity).

```ts
imdiffuseest(
  [
    [1, 2],
    [3, 4],
  ],
  { connectivity: 'minimal' }
); // => {"gradientThreshold":0.30000000000000004,"numberOfIterations":8}
```

## See Also

[`imdiffusefilt`](imdiffusefilt.md) consumes what this returns.
