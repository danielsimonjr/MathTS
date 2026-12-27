# unifit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
unifit(data: ArrayLike<number>, options?: number | CompleteFitOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md)
<!-- END GENERATED -->

End points of uniform data: the smallest and the largest observation.

## Details

- `a` is the upper limit of the lower end point and `b` the lower limit of the upper one; the exact limits shrink the range by the factor `alpha ** (1 / n)`.

## Examples

### Basic Examples

```ts
unifit([1, 2, 5], 0.125); // => [[1, 5], [[-3, 5], [1, 9]]]
```

## See Also

[`unifrnd`](../../named-distributions/r-w/unifrnd.md) draws; [`evfit`](evfit.md) reads extremes the same way.
