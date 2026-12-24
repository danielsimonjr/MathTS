# VarianceEstimatorFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
VarianceEstimatorFunction(spec?: VarianceEstimatorName | number | VarianceEstimatorCallback, opts?: VarianceEstimatorOptions): VarianceEstimatorSpec
```

**See Also:** [`TakeLargestBy`](TakeLargestBy.md) · [`TakeSmallest`](TakeSmallest.md) · [`TakeSmallestBy`](TakeSmallestBy.md) · [`TimeObject`](TimeObject.md) · [`VSmooth`](VSmooth.md) · [`VariogramFunction`](VariogramFunction.md) · [`WatershedComponents`](../w-z/WatershedComponents.md) · [`Weights`](../w-z/Weights.md)
<!-- END GENERATED -->

An error-variance scale estimator for model fits (`VarianceEstimatorFunction` parity).

## Details

- Returns a descriptor `{ kind, name, numParameters, evaluate }`.
- The estimator is `'Automatic'`/`'Unbiased'` (`Σw r²/(n−p)`, default), `'MSE'`/`'Biased'` (`Σw r²/n`), `'MAD'` (`(1.482602·median|r|)²`), `'MAE'` (`(mean|r|)²`), a constant non-negative `number`, or a custom `(residuals, weights?) => number`.
- `{ numParameters }` is the default fitted-parameter count `p` subtracted in unbiased mode; unbiased evaluation with `n − p ≤ 0` throws.
- Weights must be finite and non-negative.

## Examples

### Basic Examples

```ts
const spec = VarianceEstimatorFunction('Unbiased');
spec.evaluate([1, -1, 1, -1]); // => 1
```

## See Also

[`Weights`](../w-z/Weights.md) builds the observation-weight descriptor for the same fits.
