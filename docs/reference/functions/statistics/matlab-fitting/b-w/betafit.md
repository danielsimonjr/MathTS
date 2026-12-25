# betafit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
betafit(data: ArrayLike<number>, options?: number | CompleteFitOptions): FitEstimate
```

**See Also:** [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Shapes `a` and `b` of a beta sample, with normal limits of the logarithms.

## Details

- The observations 0 and 1 are possible: as in MATLAB they count as observations below `sqrt(realmin)` and above `1 - eps / 2`. The data must be in [0, 1] and not all equal.

## Examples

### Basic Examples

```ts
betafit([0.2, 0.4, 0.5, 0.7])[0]; // => [3.1707516451882234, 3.889249270600822]
```

## See Also

[`betalike`](betalike.md) scores the fit; [`betaPDF`](../../api-bindings/b-s/betaPDF.md) is the density.
