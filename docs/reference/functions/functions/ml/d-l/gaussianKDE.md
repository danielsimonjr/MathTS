# gaussianKDE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/ml/kde.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/ml/kde.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gaussianKDE(input: ScientificVector, opts?: GaussianKDEOptions): GaussianKDEResult
```

<!-- END GENERATED -->

One-dimensional Gaussian kernel density estimation over a sample.

## Details

- The estimated density is `(1 / (n·h)) · Σ φ((x − sᵢ)/h)`, the sum of standard-normal bumps centered on every sample `sᵢ`, with the bandwidth `h`.
- `opts.bandwidth` defaults to Silverman's rule of thumb, `h = 0.9 · min(σ, IQR/1.34) · n^(−1/5)` over the sample. When the interquartile range is `0` (heavily repeated data) the rule falls back to `0.9 · σ · n^(−1/5)`; when σ is also `0` — a constant sample — the call throws and asks for an explicit `bandwidth`.
- An empty sample throws, and a bandwidth that is not a positive number throws. A single sample works only with an explicit `bandwidth` (with one point σ and the IQR are both `0`).
- The result is `{ evaluate, bandwidth }`: `bandwidth` is the value actually used, and `evaluate(xs)` returns the density at each query point. A vector or matrix container in returns the densities in the matching container shape.

## Examples

### Basic Examples

```ts
const kde = gaussianKDE([-1, 0, 0, 1]);
kde.bandwidth; // => 0.25450464736182055
kde.evaluate([0]); // => [0.7841103910027133]
kde.evaluate([-1, 1]); // => [0.39222925588707963, 0.39222925588707963]
```

A fixed bandwidth replaces the Silverman rule:

```ts
const kde2 = gaussianKDE([-1, 0, 0, 1], { bandwidth: 0.5 });
kde2.bandwidth; // => 0.5
kde2.evaluate([0]); // => [0.4529332469146207]
```

## See Also

[`logisticRegression`](logisticRegression.md) is the supervised classifier of the same ML set.
