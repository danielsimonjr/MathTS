# empiricalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/data-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/data-families.ts)

**Surfaces:** functions export

**Usage**

```ts
empiricalDist(data: ArrayLike<number>, options?: EmpiricalDistOptions): Distribution
```

**See Also:** [`kernelDist`](../k-l/kernelDist.md) · [`kernelMixtureDist`](../k-l/kernelMixtureDist.md)
<!-- END GENERATED -->

Empirical distribution of a sample: a discrete law with mass `count/n` at each distinct value.

## Details

- `data` is finite and non-empty; `options.weights` are optional non-negative weights.
- The variance is the population variance (divisor `n`).

## Examples

### Basic Examples

```ts
empiricalDist([1, 2, 2, 3]).cdf(2); // => 0.75
empiricalDist([1, 2, 2, 3]).quantile(0.5); // => 2
empiricalDist([1, 2, 2, 3]).mean; // => 2
```

## See Also

[`dataDist`](../c-d/dataDist.md), [`histogramDist`](../h-j/histogramDist.md), [`kernelMixtureDist`](../k-l/kernelMixtureDist.md), and [`survivalDist`](../s/survivalDist.md).
