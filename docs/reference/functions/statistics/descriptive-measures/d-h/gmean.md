# gmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
gmean(x: Vec | VectorMatrix): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](describe.md) · [`histogram`](histogram.md) · [`hmean`](hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Geometric mean of a sample, computed as `exp(mean(log x))`.

## Details

- The stable form `exp` of the mean of the logarithms avoids overflow for large products.
- Every entry must be greater than `0`; any entry `≤ 0` throws.
- An empty input returns `NaN` (NumPy parity).

## Examples

### Basic Examples

```ts
gmean([1, 4, 16]); // => 4
gmean([2, 8]); // => 4
```

### Possible Issues

- A non-positive entry throws; there is no NaN policy.

## See Also

[`hmean`](hmean.md) and [`mean`](../../../arithmetic/arith-dispatch/m-s/mean.md).
