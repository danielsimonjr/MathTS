# burg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/ar-estimators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/ar-estimators.ts)

**Surfaces:** functions export

**Usage**

```ts
burg(v: SignalInput, n: number): number[]
```

**See Also:** [`arburg`](../a/arburg.md) · [`arcov`](../a/arcov.md) · [`armcov`](../a/armcov.md) · [`pburg`](../p-1/pburg.md) · [`pcov`](../p-1/pcov.md) · [`pmcov`](../p-1/pmcov.md) · [`pyulear`](../p-2/pyulear.md)
<!-- END GENERATED -->

Coefficients of the Burg linear predictor.

## Details

- `burg(v, n)` runs Burg's method to order `n` (`1 <= n < v.length`) and returns the prediction-error filter `[1, a1, …, an]`.
- It is the filter of `arburg` alone, without the error power and the reflection coefficients.

## Examples

### Basic Examples

```ts
burg([1, 2, 1, 2, 1, 2, 1, 2], 2); // => [1, 0, -1]
```

## See Also

[`arburg`](../a/arburg.md) returns the model with the error power and the reflection coefficients, and [`rc2poly`](../r-1/rc2poly.md) builds a filter from reflection coefficients directly.
