# maxhessiannorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-spatial/derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-spatial/derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
maxhessiannorm(image: Image2D, options: MaxHessianNormOptions = {}): number
```

**See Also:** [`fibermetric`](../f/fibermetric.md) · [`sobel`](../s-v/sobel.md)
<!-- END GENERATED -->

Maximum Frobenius norm of the 2-D image Hessian, Gaussian-differentiated at `sigma` (MATLAB `maxhessiannorm`).

## Details

- `maxhessiannorm(image, options?)` computes the scale-normalized Hessian `sigma^2 * (Dyy, Dxy, Dxx)` and returns the largest `sqrt(Dyy^2 + 2 * Dxy^2 + Dxx^2)` over all pixels.
- `options.sigma` (default `1`) sets the Gaussian derivative scale; `nearest` boundary is used internally.
- The flat image returns `0`; a `NaN` Hessian entry returns `NaN`.
- The value is the default basis for [`fibermetric`](../f/fibermetric.md)'s `structureSensitivity`.

## Examples

### Basic Examples

A flat image has no curvature.

```ts
maxhessiannorm([
  [0, 0],
  [0, 0],
]); // => 0
```

An impulse under a small sigma.

```ts
maxhessiannorm(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  { sigma: 0.6 }
); // => 0.623179958319754
```

## See Also

[`fibermetric`](../f/fibermetric.md) consumes this scale for the Frangi vesselness response.
