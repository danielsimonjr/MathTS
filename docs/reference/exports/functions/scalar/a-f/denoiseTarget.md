# denoiseTarget

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/data-scale/denoise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/data-scale/denoise.ts)

**Surfaces:** functions export

**Usage**

```ts
denoiseTarget(columns: readonly Float64Array[], observed: Float64Array, options: DenoiseTargetOptions = {}): DenoisedTarget
```

<!-- END GENERATED -->

Gaussian-process denoising of a regression target (PySR `denoise` / `Xresampled`).

## Details

- Fits the squared-exponential kernel `rbf(lengthScales) + noise * identity + constant` by maximizing the log marginal likelihood over the log-hyperparameters, with `fminLbfgsB` and fixed restarts.
- Returns `{ columns, observed, lengthScales, noise, constant, logMarginalLikelihood }`: `observed` is the smoothed target at `columns` (which default to the data), `lengthScales` is one length scale per variable.
- `options.restarts` (default `10`; PySR uses `50`) seeds additional random starts of the likelihood maximization; each evaluation costs `O(rows³)`.
- `options.resampled` reads the smoothed target at other points, PySR's `Xresampled`; `options.seed` (default `0`) seeds the random starts. The input arrays are never modified.

## Examples

### Basic Examples

```ts
const out = denoiseTarget([new Float64Array([1, 2, 3, 4])], new Float64Array([2, 4.1, 6, 8]));
out.observed.length; // => 4
out.lengthScales.length; // => 1
```

## See Also

[`fitScalarParameters`](fitScalarParameters.md) consumes the smoothed target, and [`forestFeatureImportances`](forestFeatureImportances.md) for the other data-scale helper.
