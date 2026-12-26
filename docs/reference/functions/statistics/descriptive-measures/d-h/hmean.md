# hmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
hmean(x: Vec | VectorMatrix): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](describe.md) · [`gmean`](gmean.md) · [`histogram`](histogram.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Harmonic mean of a sample: `n / Σ(1/xᵢ)`.

## Details

- Every entry must be greater than `0`; any entry `≤ 0` throws.
- An empty input returns `NaN` (NumPy parity).

## Examples

### Basic Examples

```ts
hmean([1, 2, 4]); // => 1.7142857142857142
```

### Possible Issues

- A non-positive entry throws.

## See Also

[`gmean`](gmean.md) and [`mean`](../../../arithmetic/arith-dispatch/m-s/mean.md).
