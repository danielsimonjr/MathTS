# imnoise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/noise-burst.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/noise-burst.ts)

**Surfaces:** functions export

**Usage**

```ts
imnoise(image: NDImage, type: ImnoiseType, options: ImnoiseOptions = {}): NDImage
```

**See Also:** [`addnoise`](../a/addnoise.md) · [`burstinterpolant`](../b-1/burstinterpolant.md)
<!-- END GENERATED -->

Adds synthetic noise of a statistical model to an N-D image (MATLAB `imnoise`).

## Details

- `imnoise(image, type, options?)` supports `'gaussian'` (additive, `mean` 0 and `variance` 0.01 by default), `'localvar'` (zero-mean Gaussian with per-pixel `localVariance`, or interpolated from `(intensityMap, varianceMap)`), `'poisson'` (shot noise, scaled by 1e12 photons on `[0, 1]` doubles, matching MATLAB), `'salt & pepper'` (`density` fraction of pixels flipped equally to 0 and 1, default 0.05), and `'speckle'` (multiplicative `I + n * I` with uniform `n` of `variance` 0.05).
- `options.seed` (an integer) makes every draw reproducible; without it the noise uses `Math.random`.
- `options.clamp` (default `true`) clamps floating output into `[0, 1]`; pass `false` to keep unclamped noise.
- The output keeps the input's shape.

## Examples

### Basic Examples

Salt-and-pepper with seed 1 and density 0.5.

```ts
imnoise([[0.5, 0.5, 0.5, 0.5]], 'salt & pepper', { density: 0.5, seed: 1 }); // => [[0.5,0,0.5,0.5]]
```

### Options

Zero-variance Gaussian noise is the identity.

```ts
imnoise([[0.25, 0.75]], 'gaussian', { variance: 0 }); // => [[0.25,0.75]]
```

Zero-variance speckle is the identity too.

```ts
imnoise([[0.3, 0.7]], 'speckle', { variance: 0 }); // => [[0.3,0.7]]
```

## See Also

[`addnoise`](../a/addnoise.md) is the Mathcad-style sibling with simpler models, and [`medfilt2`](../m/medfilt2.md) is a common cleanup after salt-and-pepper.
